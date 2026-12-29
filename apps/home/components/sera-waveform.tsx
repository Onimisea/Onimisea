"use client"

import { AudioLines } from "lucide-react"
import { useEffect, useRef, type RefObject } from "react"
import type { SeraSession } from "@/lib/sera-session"
import {
  SERA_WAVEFORM_BARS,
  welcomeWaveformAtTime,
  type WelcomeWaveform,
} from "@/lib/sera-waveform"

/** The idle icon stretches into a responsive audio meter without relaying audio or
 * triggering React renders at audio-frame frequency. Only the bar transforms change.
 */
export function SeraWaveform({
  expanded,
  welcomePlaying,
  session,
  welcomeAudio,
  welcomeSignal,
}: {
  expanded: boolean
  welcomePlaying: boolean
  session: SeraSession
  welcomeAudio: RefObject<HTMLAudioElement | null>
  welcomeSignal: RefObject<WelcomeWaveform | null>
}) {
  const meter = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!expanded || !meter.current) return
    const bars = Array.from(meter.current.querySelectorAll<HTMLElement>("[data-wave-bar]"))
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const heights = bars.map(() => 0.075)
    let frame = 0
    function reset() {
      cancelAnimationFrame(frame)
      bars.forEach((bar) => { bar.style.transform = "scaleY(0.075)" })
      heights.fill(0.075)
    }
    function draw() {
      const levels = welcomePlaying
        ? welcomeWaveformAtTime(welcomeSignal.current, welcomeAudio.current?.currentTime ?? 0)
        : session.readWaveform()
      bars.forEach((bar, index) => {
        const edge = 0.55 + 0.45 * Math.sin(Math.PI * index / (SERA_WAVEFORM_BARS - 1))
        const target = 0.075 + 0.925 * (levels[index] ?? 0) * edge
        const current = heights[index] ?? 0.075
        // Snappy attack and softer release give natural syllable-level movement.
        const next = current + (target - current) * (target > current ? 0.72 : 0.28)
        heights[index] = next
        bar.style.transform = `scaleY(${next.toFixed(3)})`
      })
      frame = requestAnimationFrame(draw)
    }
    function syncMotionPreference() {
      reset()
      if (!reducedMotion.matches) frame = requestAnimationFrame(draw)
    }
    syncMotionPreference()
    reducedMotion.addEventListener("change", syncMotionPreference)
    return () => {
      reset()
      reducedMotion.removeEventListener("change", syncMotionPreference)
    }
  }, [expanded, welcomePlaying, session, welcomeAudio, welcomeSignal])

  return (
    <div
      ref={meter}
      data-sera-waveform={expanded ? "expanded" : "idle"}
      aria-hidden="true"
      className={`relative flex h-16 ${expanded ? "w-full" : "w-16"} shrink-0 items-center justify-center overflow-hidden rounded-full border border-solar-orange/40 bg-deep-navy-black text-solar-orange motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-out motion-reduce:w-16`}
    >
      <AudioLines
        strokeWidth={1.7}
        className={`absolute size-8 ${expanded ? "opacity-0" : "opacity-100"} motion-safe:transition-opacity motion-safe:duration-200 motion-reduce:opacity-100`}
      />
      <div className={`absolute inset-x-4 flex h-12 items-center justify-between gap-[2px] ${expanded ? "opacity-100" : "opacity-0"} motion-safe:transition-opacity motion-safe:duration-200 motion-reduce:hidden`}>
        {Array.from({ length: SERA_WAVEFORM_BARS }, (_, index) => (
          <span
            key={index}
            data-wave-bar
            className="h-full min-w-0 max-w-1 flex-1 origin-center rounded-full bg-current"
            style={{ transform: "scaleY(0.075)" }}
          />
        ))}
      </div>
    </div>
  )
}
