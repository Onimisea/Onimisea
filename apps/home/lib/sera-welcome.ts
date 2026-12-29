export const SERA_WELCOME_DELAY_MS = 5_000
export const SERA_WELCOME_TEXT = "Hi, I’m Sera. Ask me about Onimisea or book a discovery call."
export const SERA_WELCOME_KEY = "sera-welcome-shown"

type WelcomeStatus = "pending" | "speaking" | "finished" | "blocked"

/** Play only the fixed welcome, never capture audio or start a Retell call. */
export function speakSeraWelcome(update: (status: WelcomeStatus) => void): () => void {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    update("blocked")
    return () => {}
  }

  const synth = window.speechSynthesis
  const utterance = new SpeechSynthesisUtterance(SERA_WELCOME_TEXT)
  utterance.lang = "en-GB"
  utterance.rate = 0.96
  let canceled = false
  let timeout: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    canceled = true
    clearTimeout(timeout)
    utterance.onstart = null
    utterance.onend = null
    utterance.onerror = null
    synth.cancel()
  }
  utterance.onstart = () => {
    if (canceled) return
    clearTimeout(timeout)
    update("speaking")
  }
  utterance.onend = () => {
    if (!canceled) update("finished")
  }
  utterance.onerror = () => {
    clearTimeout(timeout)
    if (!canceled) update("blocked")
  }
  update("pending")
  // Some user agents silently suppress unactivated speech.
  timeout = setTimeout(() => {
    stop()
    update("blocked")
  }, 2_000)
  try {
    synth.speak(utterance)
  } catch {
    clearTimeout(timeout)
    update("blocked")
  }
  return stop
}

export function welcomeAlreadyShown(storage: Pick<Storage, "getItem">) {
  try { return storage.getItem(SERA_WELCOME_KEY) === "1" } catch { return false }
}

export function rememberWelcome(storage: Pick<Storage, "setItem">) {
  try { storage.setItem(SERA_WELCOME_KEY, "1") } catch { /* private storage may be unavailable */ }
}
