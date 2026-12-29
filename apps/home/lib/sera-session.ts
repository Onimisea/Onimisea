<<<<<<< HEAD
import type { WebCallOptions } from "retell-client-js-sdk"
import { QUIET_WAVEFORM, waveformLevels } from "./sera-waveform.ts"
=======
import type { AnalyzerComponent, WebCallOptions } from "retell-client-js-sdk"
import { SeraSpectrum, SERA_SPEECH_THRESHOLD } from "./sera-spectrum.ts"
>>>>>>> 9924ddd (Visualise Sera's live remote voice spectrum)

export const SERA_AGENT_ID = "agent_7e5daac1cc7393d81baad413fd"
// This is intentionally browser-visible, restricted in Retell to onimisea.com.
export const SERA_PUBLIC_KEY = "public_key_4c832fe7f7cedeeeece46"
// V3 starts with a discovery question; the website plays the original welcome separately.
export const SERA_AGENT_VERSION = 3
export const SERA_MAX_SESSION_MS = 10 * 60 * 1000

type Metadata = Record<string, string>
export function seraMetadata(url: string): Metadata {
  const location = new URL(url)
  const metadata: Metadata = {}
  if (location.pathname.length <= 200 && /^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(location.pathname)) {
    metadata.source_page = location.pathname
  }
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
    const value = location.searchParams.get(key)
    if (value && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) metadata[key] = value
  }
  return metadata
}

export type SeraState = {
  status: "idle" | "connecting" | "live" | "ended" | "error"
  muted: boolean
  speaking: boolean
  waveformExpanded: boolean
  message?: string
}
export const initialSeraState: SeraState = { status: "idle", muted: false, speaking: false, waveformExpanded: false }
type VoiceCall = {
  analyzerComponent?: AnalyzerComponent
  end: () => Promise<void>
  mute: () => void
  unmute: () => void
}
type CreateCall = (options: WebCallOptions) => VoiceCall

function safeError(error: Error): string {
  if (/permission|notallowed|microphone|notfound|notreadable/i.test(error.name + " " + error.message)) {
    return "Microphone access is unavailable. Allow access in your browser settings and try again."
  }
  return "Sera couldn't connect. Check your connection and try again."
}

/** One live session per page. The SDK handles transient voice transport without saving transcripts. */
export class SeraSession {
  private call: VoiceCall | null = null
  private generation = 0
  private state = initialSeraState
  private lastSpeech = 0
<<<<<<< HEAD
  private levels = QUIET_WAVEFORM
  private lastAudio = 0
=======
  private spectrum = new SeraSpectrum()
>>>>>>> 9924ddd (Visualise Sera's live remote voice spectrum)
  private timer: ReturnType<typeof setTimeout> | undefined

  private createCall: CreateCall
  private update: (state: SeraState) => void
  private updateWaveform: (levels: Float32Array) => void

  constructor(
    createCall: CreateCall,
    update: (state: SeraState) => void,
    updateWaveform: (levels: Float32Array) => void = () => {}
  ) {
    this.createCall = createCall
    this.update = update
    this.updateWaveform = updateWaveform
  }

  private publish(state: SeraState) {
    this.state = state
    this.update(state)
  }

  /** Only derived RMS amplitudes are kept, and dropped if no new audio arrives. */
  readWaveform(now = Date.now()): readonly number[] {
    return this.state.status === "live" && now - this.lastAudio < 150 ? this.levels : QUIET_WAVEFORM
  }

  start(metadata: Metadata) {
    if (this.state.status === "connecting" || this.state.status === "live") return
    const generation = ++this.generation
    const current = () => generation === this.generation
    this.lastSpeech = 0
    this.levels = QUIET_WAVEFORM
    this.lastAudio = 0
    this.publish({ ...initialSeraState, status: "connecting" })
    try {
      const call = this.createCall({
        agent_id: SERA_AGENT_ID,
        agent_version: SERA_AGENT_VERSION,
        metadata,
        transcript: false,
        audio: { emitRawAudioSamples: true },
        hooks: {
          onStatus: (status) => {
            if (current() && status === "live" && this.state.status === "connecting") {
              this.publish({ ...this.state, status: "live" })
              this.timer = setTimeout(() => this.stop("ended", "This voice session has reached its time limit. You can start a new one."), SERA_MAX_SESSION_MS)
            }
          },
          onAudio: (samples) => {
<<<<<<< HEAD
            if (!current() || this.state.status !== "live" || !samples.length) return
            // Derive activity and visual amplitudes; never save, replay, or transmit samples.
            this.levels = waveformLevels(samples)
            this.lastAudio = Date.now()
=======
            if (!current() || (this.state.status !== "live" && this.state.status !== "connecting") || !samples.length) return
            // The SDK emits snapshots of its remote-track analyser. Derive display
            // levels synchronously; never save, replay, or transmit samples.
>>>>>>> 9924ddd (Visualise Sera's live remote voice spectrum)
            let sum = 0
            for (const sample of samples) sum += sample * sample
            const now = Date.now()
            const rms = Math.sqrt(sum / samples.length)
            const hasVoice = rms >= SERA_SPEECH_THRESHOLD
            if (hasVoice) this.lastSpeech = now
            const speaking = now - this.lastSpeech < 300
            const levels = this.spectrum.read(this.call?.analyzerComponent?.analyser, rms)
            // Expand on the first real voice frame, remain gently at rest during
            // listening/pauses, and contract only when the conversation ends.
            const waveformExpanded = this.state.waveformExpanded || (hasVoice && levels !== null)
            if (waveformExpanded) this.updateWaveform(levels ?? this.spectrum.rest())
            if (speaking !== this.state.speaking || waveformExpanded !== this.state.waveformExpanded) {
              this.publish({ ...this.state, speaking, waveformExpanded })
            }
          },
          onEnd: () => { if (current()) this.stop("ended") },
          onError: (error) => { if (current()) this.stop("error", safeError(error)) },
        },
      })
      if (current()) this.call = call
      else void call.end().catch(() => {})
    } catch (error) {
      if (current()) this.stop("error", safeError(error instanceof Error ? error : new Error()))
    }
  }

  toggleMute() {
    if (this.state.status !== "live" || !this.call) return
    if (this.state.muted) this.call.unmute()
    else this.call.mute()
    this.publish({ ...this.state, muted: !this.state.muted })
  }

  end() { this.stop("ended") }
  reset() { this.stop("idle") }

  private stop(status: SeraState["status"], message?: string) {
    ++this.generation
    clearTimeout(this.timer)
    this.timer = undefined
    this.levels = QUIET_WAVEFORM
    this.lastAudio = 0
    const call = this.call
    this.call = null
    this.updateWaveform(this.spectrum.reset())
    if (call) void call.end().catch(() => {})
    this.publish({ ...initialSeraState, status, message })
  }
}
