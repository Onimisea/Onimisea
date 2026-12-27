"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { useState, type FormEvent } from "react"

import { MediaChoice } from "../media/media-choice.tsx"
import { useAdmin } from "../session/context.ts"
import { ErrorNotice, Field, LoadState, PageHeader } from "../shared/ui.tsx"
import { useAction, useData } from "../shared/use-data.ts"
import { loadSettings, publishedChoices, saveSettings, type Settings } from "./data.ts"

function SettingsForm({ initial, choices }: { initial: Settings; choices: { id: string; title: string }[] }) {
  const { db, api } = useAdmin()
  const [settings, setSettings] = useState(initial)
  const [saved, setSaved] = useState(false)
  const action = useAction()
  const set = (changes: Partial<Settings>) => {
    setSaved(false)
    setSettings((current) => ({ ...current, ...changes }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void action.run(async () => {
      const publisher_name = settings.publisher_name.trim()
      if (!publisher_name) throw new Error("Enter a publisher name")
      // Both pictures are shown publicly, so their public copies must exist.
      for (const key of ["default_social_media_id", "publisher_avatar_media_id"] as const) {
        const id = settings[key]
        if (id && id !== initial[key]) await api.promote(id)
      }
      await saveSettings(db, { ...settings, publisher_name })
      setSaved(true)
    })
  }

  return (
    <form onSubmit={submit} className="grid max-w-xl gap-6" noValidate>
      <section className="grid gap-4" aria-labelledby="profile">
        <h2 id="profile" className="text-lg font-bold">Profile</h2>
        <Field label="Publisher name" hint="Shown as the writer of every article.">
          {(id) => <Input id={id} maxLength={100} value={settings.publisher_name} onChange={(event) => set({ publisher_name: event.target.value })} />}
        </Field>
        <MediaChoice label="Avatar" round kinds={["image"]} value={settings.publisher_avatar_media_id} onChange={(publisher_avatar_media_id) => set({ publisher_avatar_media_id })} />
      </section>
      <h2 className="text-lg font-bold">Blog</h2>
      <Field label="Featured article" hint="Without a choice, the latest published article is featured.">
        {(id) => (
          <NativeSelect id={id} className="w-full" value={settings.featured_article_id ?? ""} onChange={(event) => set({ featured_article_id: event.target.value || null })}>
            <NativeSelectOption value="">Latest article</NativeSelectOption>
            {choices.map((choice) => <NativeSelectOption key={choice.id} value={choice.id}>{choice.title}</NativeSelectOption>)}
          </NativeSelect>
        )}
      </Field>
      <MediaChoice label="Default social image" kinds={["image"]} value={settings.default_social_media_id} onChange={(default_social_media_id) => set({ default_social_media_id })} />
      <ErrorNotice error={action.error} />
      {saved && <p role="status" className="text-sm font-semibold">Settings saved</p>}
      <Button type="submit" className="justify-self-start" isDisabled={action.pending}>Save settings</Button>
    </form>
  )
}

export function SettingsScreen() {
  const { db } = useAdmin()
  const data = useData(async () => ({ settings: await loadSettings(db), choices: await publishedChoices(db) }), [db])
  return (
    <>
      <PageHeader title="Settings" />
      <LoadState loading={data.loading && !data.data} error={data.error} retry={data.reload} />
      {data.data && <SettingsForm initial={data.data.settings} choices={data.data.choices} />}
    </>
  )
}
