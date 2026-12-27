"use client"

import { Button } from "@workspace/ui/components/button"

export default function ArticleError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="site-content grid justify-items-center gap-4 py-16 text-center">
      <h1 className="site-section-heading">This article cannot be loaded right now</h1>
      <Button onPress={reset} className="min-h-11 px-6">Try again</Button>
    </div>
  )
}
