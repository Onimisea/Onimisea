"use client"

import { usePathname } from "next/navigation"
import { useEffect, useId, useRef, type ReactNode } from "react"

import {
  drawPageScrollTrail,
  measureScrollGuides,
  measureScrollObstacles,
  measureTrailSegments,
  pageScrollPath,
  trailDistanceAtY,
  trailYAtDistance,
} from "@/lib/page-scroll-path"

import styles from "./page-scroll-trail.module.css"

export function PageScrollTrail({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const gradientId = useId()
  const pageRef = useRef<HTMLElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const gradientRef = useRef<SVGLinearGradientElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const page = pageRef.current
    const svg = svgRef.current
    const gradient = gradientRef.current
    const path = pathRef.current
    const tip = tipRef.current
    if (!page || !svg || !gradient || !path || !tip) return

    let paths: ReturnType<typeof pageScrollPath> = []
    let segments: ReturnType<typeof measureTrailSegments> = []
    let guides: (ReturnType<typeof measureScrollGuides>["guides"][number] & {
      startDistance: number
      endDistance: number
    })[] = []
    let stops: ReturnType<typeof measureScrollGuides>["stops"] = []
    let pageTop = 0
    let trailOffset = 0
    let viewportFocus = 0
    let needsMeasure = true
    let animationFrame: number | undefined
    let scrollIdleTimer: number | undefined
    let renderedY: number | undefined
    let travel:
      | { guide: (typeof guides)[number]; distance: number; velocity: number }
      | undefined
    let previousFrame = 0
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

    const measure = () => {
      const pageBounds = page.getBoundingClientRect()
      const { left, width } = svg.getBoundingClientRect()
      const height = Math.max(1, pageBounds.height)
      const previousPageTop = pageTop
      pageTop = pageBounds.top + window.scrollY
      trailOffset = left - pageBounds.left
      viewportFocus = window.innerHeight * 0.65
      const obstacles = measureScrollObstacles(page, pageBounds.top, left)
      const measured = measureScrollGuides(
        page,
        pageBounds.top,
        left,
        width,
        obstacles
      )
      paths = pageScrollPath(width, height, obstacles, measured.guides)
      segments = measureTrailSegments(paths)
      guides = measured.guides.map((guide) => ({
        ...guide,
        startDistance: trailDistanceAtY(segments, guide.top),
        endDistance: trailDistanceAtY(segments, guide.bottom),
      }))
      for (const { element } of stops)
        element.removeAttribute("data-trail-passed")
      stops = measured.stops
      if (renderedY !== undefined) renderedY += previousPageTop - pageTop
      if (travel) {
        const { guide, distance, velocity } = travel
        const updated = guides.find(({ element }) => element === guide.element)
        travel = undefined
        if (updated) {
          const withinGuide =
            distance >= guide.startDistance && distance <= guide.endDistance
          const nextDistance = withinGuide
            ? updated.startDistance +
              ((distance - guide.startDistance) /
                (guide.endDistance - guide.startDistance)) *
                (updated.endDistance - updated.startDistance)
            : trailDistanceAtY(segments, renderedY ?? updated.top)
          travel = { guide: updated, distance: nextDistance, velocity }
          renderedY = trailYAtDistance(segments, nextDistance)
        }
      }
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`)
      gradient.setAttribute("y2", String(height))
      needsMeasure = false
    }

    const paint = (time = performance.now()) => {
      if (needsMeasure) measure()

      const target = window.scrollY + viewportFocus - pageTop
      const previous = renderedY ?? target
      const guide = guides.find(
        (candidate) =>
          target >= candidate.top - window.innerHeight &&
          target <= candidate.bottom + window.innerHeight &&
          (candidate === travel?.guide ||
            (Math.max(previous, target) >= candidate.top &&
              Math.min(previous, target) <= candidate.bottom))
      )
      let revealY = target
      if (guide) {
        const previousTravel = travel?.guide === guide ? travel : undefined
        const destination =
          target >= guide.top && target <= guide.bottom
            ? guide.startDistance +
              ((target - guide.top) / (guide.bottom - guide.top)) *
                (guide.endDistance - guide.startDistance)
            : trailDistanceAtY(segments, target)
        const current =
          previousTravel?.distance ?? trailDistanceAtY(segments, previous)
        const remaining = destination - current
        let distance = destination
        let velocity = 0

        if (
          !reducedMotion.matches &&
          renderedY !== undefined &&
          Math.abs(remaining) > 0.15
        ) {
          const elapsed = Math.max(0, Math.min(18, time - previousFrame))
          const direction = Math.sign(remaining)
          const carriedSpeed = Math.max(
            0,
            (previousTravel?.velocity ?? 0) * direction
          )
          // Limit speed along the visible curve, including when a scroll crosses its ends.
          const speed = Math.min(
            1.8,
            Math.abs(remaining) / 75,
            carriedSpeed + elapsed * 0.022
          )
          velocity = direction * speed
          distance = current + velocity * elapsed
          schedulePaint()
        }

        revealY = trailYAtDistance(segments, distance)
        travel =
          distance !== destination ||
          (target >= guide.top && target <= guide.bottom)
            ? { guide, distance, velocity }
            : undefined
      } else {
        travel = undefined
      }
      renderedY = revealY
      previousFrame = time

      const { d, tip: endpoint } = drawPageScrollTrail(paths, revealY)
      path.setAttribute("d", d)
      for (const { element, visibleAfter } of stops) {
        element.toggleAttribute(
          "data-trail-passed",
          endpoint !== undefined && endpoint.y >= visibleAfter
        )
      }
      tip.hidden = !endpoint
      tip.toggleAttribute(
        "data-following-guide",
        guide?.hasStops === true &&
          revealY >= guide.top &&
          revealY <= guide.bottom
      )
      if (endpoint) {
        const x = endpoint.x + trailOffset
        tip.style.transform = `translate(${x}px, ${endpoint.y}px) translate(-50%, -50%)`
      }
    }

    function schedulePaint() {
      if (animationFrame !== undefined) return
      animationFrame = window.requestAnimationFrame((time) => {
        animationFrame = undefined
        paint(time)
      })
    }

    function refresh() {
      needsMeasure = true
      schedulePaint()
    }

    const onScroll = () => {
      schedulePaint()
      tip.setAttribute("data-scrolling", "")
      window.clearTimeout(scrollIdleTimer)
      scrollIdleTimer = window.setTimeout(() => {
        tip.removeAttribute("data-scrolling")
      }, 150)
    }

    const observer = new ResizeObserver(refresh)
    observer.observe(document.body)
    observer.observe(page)
    page
      .querySelectorAll('section, article, [data-slot="accordion-item"]')
      .forEach((element) => observer.observe(element))
    page.addEventListener("load", refresh, true)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", refresh)
    paint()

    return () => {
      observer.disconnect()
      page.removeEventListener("load", refresh, true)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", refresh)
      if (animationFrame !== undefined)
        window.cancelAnimationFrame(animationFrame)
      window.clearTimeout(scrollIdleTimer)
      path.removeAttribute("d")
      for (const { element } of stops)
        element.removeAttribute("data-trail-passed")
      tip.hidden = true
      tip.removeAttribute("data-scrolling")
      tip.removeAttribute("data-following-guide")
    }
  }, [pathname])

  return (
    <main
      ref={pageRef}
      id="main-content"
      tabIndex={-1}
      className="relative site-content flex flex-1 flex-col text-foreground [--background:#fff] [--foreground:var(--color-midnight-navy)] [--muted-foreground:#34485a] [--ring:var(--color-midnight-navy)]"
      data-page-scroll-trail=""
    >
      {children}
      <svg
        key={pathname}
        ref={svgRef}
        className={styles.trail}
        aria-hidden="true"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient
            ref={gradientRef}
            id={gradientId}
            x1="0"
            x2="0"
            y1="0"
            y2="1"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="var(--color-midnight-navy)" />
            <stop offset="0.3" stopColor="var(--color-solar-orange)" />
            <stop offset="0.7" stopColor="var(--color-solar-orange)" />
            <stop offset="1" stopColor="var(--color-midnight-navy)" />
          </linearGradient>
        </defs>
        <path
          ref={pathRef}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="1"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div
        key={`${pathname}-tip`}
        ref={tipRef}
        className={styles.tip}
        data-scroll-trail-tip=""
        aria-hidden="true"
        hidden
      />
    </main>
  )
}
