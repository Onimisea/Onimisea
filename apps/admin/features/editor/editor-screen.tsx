"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import type { ContentDocument } from "@workspace/blog/content"
import { isSlug, slugify } from "@workspace/blog/slug"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { createArticle, listRevisions, loadDraft, restoreRevision, saveDraft, unarchiveArticle, type Draft, type DraftChanges } from "../articles/data.ts"
import { StatusBadge } from "../articles/status.tsx"
import { useAdmin } from "../session/context.ts"
import { publishedChoices } from "../settings/data.ts"
import { Confirm, ErrorNotice, Field, formatDate, LoadState, PageHeader } from "../shared/ui.tsx"
import { useAction, useData } from "../shared/use-data.ts"
import { listTerms } from "../taxonomy/data.ts"
import { createAutosave, type SaveState } from "./autosave.ts"
import { Details, type Options, type Values } from "./details.tsx"
import { wordCount } from "./document.ts"
import { forget, keep, recover } from "./recovery.ts"
import { RichEditor } from "./rich-editor.tsx"

const NULLABLE = ["subtitle", "slug", "seo_title", "seo_description", "featured_alt", "featured_transcript"] as const

/** An empty field means none; a half-typed address is not sent. */
function prepare(changes: DraftChanges) {
  const result: Record<string, unknown> = { ...changes }
  for (const name of NULLABLE) if (result[name] === "") result[name] = null
  if (typeof result.slug === "string" && !isSlug(result.slug)) delete result.slug
  return result as DraftChanges
}

/** An article that does not exist yet: it is created on the first change. */
const BLANK = {
  article: { id: "", status: "draft", publish_at: null, lock_version: 1 },
  revision: { id: "", title: "", slug: null, excerpt: "", body: { type: "doc", content: [] }, related_article_ids: [] },
  tagIds: [],
} as unknown as Draft

interface Request {
  title: string
  body: string
  action: string
  run: () => Promise<unknown>
}

function Editing({ openedId, draft, options, recovered, delay, reload, onDone }: {
  openedId?: string
  draft: Draft
  options: Options
  recovered: DraftChanges | null
  delay?: number
  reload: (id: string) => void
  onDone: (message: string) => void
}) {
  const { db, api } = useAdmin()
  const router = useRouter()
  const { article, revision } = draft
  const [id, setId] = useState(openedId ?? "")
  const idRef = useRef(id)
  const mounted = useRef(true)
  const wasLive = Boolean(article.publish_at && Date.parse(article.publish_at) <= Date.now())
  // A new article has a title but no address yet.
  const [suggested] = useState(() => (!wasLive && !revision.slug && !recovered?.slug ? slugify(recovered?.title ?? revision.title) : ""))
  const [{ values, body }, setState] = useState(() => {
    const merged = { ...revision, tag_ids: draft.tagIds, ...recovered, ...(suggested && { slug: suggested }) }
    return { values: merged as unknown as Values, body: merged.body as unknown as ContentDocument }
  })
  const [save, setSave] = useState<SaveState>({ status: "saved" })
  const [publishAt, setPublishAt] = useState("")
  const [request, setRequest] = useState<Request | null>(null)
  const action = useAction()
  const history = useData(async () => (id ? listRevisions(db, id) : []), [db, id])

  const [autosave] = useState(() =>
    createAutosave<DraftChanges>({
      version: article.lock_version,
      delay,
      save: async (changes, version) => {
        if (!idRef.current) {
          idRef.current = await createArticle(db, "")
          forget("new")
          // Change the address without reloading, so writing is not interrupted.
          if (mounted.current) {
            setId(idRef.current)
            window.history.replaceState(null, "", `/articles/${idRef.current}`)
          }
        }
        return saveDraft(db, idRef.current, version, changes)
      },
      onState: setSave,
      onPending: (changes, version) => keep(idRef.current || "new", changes, version),
    }),
  )

  const published = article.status === "published"
  const scheduled = published && !wasLive
  // The address follows the title until someone types their own, or it goes live.
  const follows = useRef(!wasLive && (!revision.slug || revision.slug === slugify(revision.title)))

  const addressSent = useRef(false)
  const change = useCallback(
    (changes: Partial<Values> & { body?: ContentDocument }) => {
      if ("slug" in changes) follows.current = false
      const extra = changes.title !== undefined && follows.current ? { slug: slugify(changes.title) } : {}
      const all = { ...changes, ...extra }
      const { body: nextBody, ...fields } = all
      setState((current) => ({ values: { ...current.values, ...fields }, body: nextBody ?? current.body }))
      const prepared = prepare(all)
      if (prepared.slug !== undefined) addressSent.current = true
      if (Object.keys(prepared).length) autosave.change(prepared)
    },
    [autosave],
  )

  useEffect(() => {
    mounted.current = true
    if (recovered) autosave.change(prepare(recovered))
    const warn = (event: BeforeUnloadEvent) => {
      if (autosave.dirty()) event.preventDefault()
    }
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "s") {
        event.preventDefault()
        void autosave.flush().catch(() => {})
      }
    }
    window.addEventListener("beforeunload", warn)
    window.addEventListener("keydown", shortcut)
    return () => {
      mounted.current = false
      window.removeEventListener("beforeunload", warn)
      window.removeEventListener("keydown", shortcut)
      // Leaving the page inside the admin: save what is left.
      void autosave.flush().catch(() => {}).finally(autosave.stop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for this draft
  }, [])

  /** Saves first, so the action applies to what is on screen. */
  const act = (run: (version: number) => Promise<unknown>, message: string) =>
    action.run(async () => {
      await run(await autosave.flush())
      onDone(message)
      reload(idRef.current)
    })

  const publish = (at: string | undefined, message: string) => {
    // The suggested address is saved only once it is going to be used.
    if (suggested && !addressSent.current) autosave.change(prepare({ slug: suggested }))
    return act((version) => api.publish(idRef.current, version, at), message)
  }
  const ask = (title: string, label: string, text: string, run: Request["run"]) => setRequest({ title, action: label, body: text, run })
  const withdraw = (label: "Unpublish" | "Archive" | "Cancel schedule", text: string) =>
    ask(`${label}?`, label, text, () => act((version) => api.withdraw(id, version, label === "Archive" ? "archive" : "unpublish"), label === "Archive" ? "Archived" : "Withdrawn"))

  // Nothing can be previewed or published before anything is written.
  const started = id !== "" || save.status !== "saved"
  const words = wordCount(body)
  const saveText = {
    saved: save.savedAt ? `Saved at ${save.savedAt.toLocaleTimeString()}` : id ? "Saved" : "Not saved yet",
    unsaved: "Unsaved changes",
    saving: "Saving…",
    failed: `Not saved: ${save.message}. Trying again.`,
    conflict: "This article changed somewhere else. Your latest edits are not saved.",
  }[save.status]

  return (
    <>
      <PageHeader title={openedId ? "Edit article" : "New article"}>
        <StatusBadge status={article.status as "draft"} publishAt={article.publish_at} />
        <p role="status" className={save.status === "failed" || save.status === "conflict" ? "text-sm font-semibold text-destructive" : "text-sm text-muted-foreground"}>{saveText}</p>
        <Button variant="outline" isDisabled={action.pending || !started} onPress={() => void action.run(async () => { await autosave.flush(); router.push(`/articles/${idRef.current}/preview`) })}>Preview</Button>
      </PageHeader>
      {save.status === "conflict" && (
        <Button className="justify-self-start" onPress={() => { autosave.stop(); forget(id); reload(id) }}>Discard mine and reload</Button>
      )}
      {recovered && <p role="status" className="text-sm font-semibold">Recovered changes that had not been saved.</p>}
      <ErrorNotice error={action.error} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 gap-4">
          <Field label="Title">
            {(field) => <Input id={field} className="h-auto py-3 font-heading text-xl font-bold md:text-2xl" maxLength={200} value={values.title} onChange={(event) => change({ title: event.target.value })} />}
          </Field>
          <RichEditor content={body} onChange={(document) => change({ body: document })} />
          <p className="text-sm text-muted-foreground">{words} words · {Math.max(1, Math.ceil(words / 200))} min read</p>
        </div>

        <div className="grid min-w-0 content-start gap-4">
          <Card className="grid gap-3 p-4">
            <h2 className="font-bold">Publishing</h2>
            {article.status === "archived" ? (
              <Button onPress={() => void act((version) => unarchiveArticle(db, id, version), "Restored from the archive")}>Restore from archive</Button>
            ) : (
              <>
                {!wasLive && (
                  <Field label="Publish at" hint={`Times are in ${Intl.DateTimeFormat().resolvedOptions().timeZone}`}>
                    {(field) => <Input id={field} type="datetime-local" data-filled={publishAt ? true : undefined} value={publishAt} onChange={(event) => setPublishAt(event.target.value)} />}
                  </Field>
                )}
                <div className="flex flex-wrap gap-2">
                  {!wasLive && publishAt && (
                    <Button isDisabled={action.pending || !started} onPress={() => ask("Schedule this article?", "Schedule", `It becomes public on ${formatDate(publishAt)}.`, () => publish(new Date(publishAt).toISOString(), "Scheduled"))}>Schedule</Button>
                  )}
                  {scheduled ? (
                    <>
                      <Button isDisabled={action.pending} onPress={() => ask("Update the scheduled article?", "Update schedule", `It still becomes public on ${formatDate(article.publish_at!)}.`, () => publish(article.publish_at!, "Schedule updated"))}>Update schedule</Button>
                      <Button variant="outline" isDisabled={action.pending} onPress={() => ask("Publish now?", "Publish now", "It becomes public immediately.", () => publish(undefined, "Published"))}>Publish now</Button>
                      <Button variant="outline" onPress={() => withdraw("Cancel schedule", "It returns to a draft.")}>Cancel schedule</Button>
                    </>
                  ) : (
                    <Button variant={publishAt ? "outline" : "default"} isDisabled={action.pending || !started} onPress={() => {
                      const label = published ? "Update" : "Publish"
                      ask(`${label} this article?`, label, published ? "Readers see the new version immediately." : "It becomes public immediately.", () => publish(undefined, published ? "Updated" : "Published"))
                    }}>{published ? "Update" : "Publish"}</Button>
                  )}
                  {published && !scheduled && <Button variant="outline" onPress={() => withdraw("Unpublish", "Readers can no longer open it. Your content is kept.")}>Unpublish</Button>}
                  {id && <Button variant="destructive" onPress={() => withdraw("Archive", "It is hidden from the site and kept here with its history.")}>Archive</Button>}
                </div>
              </>
            )}
          </Card>

          <Details values={values} options={options} change={change} />

          {id && (
            <Card className="grid gap-3 p-4">
              <h2 className="font-bold">History</h2>
              <LoadState loading={history.loading && !history.data} error={history.error} retry={history.reload} />
              <ul className="grid max-h-72 gap-3 overflow-y-auto text-sm">
                {history.data?.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>Version {item.number} · {formatDate(item.updated_at)}{item.published_at && " · published"}</span>
                    {item.id !== revision.id && (
                      <Button size="sm" variant="outline" aria-label={`Restore version ${item.number}`} onPress={() => ask(`Restore version ${item.number}?`, "Restore", "It becomes your working draft. What is public stays as it is until you publish.", () => act((version) => restoreRevision(db, id, item.id, version), `Version ${item.number} restored`))}>Restore</Button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      <Confirm
        isOpen={request !== null}
        onOpenChange={(open) => !open && setRequest(null)}
        title={request?.title ?? ""}
        body={request?.body}
        action={request?.action ?? ""}
        onConfirm={() => void request?.run()}
      />
    </>
  )
}

/** Without an id, this is a new article. */
export function EditorScreen({ id, delay }: { id?: string; delay?: number }) {
  const { db } = useAdmin()
  const [message, setMessage] = useState("")
  const [open, setOpen] = useState({ id, round: 0 })
  const draft = useData(async () => {
    const loaded = open.id ? await loadDraft(db, open.id) : BLANK
    return { ...loaded, round: open.round, recovered: recover(open.id ?? "new", loaded.article.lock_version) }
  }, [db, open])
  const options = useData(async (): Promise<Options> => {
    const [categories, tags, articles] = await Promise.all([listTerms(db, "categories"), listTerms(db, "tags"), publishedChoices(db)])
    return { categories, tags, articles: articles.filter((article) => article.id !== open.id) }
  }, [db, open.id])

  const failed = draft.error ?? options.error
  if (failed || !draft.data || !options.data || draft.data.round !== open.round) {
    return <LoadState loading={!failed} error={failed} retry={() => { draft.reload(); options.reload() }} />
  }
  return (
    <>
      {message && <p role="status" className="rounded-2xl border border-solar-orange p-3 text-sm font-semibold">{message}</p>}
      <Editing
        key={`${open.id ?? "new"}:${open.round}`}
        openedId={open.id}
        draft={draft.data}
        options={options.data}
        recovered={draft.data.recovered}
        delay={delay}
        reload={(loaded) => setOpen((current) => ({ id: loaded, round: current.round + 1 }))}
        onDone={setMessage}
      />
    </>
  )
}
