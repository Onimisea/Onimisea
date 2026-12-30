"use client"

import {
  initialSeraState,
  SERA_PUBLIC_KEY,
  SeraSession,
  seraMetadata,
} from "@/lib/sera-session"
import {
  SERA_WELCOME_ACTIVATION_EVENTS,
  SERA_WELCOME_AUDIO,
  isWelcomeActivation,
  SERA_WELCOME_DELAY_MS,
  SeraWelcomePlayback,
  type SeraWelcomeStatus,
} from "@/lib/sera-welcome"
import { SeraWaveform } from "@/components/sera-waveform"
import { decodeWelcomeWaveform, type WelcomeWaveform } from "@/lib/sera-waveform"
import { Button } from "@workspace/ui/components/button"
import {
  NonModalDialog,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { AudioLines, Mic, MicOff, X } from "lucide-react"
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { RetellClient } from "retell-client-js-sdk"

const SeraContext = createContext<(() => void) | null>(null)

export function useAskSera() {
  const open = useContext(SeraContext)
  if (!open) throw new Error("Ask Sera requires the shared Sera voice provider")
  return open
}

export function SeraVoiceProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [state, setState] = useState(initialSeraState)
  const welcomeAudio = useRef<HTMLAudioElement>(null)
  const welcomeSignal = useRef<WelcomeWaveform | null>(null)
  const [welcomeStatus, setWelcomeStatus] = useState<SeraWelcomeStatus>("idle")
  const [welcome] = useState(() => new SeraWelcomePlayback(() => welcomeAudio.current, setWelcomeStatus))
  const welcomeHandled = useRef(false)
  const focusOnOpen = useRef(false)
  const seraControls = useRef<HTMLDivElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const voiceToggle = useRef<HTMLButtonElement>(null)
  const [session] = useState(() => new SeraSession(
    (options) => new RetellClient({ key: SERA_PUBLIC_KEY }).createWebCall(options),
    setState
  ))

  useEffect(() => {
    // Analyze the public greeting data independently. Never interfere with playback,
    // request microphone permission, or create another audio context or Retell call.
    const controller = new AbortController()
    void fetch(SERA_WELCOME_AUDIO, { signal: controller.signal })
      .then((response) => response.ok ? response.arrayBuffer() : null)
      .then((buffer) => {
        if (buffer && !controller.signal.aborted) welcomeSignal.current = decodeWelcomeWaveform(buffer)
      })
      .catch(() => { /* Playback remains available even if visualization data fails. */ })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const closeCall = () => {
      welcome.stop()
      session.reset()
    }
    window.addEventListener("pagehide", closeCall)
    return () => {
      window.removeEventListener("pagehide", closeCall)
      closeCall()
    }
  }, [session, welcome])

  useEffect(() => {
    // Each newly loaded document starts collapsed and gets a fresh timer.
    // The in-memory guard only prevents reopening within this document.

    let due = false
    function maybeWelcome() {
      if (!due || welcomeHandled.current || document.visibilityState !== "visible") return
      welcomeHandled.current = true
      // Automatic expansion is deliberately non-modal and does not steal focus.
      setIsOpen(true)
      void welcome.play()
    }
    const timeout = window.setTimeout(() => {
      due = true
      maybeWelcome()
    }, SERA_WELCOME_DELAY_MS)
    function onVisibilityChange() {
      if (document.visibilityState === "visible") maybeWelcome()
    }
    function onPageActivation(event: Event) {
      if (document.visibilityState !== "visible" || !isWelcomeActivation(event)) return
      // The close/live-call controls retain priority over playback.
      if (seraControls.current && event.composedPath().includes(seraControls.current)) return
      void welcome.retryBlocked()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    for (const type of SERA_WELCOME_ACTIVATION_EVENTS) {
      document.addEventListener(type, onPageActivation, { capture: true, passive: true })
    }
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      for (const type of SERA_WELCOME_ACTIVATION_EVENTS) {
        document.removeEventListener(type, onPageActivation, { capture: true })
      }
    }
  }, [welcome])

  function onOpenChange(open: boolean) {
    welcomeHandled.current = true
    if (!open) {
      welcome.stop()
      session.reset()
      launcher.current?.focus()
    } else {
      focusOnOpen.current = true
    }
    setIsOpen(open)
  }

  useEffect(() => {
    if (isOpen && focusOnOpen.current) {
      voiceToggle.current?.focus()
      focusOnOpen.current = false
    }
  }, [isOpen])

  const start = () => {
    welcome.stop()
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      // Retell will handle microphone denial when the browser is supported.
      setState({ ...initialSeraState, status: "error", message: "Voice requires a secure browser with microphone support." })
      return
    }
    session.start(seraMetadata(window.location.href))
  }

  const active = state.status === "connecting" || state.status === "live"
  const status = state.status === "connecting" ? "Connecting…"
    : state.status === "live" ? state.speaking ? "Sera is speaking" : "Listening"
    : state.status === "error" ? "Unable to connect"
    : welcomeStatus === "playing" ? "Sera is speaking"
    : welcomeStatus === "loading" ? "Preparing welcome…"
    : null

  return (
    <SeraContext.Provider value={() => onOpenChange(true)}>
      {children}
      <audio ref={welcomeAudio} src={SERA_WELCOME_AUDIO} preload="auto" data-sera-welcome={welcomeStatus} onEnded={() => welcome.ended()} />
      <div ref={seraControls} className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))]">
        {isOpen && (
          <NonModalDialog
            id="sera-voice-dialog"
            aria-labelledby="sera-voice-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation()
                onOpenChange(false)
              }
            }}
            className="w-[min(9.5rem,calc(100vw-2rem))] max-h-[calc(100dvh-7rem)] gap-1 rounded-xl p-1.5 px-2 overflow-y-auto border-white/15 bg-midnight-navy text-white [--foreground:white] [--muted-foreground:var(--color-cool-silver)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
          >
            <DialogHeader className="flex-row items-center justify-between gap-1">
              <DialogTitle id="sera-voice-title" className="text-sm font-semibold">Ask Sera</DialogTitle>
              <Button variant="ghost" size="icon-xs" aria-label="Close Ask Sera" onPress={() => onOpenChange(false)}>
                <X aria-hidden="true" className="size-4" />
              </Button>
            </DialogHeader>
            <div className="flex flex-col items-center gap-1">
              <SeraWaveform
                expanded={state.waveformExpanded || welcomeStatus === "playing"}
                welcomePlaying={welcomeStatus === "playing"}
                session={session}
                welcomeAudio={welcomeAudio}
                welcomeSignal={welcomeSignal}
              />
              {status && <p role="status" className="text-center text-xs leading-4 text-cool-silver">{status}</p>}
              {state.status === "error" && state.message && <p role="alert" className="text-center text-xs text-cool-silver">{state.message}</p>}
              <Button
                ref={voiceToggle}
                variant={active ? "outline-brand" : "brand"}
                size="sm"
                className="h-9 w-full gap-1 px-2 text-xs"
                aria-pressed={active}
                onPress={() => active ? session.end() : start()}
              >
                {active ? <MicOff aria-hidden="true" className="size-3.5" /> : <Mic aria-hidden="true" className="size-3.5" />}
                {active ? "Stop voice" : "Ready to talk"}
              </Button>
            </div>
          </NonModalDialog>
        )}
        <Button
          ref={launcher}
          variant="brand"
          size="icon-lg"
          aria-label={isOpen ? "Close Sera voice panel" : "Open Ask Sera voice panel"}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? "sera-voice-dialog" : undefined}
          onPress={() => onOpenChange(!isOpen)}
          className="size-14 rounded-full border border-white/20 bg-solar-orange text-white shadow-lg"
        >
          {isOpen ? <X aria-hidden="true" className="size-6" /> : <AudioLines aria-hidden="true" className="size-7" strokeWidth={2} />}
        </Button>
      </div>
    </SeraContext.Provider>
  )
}
