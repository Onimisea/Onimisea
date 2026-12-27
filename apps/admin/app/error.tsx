"use client"

import { Button } from "@workspace/ui/components/button"

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="site-content grid flex-1 place-content-center justify-items-center gap-4 py-10 text-center">
      <h1 className="text-2xl font-extrabold">Something went wrong</h1>
      <Button onPress={reset}>Try again</Button>
    </main>
  )
}
