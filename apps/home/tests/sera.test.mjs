import assert from "node:assert/strict"
import { test } from "node:test"
import { SeraSession, seraMetadata } from "../lib/sera-session.ts"

function harness() {
  let hooks, stopped = 0, muted = false, starts = 0, config
  const states = []
  const controller = new SeraSession((options) => {
    starts++
    config = options
    hooks = options.hooks
    return {
      end: async () => { stopped++; hooks.onEnd?.({}) },
      mute: () => { muted = true },
      unmute: () => { muted = false },
    }
  }, (state) => states.push(state))
  return { controller, states, get hooks() { return hooks }, get stopped() { return stopped },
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
