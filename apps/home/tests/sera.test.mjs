import assert from "node:assert/strict"
import { test } from "node:test"
import { SeraSession, seraMetadata } from "../lib/sera-session.ts"

function harness() {
  let hooks, stopped = 0, muted = false, starts = 0, config
  const states = []
  let call
  const controller = new SeraSession((options) => {
    starts++
    config = options
    hooks = options.hooks
    call = {
      end: async () => { stopped++; hooks.onEnd?.({}) },
      mute: () => { muted = true },
      unmute: () => { muted = false },
    }
    return call
  }, (state) => states.push(state))
  return { controller, states, get call() { return call }, get hooks() { return hooks }, get stopped() { return stopped },
    get starts() { return starts }, get muted() { return muted }, get config() { return config } }
}

test("attribution is limited to a path and validated campaign labels", () => {
  assert.deepEqual(seraMetadata("https://onimisea.com/blog/post?utm_source=google&utm_medium=cpc&utm_campaign=launch&email=private@example.com#name"), {
    source_page: "/blog/post", utm_source: "google", utm_medium: "cpc", utm_campaign: "launch",
  })
  assert.deepEqual(seraMetadata("https://onimisea.com/?utm_source=private@example.com&utm_campaign=invalid%20value"), { source_page: "/" })
})

test("only one call starts, with published V3 (follow-up opening) and no transcript stream", () => {
  const h = harness()
  h.controller.start({ source_page: "/" })
  h.controller.start({ source_page: "/" })
  assert.equal(h.starts, 1)
  assert.equal(h.config.agent_version, 3)
  assert.equal(h.config.transcript, false)
  assert.equal(h.states.at(-1).status, "connecting")
  h.hooks.onStatus("live")
  assert.equal(h.states.at(-1).status, "live")
  h.controller.toggleMute()
  assert.equal(h.muted, true)
  assert.equal(h.states.at(-1).muted, true)
  h.controller.toggleMute()
  assert.equal(h.muted, false)
  h.controller.end()
  assert.equal(h.stopped, 1)
  assert.equal(h.states.at(-1).status, "ended")
})

test("a failed connection exposes a retry state and ignores stale events", () => {
  const h = harness()
  h.controller.start({})
  const stale = h.hooks
  stale.onError(new Error("Permission denied"))
  assert.equal(h.states.at(-1).status, "error")
  assert.match(h.states.at(-1).message, /microphone/i)
  h.controller.start({})
  stale.onStatus("live")
  assert.equal(h.states.at(-1).status, "connecting")
  h.hooks.onStatus("live")
  h.hooks.onEnd({})
  assert.equal(h.states.at(-1).status, "ended")
  assert.equal(h.starts, 2)
})

test("ending while connecting prevents late events and allows retry", () => {
  const h = harness()
  h.controller.start({})
  const old = h.hooks
  h.controller.end()
  old.onStatus("live")
  assert.equal(h.states.at(-1).status, "ended")
  h.controller.start({})
  assert.equal(h.starts, 2)
  h.controller.end()
})

test("speech activity is derived from transient audio samples, not a transcript", () => {
  const h = harness()
  h.controller.start({})
  h.hooks.onStatus("live")
  h.hooks.onAudio(new Float32Array([0.6, 0.3]))
  assert.equal(h.states.at(-1).speaking, true)
  h.controller.end()
  assert.equal(h.states.at(-1).speaking, false)
})

test("the remote analyser drives the greeting and responses, rests while listening, and resets at end", async () => {
  const { SERA_IDLE_BAR_LEVEL } = await import("../lib/sera-spectrum.ts")
  const h = harness()
  h.controller.start({})
  const old = h.hooks
  let reads = 0
  h.call.analyzerComponent = { analyser: {
    context: { sampleRate: 48_000 }, fftSize: 2048, frequencyBinCount: 1024,
    getFloatFrequencyData(data) { reads++; data.fill(-22) },
  } }
  assert.equal(h.states.at(-1).waveformExpanded, false)
  // Remote audio can arrive before the SDK reports the call as live.
  h.hooks.onAudio(new Float32Array([0.16, -0.12]))
  assert.equal(h.states.at(-1).waveformExpanded, true)
  h.hooks.onStatus("live")
  assert.equal(h.states.at(-1).waveformExpanded, true)
  assert.ok(h.controller.readWaveform().some(level => level > SERA_IDLE_BAR_LEVEL))
  h.hooks.onAudio(new Float32Array([0, 0]))
  assert.ok(h.controller.readWaveform().every(level => level === SERA_IDLE_BAR_LEVEL))
  assert.equal(h.states.at(-1).waveformExpanded, true)
  h.hooks.onAudio(new Float32Array([0.1, -0.1]))
  assert.equal(reads, 2)
  h.controller.end()
  assert.equal(h.states.at(-1).waveformExpanded, false)
  assert.ok(h.controller.readWaveform().every(level => level === 0))
  old.onAudio(new Float32Array([0.6, 0.6]))
  assert.ok(h.controller.readWaveform().every(level => level === 0))
})

test("no remote analyser keeps the compact icon instead of simulating a spectrum", () => {
  const h = harness()
  h.controller.start({})
  h.hooks.onStatus("live")
  h.hooks.onAudio(new Float32Array([0.6, 0.3]))
  assert.equal(h.states.at(-1).speaking, true)
  assert.equal(h.states.at(-1).waveformExpanded, false)
  h.controller.end()
})

test("welcome starts after five seconds on every document load, including reloads", async () => {
  const { readFile } = await import("node:fs/promises")
  const { SERA_WELCOME_DELAY_MS } = await import("../lib/sera-welcome.ts")
  assert.equal(SERA_WELCOME_DELAY_MS, 5000)
  const source = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  // Never let a prior visit or reload's storage suppress a fresh page timer.
  assert.doesNotMatch(source, /sessionStorage|localStorage|welcomeAlreadyShown|rememberWelcome/)
  assert.match(source, /const welcomeHandled = useRef\(false\)/)
  assert.match(source, /setTimeout\(\(\) => \{\s*due = true\s*maybeWelcome\(\)\s*\}, SERA_WELCOME_DELAY_MS\)/)
  // Within this document, manual opening and dismissal still prevent a surprise reopening.
  assert.match(source, /function onOpenChange\(open: boolean\) \{\s*welcomeHandled.current = true/)
})

test("Sera never substitutes device speech for the configured Retell voice", async () => {
  const { readFile } = await import("node:fs/promises")
  const source = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesisUtterance|SERA_WELCOME_TEXT|speakSeraWelcome/)
  assert.match(source, /new RetellClient/)
  assert.doesNotMatch(source, /animate-pulse/)
  const visualizer = await readFile(new URL("../components/sera-waveform.tsx", import.meta.url), "utf8")
  assert.match(visualizer, /motion-reduce:hidden/)
  assert.match(visualizer, /motion-reduce:w-6/)
})

test("the greeting is the captured audio asset, not a new Retell call", async () => {
  const { readFile } = await import("node:fs/promises")
  const { SERA_WELCOME_AUDIO, SeraWelcomePlayback } = await import("../lib/sera-welcome.ts")
  assert.equal(SERA_WELCOME_AUDIO, "/audio/sera-cimo-welcome.wav")
  const audio = await readFile(new URL(`../public${SERA_WELCOME_AUDIO}`, import.meta.url))
  assert.equal(audio.subarray(0, 4).toString(), "RIFF")
  assert.equal(audio.subarray(8, 12).toString(), "WAVE")
  assert.equal(audio.readUInt32LE(24), 24000)
  assert.ok(audio.length > 100000)
  const status = []
  let playCount = 0, pauseCount = 0
  const media = { currentTime: 0, play: async () => { playCount++ }, pause: () => { pauseCount++ } }
  const welcome = new SeraWelcomePlayback(() => media, (s) => status.push(s))
  await welcome.play()
  assert.equal(playCount, 1)
  assert.equal(status.at(-1), "playing")
  welcome.ended()
  assert.equal(status.at(-1), "finished")
  welcome.stop()
  assert.equal(pauseCount, 1)
  assert.equal(status.at(-1), "idle")
})

test("blocked autoplay retries the same recording on a permitted page gesture only", async () => {
  const { SeraWelcomePlayback } = await import("../lib/sera-welcome.ts")
  const status = []
  let attempts = 0
  const media = { currentTime: 0, play: async () => {
    if (++attempts === 1) throw new DOMException("Autoplay blocked", "NotAllowedError")
  }, pause() {} }
  const welcome = new SeraWelcomePlayback(() => media, (s) => status.push(s))
  await welcome.retryBlocked()
  assert.equal(attempts, 0, "page interaction before five seconds must not play the greeting")
  await welcome.play()
  assert.equal(status.at(-1), "blocked")
  await Promise.all([welcome.retryBlocked(), welcome.retryBlocked()])
  assert.equal(status.at(-1), "playing")
  assert.equal(attempts, 2, "only one playback starts even if duplicate gesture events arrive")
  welcome.ended()
  await welcome.retryBlocked()
  assert.equal(attempts, 2, "completed greetings must not replay")
  welcome.stop()
  await welcome.retryBlocked()
  assert.equal(attempts, 2, "dismissal or a live call must prevent later playback")
})

test("only trusted pointer, touch and eligible keyboard activation events retry the greeting", async () => {
  const { isWelcomeActivation } = await import("../lib/sera-welcome.ts")
  const trusted = (type, more = {}) => ({ type, isTrusted: true, ...more })
  assert.equal(isWelcomeActivation(trusted("pointerdown", { pointerType: "mouse", button: 0 })), true)
  assert.equal(isWelcomeActivation(trusted("pointerup", { pointerType: "touch", button: 0 })), true)
  assert.equal(isWelcomeActivation(trusted("touchend")), true)
  assert.equal(isWelcomeActivation(trusted("keydown", { key: "Enter" })), true)
  assert.equal(isWelcomeActivation(trusted("pointerdown", { pointerType: "touch", button: 0 })), false)
  assert.equal(isWelcomeActivation(trusted("pointerdown", { pointerType: "mouse", button: 2 })), false)
  assert.equal(isWelcomeActivation(trusted("pointerup", { pointerType: "mouse", button: 0 })), false)
  assert.equal(isWelcomeActivation(trusted("mousemove")), false)
  assert.equal(isWelcomeActivation(trusted("wheel")), false)
  assert.equal(isWelcomeActivation(trusted("keydown", { key: "Escape" })), false)
  assert.equal(isWelcomeActivation(trusted("keydown", { key: "x", metaKey: true })), false)
  assert.equal(isWelcomeActivation({ type: "touchend", isTrusted: false }), false)
})

test("stopping the welcome cancels pending playback and ignores late results", async () => {
  const { SeraWelcomePlayback } = await import("../lib/sera-welcome.ts")
  const status = []
  let resolve
  const media = { currentTime: 0, play: () => new Promise((r) => { resolve = r }), pause() {} }
  const welcome = new SeraWelcomePlayback(() => media, (s) => status.push(s))
  const pending = welcome.play()
  welcome.stop()
  resolve()
  await pending
  assert.equal(status.at(-1), "idle")
})

test("auto-open plays the recording without starting the live microphone session", async () => {
  const { readFile } = await import("node:fs/promises")
  const source = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  const timer = source.slice(source.indexOf("function maybeWelcome()"), source.indexOf("const timeout"))
  assert.match(timer, /setIsOpen\(true\)/)
  assert.match(timer, /welcome\.play\(\)/)
  assert.doesNotMatch(timer, /session\.start|getUserMedia|RetellClient/)
  assert.match(source, /preload="auto"/)
  assert.doesNotMatch(source, /Hear Sera|Volume2/)
  assert.match(source, /welcome\.retryBlocked\(\)/)
  assert.match(source, /event\.composedPath\(\)\.includes\(seraControls\.current\)/)
  assert.match(source, /isWelcomeActivation\(event\)/)
})

test("readiness is the CTA label, not a duplicate idle status", async () => {
  const { readFile } = await import("node:fs/promises")
  const source = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  assert.doesNotMatch(source, /"Voice off"|"Start voice"/)
  const status = source.slice(source.indexOf("const status ="), source.indexOf("\n  return ("))
  assert.doesNotMatch(status, /Ready to talk/)
  assert.match(status, /: null/)
  assert.match(source, /\{status && <p role="status"/)
  assert.match(source, /active \? "Stop voice" : "Ready to talk"/)
  assert.match(source, /"Sera is speaking"/)
  assert.match(source, /"Listening"/)
  assert.match(source, /"Connecting…"/)
})

test("waveform bars represent individual RMS windows and stay bounded", async () => {
  const { SERA_WAVEFORM_BARS, QUIET_WAVEFORM, waveformLevels } = await import("../lib/sera-waveform.ts")
  assert.equal(waveformLevels(new Float32Array()).length, SERA_WAVEFORM_BARS)
  assert.deepEqual(waveformLevels(new Float32Array(2048)), QUIET_WAVEFORM)
  const samples = new Float32Array(SERA_WAVEFORM_BARS * 10)
  samples.fill(0.08, 10, 20)
  samples.fill(0.65, 20, 30)
  const levels = waveformLevels(samples)
  assert.equal(levels[0], 0)
  assert.ok(levels[1] > 0 && levels[1] < levels[2])
  assert.ok(levels.every((level) => Number.isFinite(level) && level >= 0 && level <= 1))
  assert.equal(levels.at(-1), 0)
  assert.ok(waveformLevels(new Float32Array([NaN, Infinity, -0.5])).every(Number.isFinite))
})

test("live waveform follows only current Retell remote audio and clears on silence, timeout and call end", async () => {
  const { QUIET_WAVEFORM } = await import("../lib/sera-waveform.ts")
  const h = harness()
  h.controller.start({})
  const old = h.hooks
  const speech = new Float32Array(2048).fill(0.25)
  const { SERA_IDLE_BAR_LEVEL } = await import("../lib/sera-spectrum.ts")
  h.call.analyzerComponent = { analyser: {
    context: { sampleRate: 48_000 }, fftSize: 2048, frequencyBinCount: 1024,
    getFloatFrequencyData(data) { data.fill(-22) },
  } }
  old.onAudio(speech)
  assert.ok(h.controller.readWaveform().some(level => level > SERA_IDLE_BAR_LEVEL), "early remote audio is visualized")
  old.onStatus("live")
  old.onAudio(speech)
  assert.ok(h.controller.readWaveform().some((level) => level > 0))
  speech.fill(0)
  assert.ok(h.controller.readWaveform().some((level) => level > 0), "only derived levels are retained")
  assert.deepEqual(h.controller.readWaveform(Date.now() + 1000), QUIET_WAVEFORM, "stale audio settles")
  old.onAudio(speech)
  assert.ok(h.controller.readWaveform().every(level => level === SERA_IDLE_BAR_LEVEL), "silence is not animated")
  old.onAudio(new Float32Array(2048).fill(0.5))
  h.controller.end()
  assert.deepEqual(h.controller.readWaveform(), QUIET_WAVEFORM)
  h.controller.start({})
  h.hooks.onStatus("live")
  old.onAudio(new Float32Array(2048).fill(0.5))
  assert.deepEqual(h.controller.readWaveform(), QUIET_WAVEFORM, "late events from an old call are ignored")
  h.controller.end()
})

test("welcome waveform follows the actual Cimo WAV playback position without an audio context", async () => {
  const { readFile } = await import("node:fs/promises")
  const { SERA_WELCOME_AUDIO } = await import("../lib/sera-welcome.ts")
  const { decodeWelcomeWaveform, welcomeWaveformAtTime, QUIET_WAVEFORM } = await import("../lib/sera-waveform.ts")
  const asset = await readFile(new URL(`../public${SERA_WELCOME_AUDIO}`, import.meta.url))
  const wave = decodeWelcomeWaveform(Uint8Array.from(asset).buffer)
  assert.ok(wave)
  assert.equal(wave.sampleRate, 24000)
  assert.deepEqual(welcomeWaveformAtTime(wave, 0), QUIET_WAVEFORM)
  const frames = Array.from({ length: 40 }, (_, index) => welcomeWaveformAtTime(wave, 0.07 * (index + 1)))
  assert.ok(frames.some((frame) => frame.some((level) => level > 0.25)), "actual voice peaks must be visible")
  assert.ok(new Set(frames.map((frame) => frame.join(","))).size > 5, "bars vary with the recording")
  assert.deepEqual(welcomeWaveformAtTime(wave, 30), QUIET_WAVEFORM)
  assert.equal(decodeWelcomeWaveform(new ArrayBuffer(4)), null)
})

test("the icon expands to panel width and reacts to remote speech instead of a pulse animation", async () => {
  const { readFile } = await import("node:fs/promises")
  const provider = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  const visualizer = await readFile(new URL("../components/sera-waveform.tsx", import.meta.url), "utf8")
  assert.match(provider, /expanded=\{state\.waveformExpanded \|\| welcomeStatus === "playing"\}/)
  assert.doesNotMatch(provider, /animate-pulse/)
  assert.match(visualizer, /expanded \? "w-full" : "w-6"/)
  assert.match(visualizer, /session\.readWaveform\(/)
  assert.match(visualizer, /welcomeWaveformAtTime/)
  assert.match(visualizer, /prefers-reduced-motion/)
  assert.doesNotMatch(visualizer, /getUserMedia|AudioContext|Math\.random/)
})


test("Sera uses a half-width compact panel and short voice controls", async () => {
  const { readFile } = await import("node:fs/promises")
  const provider = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  const visualizer = await readFile(new URL("../components/sera-waveform.tsx", import.meta.url), "utf8")
  assert.match(provider, /w-\[min\(9\.5rem,calc\(100vw-2rem\)\)\]/)
  assert.match(provider, /gap-1 rounded-xl p-1\.5 px-2/)
  assert.match(provider, /className="h-9 w-full gap-1 px-2 text-xs"/)
  assert.match(visualizer, /relative flex h-6/)
  assert.match(visualizer, /motion-reduce:w-6/)
})
