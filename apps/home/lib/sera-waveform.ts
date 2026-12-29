import { SERA_WAVE_BAR_COUNT } from "./sera-spectrum.ts"

export const SERA_WAVEFORM_BARS = SERA_WAVE_BAR_COUNT
export const QUIET_WAVEFORM: readonly number[] = Object.freeze(Array<number>(SERA_WAVEFORM_BARS).fill(0))

/** Convert a short time-domain window to independent, bounded RMS bar amplitudes.
 * The returned numbers contain no playable or reconstructable audio samples.
 */
export function waveformLevels(samples: ArrayLike<number>): readonly number[] {
  if (!samples.length) return QUIET_WAVEFORM
  return Array.from({ length: SERA_WAVEFORM_BARS }, (_, index) => {
    const start = Math.floor(index * samples.length / SERA_WAVEFORM_BARS)
    const end = Math.max(start + 1, Math.floor((index + 1) * samples.length / SERA_WAVEFORM_BARS))
    let sum = 0
    for (let i = start; i < end; i++) {
      const sample = Number.isFinite(samples[i]) ? samples[i]! : 0
      sum += sample * sample
    }
    const rms = Math.sqrt(sum / (end - start))
    // A small noise floor and compression keep quiet syllables visible without clipping peaks.
    return Math.min(1, Math.pow(Math.max(0, rms - 0.008) * 4, 0.7))
  })
}

export type WelcomeWaveform = { sampleRate: number; samples: Float32Array }

/** Decode the site's public, mono PCM-16 Cimo recording for visualization only.
 * Do not route the audio element through a Web Audio graph: this must not alter autoplay.
 */
export function decodeWelcomeWaveform(buffer: ArrayBuffer): WelcomeWaveform | null {
  const view = new DataView(buffer)
  const tag = (offset: number) => String.fromCharCode(...Array.from({ length: 4 }, (_, i) => view.getUint8(offset + i)))
  if (buffer.byteLength < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") return null
  let sampleRate = 0
  let dataOffset = 0
  let dataSize = 0
  for (let offset = 12; offset + 8 <= buffer.byteLength;) {
    const name = tag(offset)
    const size = view.getUint32(offset + 4, true)
    const start = offset + 8
    if (size > buffer.byteLength - start) return null
    if (name === "fmt ") {
      if (size < 16 || view.getUint16(start, true) !== 1 || view.getUint16(start + 2, true) !== 1 || view.getUint16(start + 14, true) !== 16) return null
      sampleRate = view.getUint32(start + 4, true)
    } else if (name === "data") {
      dataOffset = start
      dataSize = size
    }
    offset = start + size + (size % 2)
  }
  if (!sampleRate || !dataOffset || dataSize < 2 || dataSize % 2) return null
  const samples = new Float32Array(dataSize / 2)
  for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(dataOffset + i * 2, true) / 32768
  return { sampleRate, samples }
}

/** Follow the real playback position (including skips, pauses and browser timing). */
export function welcomeWaveformAtTime(wave: WelcomeWaveform | null, currentTime: number): readonly number[] {
  if (!wave || !Number.isFinite(currentTime) || currentTime <= 0 || currentTime >= wave.samples.length / wave.sampleRate) return QUIET_WAVEFORM
  const end = Math.floor(currentTime * wave.sampleRate)
  const start = Math.max(0, end - Math.round(wave.sampleRate * 0.085))
  return waveformLevels(wave.samples.subarray(start, end))
}
