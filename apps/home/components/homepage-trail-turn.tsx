import trail from "@/app/homepage-trail.module.css"
import { cn } from "@workspace/ui/lib/utils"

export function HomepageTrailTurn({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-trail-part="curve"
      className={cn(trail.turn, className)}
    >
      <span />
    </div>
  )
}
