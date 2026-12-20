"use client"

import { useEffect, useRef, type ReactNode } from "react"

import trail from "@/app/homepage-trail.module.css"

type TrailSegment = {
  element: HTMLElement
  top: number
  bottom: number
  startX: number
  endX: number
  shape: "rail" | "curve" | "hero" | "about"
  fill?: number
}

// Match the quarter ellipses used for the CSS borders at the current height.
function tipPosition({ shape, startX, endX }: TrailSegment, fill: number) {
  const bendIn = (position: number) => 1 - Math.sqrt(1 - position ** 2)
  const bendOut = (position: number) => Math.sqrt(1 - (1 - position) ** 2)
  let across = 0

  if (shape === "hero") across = bendOut(fill)
  if (shape === "about") across = bendIn(fill)
  if (shape === "curve") {
    across = fill < 0.5 ? bendIn(fill * 2) / 2 : (1 + bendOut(fill * 2 - 1)) / 2
  }

  return startX + (endX - startX) * across
}

export function HomepageTrailProgress({
  children,
  className,
}: {
  children: ReactNode
  className: string
}) {
  const pageRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const pageElement = pageRef.current
    const tipElement = tipRef.current
    if (!pageElement || !tipElement) return
    const page = pageElement
    const tip = tipElement

    const elements = [
      ...page.querySelectorAll<HTMLElement>("[data-trail-part]"),
    ]
    let segments: TrailSegment[] = []
    let pageTop = 0
    let viewportFocus = 0
    let viewportLeft = 0
    let viewportRight = 0
    let needsMeasure = true
    let frame: number | null = null
    let scrollIdleTimer: number | undefined

    function measure() {
      const scrollTop = window.scrollY
      const pageBounds = page.getBoundingClientRect()
      const pageStyle = getComputedStyle(page)
      const halfStroke =
        parseFloat(pageStyle.getPropertyValue("--trail-stroke")) / 2
      const endFade = parseFloat(pageStyle.getPropertyValue("--trail-end-fade"))
      pageTop = pageBounds.top + scrollTop
      viewportFocus = window.innerHeight * 0.65
      viewportLeft = -pageBounds.left
      viewportRight = viewportLeft + document.documentElement.clientWidth

      segments = elements.flatMap<TrailSegment>((element) => {
        const bounds = element.getBoundingClientRect()
        const part = element.dataset.trailPart
        const rail =
          part === "rail" ? getComputedStyle(element, "::before") : undefined
        if (!bounds.height || rail?.display === "none") {
          element.style.removeProperty("--trail-progress")
          return []
        }

        // The straight rails can extend into the section padding.
        const top = bounds.top + scrollTop + (rail ? parseFloat(rail.top) : 0)
        const bottom =
          bounds.bottom + scrollTop - (rail ? parseFloat(rail.bottom) : 0)
        if (rail) {
          const x = bounds.left - pageBounds.left + parseFloat(rail.left)
          return [{ element, top, bottom, startX: x, endX: x, shape: "rail" }]
        }

        const curve = element.firstElementChild
        const curveBounds = curve?.getBoundingClientRect() ?? bounds
        const left = curveBounds.left - pageBounds.left + halfStroke
        const right = curveBounds.right - pageBounds.left - halfStroke
        const flipped = curve && getComputedStyle(curve).transform !== "none"
        const shape = part === "hero" || part === "about" ? part : "curve"
        return [
          {
            element,
            top,
            bottom,
            startX: flipped ? right : left,
            endX: flipped ? left : right,
            shape,
          },
        ]
      })

      const trailTop = segments[0]?.top ?? 0
      const trailHeight = (segments.at(-1)?.bottom ?? trailTop) - trailTop
      const orangeStops = [endFade, 1 - endFade].map(
        (fraction) => trailTop + trailHeight * fraction
      )

      for (const { element, top, bottom } of segments) {
        element.style.setProperty(
          "--trail-gradient-start",
          `${((top - trailTop) / trailHeight) * 100}%`
        )
        element.style.setProperty(
          "--trail-gradient-end",
          `${((bottom - trailTop) / trailHeight) * 100}%`
        )
        const stops = orangeStops
          .filter((stop) => top < stop && stop < bottom)
          .map(
            (stop) =>
              `var(--color-solar-orange) ${((stop - top) / (bottom - top)) * 100}%,`
          )
        if (stops.length) {
          element.style.setProperty("--trail-orange-stops", stops.join(" "))
        } else {
          element.style.removeProperty("--trail-orange-stops")
        }
      }
      needsMeasure = false
    }

    function paint() {
      if (needsMeasure) measure()

      // Keep the tip just below the center of the viewport, one-for-one with scroll.
      const reveal = window.scrollY + viewportFocus
      let activeSegment: TrailSegment | undefined

      for (const segment of segments) {
        const fill = Math.min(
          1,
          Math.max(0, (reveal - segment.top) / (segment.bottom - segment.top))
        )
        if (fill > 0 && fill < 1) activeSegment = segment
        if (segment.fill === fill) continue

        segment.element.style.setProperty("--trail-progress", `${fill * 100}%`)
        segment.fill = fill
      }
      tip.hidden = !activeSegment
      if (activeSegment) {
        const x = tipPosition(activeSegment, activeSegment.fill ?? 0)
        tip.hidden = x < viewportLeft + 2 || x > viewportRight - 2
        if (!tip.hidden) {
          tip.style.transform = `translate(${x}px, ${reveal - pageTop}px) translate(-50%, -50%)`
        }
      }
    }

    function onScroll() {
      paint()

      if (scrollIdleTimer === undefined) {
        tip.setAttribute("data-scrolling", "")
      }
      window.clearTimeout(scrollIdleTimer)
      scrollIdleTimer = window.setTimeout(() => {
        tip.removeAttribute("data-scrolling")
        scrollIdleTimer = undefined
      }, 150)
    }

    function refresh() {
      needsMeasure = true
      if (frame === null) {
        frame = window.requestAnimationFrame(() => {
          frame = null
          paint()
        })
      }
    }

    const observer = new ResizeObserver(refresh)
    observer.observe(document.body)
    elements.forEach((element) => observer.observe(element))
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", refresh)
    paint()

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", refresh)
      if (frame !== null) window.cancelAnimationFrame(frame)
      window.clearTimeout(scrollIdleTimer)
      tip.removeAttribute("data-scrolling")
      for (const element of elements) {
        element.style.removeProperty("--trail-progress")
        element.style.removeProperty("--trail-gradient-start")
        element.style.removeProperty("--trail-gradient-end")
        element.style.removeProperty("--trail-orange-stops")
      }
    }
  }, [])

  return (
    <div ref={pageRef} className={className}>
      {children}
      <div ref={tipRef} className={trail.tip} aria-hidden="true" hidden />
    </div>
  )
}
