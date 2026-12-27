"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { useState, type FormEvent } from "react"

import { useAdmin } from "../session/context.ts"
import { Confirm, Empty, ErrorNotice, Field, LoadState, PageHeader } from "../shared/ui.tsx"
import { useAction, useData } from "../shared/use-data.ts"
import { deleteTerm, listTerms, mergeTerm, saveTerm, type Term, type TermKind } from "./data.ts"

type Question = { term: Term; into?: Term } | null

function Terms({ kind, one, many }: { kind: TermKind; one: string; many: string }) {
  const { db } = useAdmin()
  const list = useData(() => listTerms(db, kind), [db, kind])
  const action = useAction()
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [question, setQuestion] = useState<Question>(null)
  const change = (run: () => Promise<unknown>) =>
    action.run(async () => {
      await run()
      list.reload()
    })

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const name = String(new FormData(form).get("name")).trim()
    if (!name) return
    void change(() => saveTerm(db, kind, { name })).then((saved) => saved && form.reset())
  }

  return (
    <section className="grid content-start gap-4">
      <h2 className="text-xl font-bold">{many}</h2>
      <form onSubmit={add} className="flex items-end gap-2">
        <Field label={`New ${one}`} className="flex-1">{(id) => <Input id={id} name="name" maxLength={60} required />}</Field>
        <Button type="submit" isDisabled={action.pending}>Add</Button>
      </form>
      <ErrorNotice error={action.error} />
      <LoadState loading={list.loading && !list.data} error={list.error} retry={list.reload} />
      {list.data?.length === 0 && <Empty>No {many.toLowerCase()} yet</Empty>}
      <ul className="grid gap-3">
        {list.data?.map((term) => (
          <Card as="li" key={term.id} className="grid gap-3 p-4">
            {editing?.id === term.id ? (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  void change(() => saveTerm(db, kind, { id: term.id, name: editing.name, active: term.active })).then((saved) => saved && setEditing(null))
                }}
              >
                <Input aria-label={`Name of ${term.name}`} className="min-w-0 flex-1" value={editing.name} onChange={(event) => setEditing({ id: term.id, name: event.target.value })} maxLength={60} required autoFocus />
                <Button type="submit">Save</Button>
                <Button variant="outline" onPress={() => setEditing(null)}>Cancel</Button>
              </form>
            ) : (
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{term.name}{!term.active && " (archived)"}</span>
                <span className="text-xs text-muted-foreground">{term.slug} · used in {term.uses} saved versions</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" aria-label={`Rename ${term.name}`} onPress={() => setEditing({ id: term.id, name: term.name })}>Rename</Button>
              <Button size="sm" variant="outline" aria-label={`${term.active ? "Archive" : "Restore"} ${term.name}`} onPress={() => void change(() => saveTerm(db, kind, { id: term.id, name: term.name, active: !term.active }))}>
                {term.active ? "Archive" : "Restore"}
              </Button>
              {term.uses === 0 && <Button size="sm" variant="destructive" aria-label={`Delete ${term.name}`} onPress={() => setQuestion({ term })}>Delete</Button>}
              {list.data!.length > 1 && (
                <NativeSelect size="sm" aria-label={`Merge ${term.name} into`} value="" onChange={(event) => setQuestion({ term, into: list.data!.find((item) => item.id === event.target.value) })}>
                  <NativeSelectOption value="">Merge into…</NativeSelectOption>
                  {list.data!.filter((item) => item.id !== term.id).map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
                </NativeSelect>
              )}
            </div>
          </Card>
        ))}
      </ul>
      <Confirm
        isOpen={question !== null}
        onOpenChange={(open) => !open && setQuestion(null)}
        title={question?.into ? `Merge ${question.term.name} into ${question.into.name}?` : `Delete ${question?.term.name}?`}
        body={question?.into ? "Articles move to the other one, including published articles." : "It is not used by any article."}
        action={question?.into ? "Merge" : "Delete"}
        onConfirm={() => {
          if (!question) return
          const { term, into } = question
          void change(() => (into ? mergeTerm(db, kind, term.id, into.id) : deleteTerm(db, kind, term.id)))
        }}
      />
    </section>
  )
}

export function TopicsScreen() {
  return (
    <>
      <PageHeader title="Topics" />
      <div className="grid gap-8 lg:grid-cols-2">
        <Terms kind="categories" one="category" many="Categories" />
        <Terms kind="tags" one="tag" many="Tags" />
      </div>
    </>
  )
}
