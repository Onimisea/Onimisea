/** The SDK's analyser is attached to the remote agent track, not the microphone. */
export const SERA_WAVE_BAR_COUNT = 23
export const SERA_IDLE_BAR_LEVEL = 0.0625
export const SERA_SPEECH_THRESHOLD = 0.012

const LOW_HZ = 100
const HIGH_HZ = 6400

/** Frequency-only display data; never stores or copies PCM or records audio. */
export class SeraSpectrum {
  private analyser?: AnalyserNode
  private bins = new Float32Array(0)
  private bands: [number, number][] = []
  private levels = new Float32Array(SERA_WAVE_BAR_COUNT).fill(SERA_IDLE_BAR_LEVEL)

  rest() {
    return this.levels.fill(SERA_IDLE_BAR_LEVEL)
  }

  reset() {
    this.analyser = undefined
    this.bins = new Float32Array(0)
    this.bands = []
    return this.rest()
  }

  read(analyser: AnalyserNode | undefined, rms: number): Float32Array | null {
    if (!analyser) return null
    if (rms < SERA_SPEECH_THRESHOLD) return this.rest()

    try {
      if (this.analyser !== analyser || this.bins.length !== analyser.frequencyBinCount) {
        this.analyser = analyser
        this.bins = new Float32Array(analyser.frequencyBinCount)
        const hzPerBin = analyser.context.sampleRate / analyser.fftSize
        const high = Math.min(HIGH_HZ, analyser.context.sampleRate / 2)
        // Logarithmic bands give lower speech frequencies useful visual space.
        const edge = (i: number) => LOW_HZ * (high / LOW_HZ) ** (i / SERA_WAVE_BAR_COUNT)
        this.bands = Array.from({ length: SERA_WAVE_BAR_COUNT }, (_, i) => {
          const first = Math.min(this.bins.length - 1, Math.floor(edge(i) / hzPerBin))
          return [first, Math.min(this.bins.length, Math.max(first + 1, Math.ceil(edge(i + 1) / hzPerBin)))]
        })
      }

      analyser.getFloatFrequencyData(this.bins)
      const envelope = Math.min(1, Math.sqrt(rms / 0.12))
      for (let i = 0; i < this.bands.length; i++) {
        const [from, to] = this.bands[i]!
        let peak = -Infinity
        for (let j = from; j < to; j++) peak = Math.max(peak, this.bins[j]!)
        // Compress actual spectral amplitude into a readable bar height.
        const strength = Number.isFinite(peak) ? Math.min(1, 3.4 * 10 ** (peak / 40)) : 0
        this.levels[i] = SERA_IDLE_BAR_LEVEL + (1 - SERA_IDLE_BAR_LEVEL) * strength * envelope
      }
      return this.levels
    } catch {
      // Analysis is optional: failures must not interrupt the voice call.
      this.reset()
      return null
    }
  }
}
