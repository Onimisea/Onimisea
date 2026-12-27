"use client"

import { Card } from "@workspace/ui/components/card"
import Link from "next/link"

import { useAdmin } from "../session/context.ts"
import { Empty, formatDate, LoadState, PageHeader } from "../shared/ui.tsx"
import { useData } from "../shared/use-data.ts"
import { ARTICLE_LINK } from "./article-list.tsx"
import { dashboard, type ArticleSummary } from "./data.ts"
import { NewArticle } from "./new-article.tsx"
import { StatusBadge } from "./status.tsx"

const OBJECTS: Record<string, string> = { article: "Article", media: "File", category: "Category", tag: "Tag", categories: "Category", tags: "Tag" }

function Articles({ title, rows, empty }: { title: string; rows: ArticleSummary[]; empty: string }) {
  return (
    <Card className="grid content-start gap-3 p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {rows.length === 0 && <Empty>{empty}</Empty>}
      <ul className="grid gap-3">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2">
            <Link href={`/articles/${row.id}`} className={ARTICLE_LINK}>{row.title || "Untitled"}</Link>
            <StatusBadge status={row.status} publishAt={row.publishAt} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function Dashboard() {
  const { db } = useAdmin()
  const summary = useData(() => dashboard(db), [db])
  return (
    <>
      <PageHeader title="Dashboard"><NewArticle /></PageHeader>
      <LoadState loading={summary.loading} error={summary.error} retry={summary.reload} />
      {summary.data && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Articles title="Continue writing" rows={summary.data.drafts} empty="No drafts" />
          <Articles title="Recently published" rows={summary.data.published} empty="Nothing published yet" />
          <Card className="grid content-start gap-3 p-5">
            <h2 className="text-lg font-bold">Recent activity</h2>
            {summary.data.activity.length === 0 && <Empty>No activity yet</Empty>}
            <ul className="grid gap-3 text-sm">
              {summary.data.activity.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-2">
                  <span>{OBJECTS[item.object_type] ?? item.object_type} {item.event.replace(/^(media|category|tag) /, "")}</span>
                  <time className="text-muted-foreground" dateTime={item.created_at}>{formatDate(item.created_at)}</time>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}
