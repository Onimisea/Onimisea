import { cn } from "cn"
import type { HTMLAttributes } from "react"

function Card({
  as: Element = "div",
  className,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: "div" | "article" | "li"
}) {
  return (
    <Element
      data-slot="card"
      className={cn("rounded-2xl border", className)}
      {...props}
    />
  )
}

export { Card }
