import trail from "@/app/homepage-trail.module.css"
import {
  trailCurvePath,
  type TrailCurveShape,
} from "@/lib/homepage-trail-curve"
import { cn } from "@workspace/ui/lib/utils"
import { useId } from "react"

export function HomepageTrailCurve({ shape }: { shape: TrailCurveShape }) {
  const gradientId = useId()

  return (
    <svg
      aria-hidden="true"
      className={trail.curveStroke}
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="100%">
          <stop offset="0" stopColor="var(--trail-start-color)" />
          <stop
            data-trail-orange-stop=""
            offset="0"
            stopColor="var(--trail-start-color)"
          />
          <stop
            data-trail-orange-stop=""
            offset="1"
            stopColor="var(--trail-end-color)"
          />
          <stop offset="1" stopColor="var(--trail-end-color)" />
        </linearGradient>
      </defs>
      <path
        d={trailCurvePath(shape)}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function HomepageTrailTurn({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-trail-part="curve"
      className={cn(trail.turn, className)}
    >
      <span>
        <HomepageTrailCurve shape="curve" />
      </span>
    </div>
  )
}
