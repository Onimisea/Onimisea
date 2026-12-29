export const SERA_WELCOME_DELAY_MS = 5_000
export const SERA_WELCOME_KEY = "sera-welcome-shown"

export function welcomeAlreadyShown(storage: Pick<Storage, "getItem">) {
  try { return storage.getItem(SERA_WELCOME_KEY) === "1" } catch { return false }
}

export function rememberWelcome(storage: Pick<Storage, "setItem">) {
  try { storage.setItem(SERA_WELCOME_KEY, "1") } catch { /* private storage may be unavailable */ }
}

// Captured from the published V2 Retell agent (Cimo), receive-only; no visitor audio.
export const SERA_WELCOME_AUDIO = "/audio/sera-cimo-welcome.wav"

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
