import { Badge } from "@workspace/ui/components/badge"

import { formatDate } from "../shared/ui.tsx"

const LABELS = { draft: "Draft", published: "Published", unpublished: "Unpublished", archived: "Archived", scheduled: "Scheduled" }

export function StatusBadge({ status, publishAt }: { status: keyof typeof LABELS; publishAt?: string | null }) {
  const scheduled = status === "published" && publishAt && new Date(publishAt) > new Date()
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge variant={status === "published" ? "default" : "outline"}>{LABELS[scheduled ? "scheduled" : status]}</Badge>
      {scheduled && <span className="text-xs text-muted-foreground">{formatDate(publishAt)}</span>}
    </span>
  )
}
