export const SERA_WELCOME_DELAY_MS = 5_000

// Captured from the published V2 Retell agent (Cimo), receive-only; no visitor audio.
export const SERA_WELCOME_AUDIO = "/audio/sera-cimo-welcome.wav"

// These trusted gestures can grant playback permission. Mouse movement, scrolling and
// synthetic events cannot; always let the browser make the permission decision.
export const SERA_WELCOME_ACTIVATION_EVENTS = ["pointerdown", "pointerup", "mousedown", "touchend", "keydown"] as const

type WelcomeActivation = Pick<Event, "type" | "isTrusted"> & {
  pointerType?: string
  button?: number
  key?: string
  repeat?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  isComposing?: boolean
}

export function isWelcomeActivation(event: WelcomeActivation) {
  if (!event.isTrusted) return false
  switch (event.type) {
    case "pointerdown": return event.pointerType === "mouse" && event.button === 0
    case "pointerup": return !!event.pointerType && event.pointerType !== "mouse" && event.button === 0
    case "mousedown": return event.button === 0
    case "touchend": return true
    case "keydown": return !!event.key && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && !event.isComposing &&
      !["Escape", "Tab", "Shift", "Control", "Alt", "Meta", "CapsLock", "NumLock", "ScrollLock", "PrintScreen"].includes(event.key)
    default: return false
  }
}

export type SeraWelcomeStatus = "idle" | "loading" | "playing" | "finished" | "blocked" | "unavailable"
type WelcomeAudio = Pick<HTMLAudioElement, "play" | "pause" | "currentTime">

/** A playback-only controller. It never creates a Retell session or accesses a microphone. */
export class SeraWelcomePlayback {
  private generation = 0
  private status: SeraWelcomeStatus = "idle"

  private readonly audio: () => WelcomeAudio | null
  private readonly onStatus: (status: SeraWelcomeStatus) => void

  constructor(
    audio: () => WelcomeAudio | null,
    onStatus: (status: SeraWelcomeStatus) => void,
  ) {
    this.audio = audio
    this.onStatus = onStatus
  }

  private update(status: SeraWelcomeStatus) {
    this.status = status
    this.onStatus(status)
  }

  async play() {
    if (this.status === "loading" || this.status === "playing") return
    const audio = this.audio()
    if (!audio) { this.update("unavailable"); return }
    const generation = ++this.generation
    this.update("loading")
    try {
      audio.currentTime = 0
      // Invoke play in this task, so an explicit playback gesture is respected.
      await audio.play()
      if (generation === this.generation) this.update("playing")
    } catch (error) {
      if (generation !== this.generation) return
      this.update(error instanceof Error && error.name === "NotAllowedError" ? "blocked" : "unavailable")
    }
  }

  /** Called synchronously from a real page gesture; never starts an early or completed greeting. */
  async retryBlocked() {
    if (this.status === "blocked") await this.play()
  }

  ended() {
    if (this.status === "playing") this.update("finished")
  }

  stop() {
    ++this.generation
    const audio = this.audio()
    if (audio) {
      audio.pause()
      try { audio.currentTime = 0 } catch { /* metadata may not be ready */ }
    }
    this.update("idle")
  }
}
