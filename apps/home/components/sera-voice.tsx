"use client"

import {
  initialSeraState,
  SERA_PUBLIC_KEY,
  SeraSession,
  seraMetadata,
} from "@/lib/sera-session"
import { Button } from "@workspace/ui/components/button"
import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Mic, MicOff, PhoneOff, Sparkle } from "lucide-react"
import Link from "next/link"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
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
  const [session] = useState(() => new SeraSession(
    (options) => new RetellClient({ key: SERA_PUBLIC_KEY }).createWebCall(options),
    setState
  ))

  useEffect(() => {
    const closeCall = () => session.reset()
    window.addEventListener("pagehide", closeCall)
    return () => {
      window.removeEventListener("pagehide", closeCall)
      session.reset()
    }
  }, [session])

  function onOpenChange(open: boolean) {
    if (!open) session.reset()
    setIsOpen(open)
  }

  const start = () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      // Retell will handle microphone denial when the browser is supported.
      setState({ ...initialSeraState, status: "error", message: "Voice requires a secure browser with microphone support." })
      return
    }
    session.start(seraMetadata(window.location.href))
  }

  const busy = state.status === "connecting" || state.status === "live"
  const status = state.status === "connecting" ? "Connecting…"
    : state.status === "live" ? state.speaking ? "Sera is speaking" : state.muted ? "Microphone muted" : "Listening"
    : state.status === "ended" ? "Conversation ended"
    : state.status === "error" ? "Unable to connect"
    : "Voice assistant"

  return (
    <SeraContext.Provider value={() => onOpenChange(true)}>
      {children}
      <SheetContent
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        side="bottom"
        className="mx-auto max-h-[90dvh] max-w-lg overflow-y-auto rounded-t-2xl bg-midnight-navy pb-[env(safe-area-inset-bottom)] [--foreground:white] [--muted-foreground:var(--color-cool-silver)]"
        closeButtonVariant="outline-brand"
      >
        <SheetHeader className="pr-16">
          <SheetTitle className="text-xl font-semibold">Ask Sera</SheetTitle>
          <SheetDescription>Onimisea’s AI voice assistant</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col items-center gap-4 px-6 pb-6 text-center">
          <div className="flex size-24 items-center justify-center rounded-full border border-solar-orange/50 bg-deep-navy-black text-solar-orange">
            <Sparkle aria-hidden="true" className={state.speaking ? "size-12 motion-safe:animate-pulse" : "size-10"} strokeWidth={1.5} />
          </div>
          <p role="status" className="text-base font-semibold text-white">{status}</p>
          {!busy && (
            <>
              <p className="text-sm leading-relaxed text-cool-silver">
                Speak with Sera about Onimisea, ask about our services, or book a 30-minute discovery call.
              </p>
              <p className="text-left text-sm leading-relaxed text-cool-silver">
                Retell AI temporarily processes your microphone audio with Zero Data Retention. We keep only necessary enquiry details and a short summary. By continuing, you agree to information use described in our{" "}
                <Link href="/privacy" onClick={() => onOpenChange(false)} className="font-semibold text-solar-orange">Privacy Policy</Link>{" "}
                and{" "}
                <Link href="/terms" onClick={() => onOpenChange(false)} className="font-semibold text-solar-orange">Terms of Use</Link>.
                You can stop at any time. Sessions are limited to 10 minutes.
              </p>
            </>
          )}
          {state.message && <p role={state.status === "error" ? "alert" : "status"} className="text-sm text-cool-silver">{state.message}</p>}
          {busy ? (
            <div className="flex w-full flex-wrap justify-center gap-3">
              {state.status === "live" && (
                <Button variant="outline-brand" size="lg" aria-pressed={state.muted} onPress={() => session.toggleMute()}>
                  {state.muted ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
                  {state.muted ? "Unmute" : "Mute"}
                </Button>
              )}
              <Button variant="outline-brand" size="lg" onPress={() => session.end()}>
                <PhoneOff aria-hidden="true" /> End call
              </Button>
            </div>
          ) : (
            <Button variant="brand" size="lg" className="min-h-11 w-full" onPress={start}>
              <Mic aria-hidden="true" /> {state.status === "idle" ? "Continue and talk" : "Start a new conversation"}
            </Button>
          )}
        </div>
      </SheetContent>
    </SeraContext.Provider>
  )
}
