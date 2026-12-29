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

test("only one call starts, with the published version and no transcript stream", () => {
  const h = harness()
  h.controller.start({ source_page: "/" })
  h.controller.start({ source_page: "/" })
  assert.equal(h.starts, 1)
  assert.equal(h.config.agent_version, 2)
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

test("welcome is delayed five seconds and remembered for the browser tab", async () => {
  const { SERA_WELCOME_DELAY_MS, welcomeAlreadyShown, rememberWelcome } = await import("../lib/sera-welcome.ts")
  assert.equal(SERA_WELCOME_DELAY_MS, 5000)
  const values = new Map()
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) }
  assert.equal(welcomeAlreadyShown(storage), false)
  rememberWelcome(storage)
  assert.equal(welcomeAlreadyShown(storage), true)
  assert.equal(welcomeAlreadyShown({ getItem() { throw Error("blocked") } }), false)
})

test("Sera never substitutes device speech for the configured Retell voice", async () => {
  const { readFile } = await import("node:fs/promises")
  const source = await readFile(new URL("../components/sera-voice.tsx", import.meta.url), "utf8")
  assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesisUtterance|SERA_WELCOME_TEXT|speakSeraWelcome/)
  assert.match(source, /new RetellClient/)
})
