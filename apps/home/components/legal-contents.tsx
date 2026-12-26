"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Popover,
  PopoverDialog,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"

type ContentsItem = {
  id: string
  title: string
}

function ContentsLinks({
  items,
  activeId,
  onSelect,
}: {
  items: readonly ContentsItem[]
  activeId: string | undefined
  onSelect: (id: string) => void
}) {
  const activeLink = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const link = activeLink.current
    const navigation = link?.closest("nav")
    if (!link || !navigation || !navigation.clientHeight) return

    const linkBounds = link.getBoundingClientRect()
    const navigationBounds = navigation.getBoundingClientRect()
    if (linkBounds.top < navigationBounds.top) {
      navigation.scrollTop += linkBounds.top - navigationBounds.top
    } else if (linkBounds.bottom > navigationBounds.bottom) {
      navigation.scrollTop += linkBounds.bottom - navigationBounds.bottom
    }
  }, [activeId])

  return (
    <ul className="mt-3 grid gap-y-1">
      {items.map(({ id, title }) => (
        <li key={id}>
          <a
            ref={id === activeId ? activeLink : undefined}
            href={`#${id}`}
            aria-current={id === activeId ? "location" : undefined}
            onClick={() => onSelect(id)}
            className="flex min-h-11 items-center rounded-lg px-2 py-2 text-base font-semibold hover:text-solar-orange focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=location]:bg-white/10 aria-[current=location]:font-bold aria-[current=location]:text-solar-orange"
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function LegalContents({
  items,
  hero,
  children,
}: {
  items: readonly ContentsItem[]
  hero: ReactNode
  children: ReactNode
}) {
  const [activeId, setActiveId] = useState(items[0]?.id)
  const [isOpen, setIsOpen] = useState(false)
  const [panelSpace, setPanelSpace] = useState({
    top: 0,
    left: 0,
    maxWidth: 320,
    maxHeight: 480,
  })
  const pageRef = useRef<HTMLDivElement>(null)
  const controlRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const headings = items
      .map(({ id }) => document.getElementById(id))
      .filter((heading): heading is HTMLElement => heading !== null)
    let frame: number | null = null

    function updateActiveSection() {
      frame = null
      const firstHeading = headings[0]
      if (!firstHeading) return

      const activationOffset = Math.min(120, window.innerHeight / 4)
      let currentHeading = firstHeading

      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > activationOffset) break
        currentHeading = heading
      }

      if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2
      ) {
        currentHeading = headings.at(-1) ?? currentHeading
      }

      setActiveId(currentHeading.id)
    }

    function scheduleUpdate() {
      if (frame === null) frame = requestAnimationFrame(updateActiveSection)
    }

    scheduleUpdate()
    window.addEventListener("scroll", scheduleUpdate, { passive: true })
    window.addEventListener("resize", scheduleUpdate)
    window.addEventListener("hashchange", scheduleUpdate)

    return () => {
      window.removeEventListener("scroll", scheduleUpdate)
      window.removeEventListener("resize", scheduleUpdate)
      window.removeEventListener("hashchange", scheduleUpdate)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [items])

  const measurePanel = useCallback(() => {
    const page = pageRef.current?.getBoundingClientRect()
    const control = controlRef.current?.getBoundingClientRect()
    if (!page || !control) return

    const top = Math.max(0, page.top) + 8
    const bottom = Math.max(top, Math.min(window.innerHeight, page.bottom) - 8)
    const right = Math.min(window.innerWidth - 8, page.right)
    const maxHeight = Math.floor(bottom - top)
    const maxWidth = Math.max(
      0,
      Math.min(384, Math.floor(right - control.right - 8))
    )
    const panelHeight = Math.min(
      maxHeight,
      panelRef.current?.getBoundingClientRect().height ?? 0
    )
    const buttonCenter = control.top + control.height / 2
    const panelCenter = Math.min(
      Math.max(buttonCenter, top + panelHeight / 2),
      bottom - panelHeight / 2
    )
    const next = {
      top: buttonCenter + Math.round(panelCenter - buttonCenter),
      left: control.right + 8,
      maxWidth,
      maxHeight,
    }

    setPanelSpace((current) =>
      current.top === next.top &&
      current.left === next.left &&
      current.maxWidth === next.maxWidth &&
      current.maxHeight === next.maxHeight
        ? current
        : next
    )
  }, [])

  useLayoutEffect(() => {
    if (isOpen) measurePanel()
  }, [isOpen, measurePanel])

  useEffect(() => {
    if (!isOpen) return

    const desktop = window.matchMedia("(width >= 64rem)")
    const closeOnDesktop = () => {
      if (desktop.matches) setIsOpen(false)
    }

    desktop.addEventListener("change", closeOnDesktop)
    window.addEventListener("scroll", measurePanel, { passive: true })
    window.addEventListener("resize", measurePanel)
    const panelObserver = new ResizeObserver(measurePanel)
    if (panelRef.current) panelObserver.observe(panelRef.current)
    closeOnDesktop()
    return () => {
      panelObserver.disconnect()
      desktop.removeEventListener("change", closeOnDesktop)
      window.removeEventListener("scroll", measurePanel)
      window.removeEventListener("resize", measurePanel)
    }
  }, [isOpen, measurePanel])

  const selectSection = (id: string) => {
    setActiveId(id)
    setIsOpen(false)
  }

  return (
    <div ref={pageRef} className="w-full pb-4 lg:pb-0">
      {hero}

      <article
        aria-labelledby="legal-heading"
        className="mx-auto grid w-full max-w-3xl gap-10 py-10 text-left mobile-xl:py-12 md:gap-12 md:py-16 lg:max-w-none lg:grid-cols-[minmax(0,18rem)_minmax(0,48rem)] lg:items-start lg:justify-center lg:gap-x-12 lg:py-20 xl:gap-x-20"
      >
        <nav
          data-scroll-sidebar=""
          aria-label="On this page"
          className="hidden rounded-2xl bg-midnight-navy p-6 text-cool-silver [--ring:white] lg:sticky lg:top-8 lg:block lg:max-h-[calc(100svh-4rem)] lg:overflow-y-auto"
        >
          <h2 className="border-b border-cool-silver/20 pb-4 text-xl font-bold text-white">
            On this page
          </h2>
          <ContentsLinks
            items={items}
            activeId={activeId}
            onSelect={selectSection}
          />
        </nav>

        {children}
      </article>

      <div
        ref={controlRef}
        data-scroll-sidebar=""
        className="sticky bottom-[calc(50dvh_-_1.375rem)] z-40 ml-[calc(max(0.25rem,env(safe-area-inset-left))_-_5vw)] w-fit lg:hidden"
      >
        <PopoverTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
          <Button
            ref={buttonRef}
            aria-label="Table of contents"
            variant="outline-brand"
            size="lg"
            className="min-h-11 rounded-full bg-midnight-navy px-5 font-bold shadow-md"
          >
            TOC
          </Button>
          <Popover
            placement="right"
            restoreFocus={buttonRef}
            shouldSkipAnimation
            shouldFlip={false}
            className="fixed! top-(--legal-popover-top)! right-auto! bottom-auto! left-(--legal-popover-left)! z-40! max-h-none! w-max -translate-y-1/2 bg-transparent p-0 text-base text-cool-silver shadow-none"
            style={
              {
                "--legal-popover-top": `${panelSpace.top}px`,
                "--legal-popover-left": `${panelSpace.left}px`,
                maxWidth: panelSpace.maxWidth,
              } as CSSProperties
            }
          >
            <PopoverDialog
              aria-labelledby="legal-mobile-contents-heading"
              className="outline-none"
            >
              <nav
                ref={panelRef}
                aria-label="On this page"
                style={{ maxHeight: panelSpace.maxHeight }}
                className="overflow-y-auto overscroll-contain rounded-2xl border border-cool-silver/20 bg-midnight-navy p-4 shadow-lg [--ring:white]"
              >
                <h2
                  id="legal-mobile-contents-heading"
                  className="border-b border-cool-silver/20 pb-3 text-lg font-bold text-white"
                >
                  On this page
                </h2>
                <ContentsLinks
                  items={items}
                  activeId={activeId}
                  onSelect={selectSection}
                />
              </nav>
            </PopoverDialog>
          </Popover>
        </PopoverTrigger>
      </div>
    </div>
  )
}
