import assert from "node:assert/strict"
import { test } from "node:test"
import { SeraSpectrum, SERA_WAVE_BAR_COUNT, SERA_IDLE_BAR_LEVEL } from "../lib/sera-spectrum.ts"

function analyser(sampleRate = 48_000, fftSize = 2048) {
  const frequencyBinCount = fftSize / 2
  let peak = 200, db = -18, reads = 0
  return {
    context: { sampleRate }, fftSize, frequencyBinCount,
    get reads() { return reads },
    setPeak(frequency, level = -18) { peak = frequency; db = level },
    getFloatFrequencyData(data) {
      reads++
      data.fill(-Infinity)
      data[Math.round(peak * fftSize / sampleRate)] = db
    },
  }
}

const tallest = (bars) => bars.indexOf(Math.max(...bars))

test("real analyser frequencies drive distinct bars for low and high voice harmonics", () => {
  const source = analyser()
  const spectrum = new SeraSpectrum()
  const low = [...spectrum.read(source, 0.14)]
  source.setPeak(3000)
  const high = [...spectrum.read(source, 0.14)]
  assert.equal(low.length, SERA_WAVE_BAR_COUNT)
  assert.ok(tallest(high) > tallest(low))
  assert.ok(Math.max(...high) > SERA_IDLE_BAR_LEVEL)
  assert.ok(high.every((value) => value >= SERA_IDLE_BAR_LEVEL && value <= 1))
  assert.equal(source.reads, 2)
})

test("actual amplitude changes bar height, silence settles without reading frequencies", () => {
  const source = analyser()
  const spectrum = new SeraSpectrum()
  const loud = Math.max(...spectrum.read(source, 0.16))
  const quiet = Math.max(...spectrum.read(source, 0.035))
  assert.ok(quiet < loud)
  const silence = spectrum.read(source, 0)
  assert.ok(silence.every((value) => value === SERA_IDLE_BAR_LEVEL))
  assert.equal(source.reads, 2)
})

test("no analyser means no synthetic waveform, and a new call reads its own analyser", () => {
  const spectrum = new SeraSpectrum()
  const first = analyser()
  const second = analyser(44_100, 1024)
  spectrum.read(first, 0.1)
  spectrum.reset()
  assert.equal(spectrum.read(undefined, 0.1), null)
  assert.equal(spectrum.read(second, 0.1).length, SERA_WAVE_BAR_COUNT)
  assert.equal(first.reads, 1)
  assert.equal(second.reads, 1)
})
