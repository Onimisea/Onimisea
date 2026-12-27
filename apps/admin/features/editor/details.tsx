"use client"

// Everything about an article apart from its title and body.

import { Card } from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import { isSlug } from "@workspace/blog/slug"

import type { DraftChanges } from "../articles/data.ts"
import { MediaChoice } from "../media/media-choice.tsx"
import { useAdmin } from "../session/context.ts"
import { useData } from "../shared/use-data.ts"
import { Field } from "../shared/ui.tsx"
import { getMedia } from "../media/data.ts"

export type Values = Required<Omit<DraftChanges, "body">>

export interface Options {
  categories: { id: string; name: string; active: boolean }[]
  tags: { id: string; name: string; active: boolean }[]
  articles: { id: string; title: string }[]
}

type Change = (changes: Partial<Values>) => void

function Checks({ legend, items, chosen, onChange }: { legend: string; items: { id: string; label: string }[]; chosen: string[]; onChange: (ids: string[]) => void }) {
  if (items.length === 0) return null
  return (
    <fieldset className="grid max-h-48 gap-2 overflow-y-auto">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {items.map((item) => (
        <Checkbox
          key={item.id}
          className="flex min-h-6 w-auto items-center justify-start gap-2 rounded border-0 bg-transparent text-sm data-selected:bg-transparent data-selected:text-foreground [&>span]:size-4 [&>span]:rounded [&>span]:border [&>span]:border-input"
          isSelected={chosen.includes(item.id)}
          onChange={(selected) => onChange(selected ? [...chosen, item.id] : chosen.filter((id) => id !== item.id))}
        >
          {item.label}
        </Checkbox>
      ))}
    </fieldset>
  )
}

function Featured({ values, change }: { values: Values; change: Change }) {
  const { db } = useAdmin()
  const id = values.featured_media_id
  const file = useData(async () => (id ? (await getMedia(db, [id])).get(id) : undefined), [db, id])
  return (
    <>
      <MediaChoice
        label="Featured media"
        kinds={["image", "video"]}
        value={id}
        // A new file does not inherit the old one's poster, captions or description.
        onChange={(featured_media_id) => change({ featured_media_id, featured_poster_id: null, featured_captions_id: null, featured_alt: "", featured_transcript: "" })}
      />
      {id && (
        <Field label="Featured media description">
          {(field) => <Input id={field} maxLength={300} value={values.featured_alt ?? ""} onChange={(event) => change({ featured_alt: event.target.value })} />}
        </Field>
      )}
      {file.data?.kind === "video" && (
        <>
          <MediaChoice label="Featured poster" kinds={["image"]} value={values.featured_poster_id} onChange={(featured_poster_id) => change({ featured_poster_id })} />
          <MediaChoice label="Featured captions" kinds={["captions"]} value={values.featured_captions_id} onChange={(featured_captions_id) => change({ featured_captions_id })} />
          <Field label="Featured transcript">
            {(field) => <Textarea id={field} rows={3} value={values.featured_transcript ?? ""} onChange={(event) => change({ featured_transcript: event.target.value })} />}
          </Field>
        </>
      )}
    </>
  )
}

export function Details({ values, options, change }: { values: Values; options: Options; change: Change }) {
  const text = (name: "subtitle" | "seo_title", label: string, max: number) => (
    <Field label={label}>{(id) => <Input id={id} maxLength={max} value={values[name] ?? ""} onChange={(event) => change({ [name]: event.target.value })} />}</Field>
  )
  const area = (name: "excerpt" | "seo_description", label: string, max: number) => (
    <Field label={label}>{(id) => <Textarea id={id} rows={3} maxLength={max} value={values[name] ?? ""} onChange={(event) => change({ [name]: event.target.value })} />}</Field>
  )
  // Inactive entries stay listed only while this article still uses them.
  const usable = <T extends { id: string; active: boolean }>(items: T[], chosen: (string | null)[]) =>
    items.filter((item) => item.active || chosen.includes(item.id))

  return (
    <>
      <Card className="grid content-start gap-4 p-4">
        <h2 className="font-bold">Details</h2>
        {text("subtitle", "Subtitle", 250)}
        {area("excerpt", "Summary", 400)}
        <Field label="Address" hint={values.slug && !isSlug(values.slug) ? "Use lower case letters, numbers and hyphens" : "The end of the article's web address"}>
          {(id) => <Input id={id} maxLength={80} value={values.slug ?? ""} aria-invalid={Boolean(values.slug && !isSlug(values.slug))} onChange={(event) => change({ slug: event.target.value })} />}
        </Field>
        <Field label="Category">
          {(id) => (
            <NativeSelect id={id} className="w-full" value={values.category_id ?? ""} onChange={(event) => change({ category_id: event.target.value || null })}>
              <NativeSelectOption value="">None</NativeSelectOption>
              {usable(options.categories, [values.category_id]).map((item) => <NativeSelectOption key={item.id} value={item.id}>{item.name}</NativeSelectOption>)}
            </NativeSelect>
          )}
        </Field>
        <Checks legend="Tags" items={usable(options.tags, values.tag_ids).map((item) => ({ id: item.id, label: item.name }))} chosen={values.tag_ids} onChange={(tag_ids) => change({ tag_ids })} />
      </Card>
      <Card className="grid content-start gap-4 p-4">
        <h2 className="font-bold">Media and sharing</h2>
        <Featured values={values} change={change} />
        <MediaChoice label="Social image" kinds={["image"]} value={values.social_media_id} onChange={(social_media_id) => change({ social_media_id })} />
        {text("seo_title", "Search engine title", 70)}
        {area("seo_description", "Search engine description", 200)}
        <Checks legend="Related articles" items={options.articles.map((item) => ({ id: item.id, label: item.title }))} chosen={values.related_article_ids ?? []} onChange={(related_article_ids) => change({ related_article_ids })} />
      </Card>
    </>
  )
}
