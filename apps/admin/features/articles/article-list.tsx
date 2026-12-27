"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { useAdmin } from "../session/context.ts"
import { Pager } from "../shared/pager.tsx"
import { Empty, ErrorNotice, Field, formatDate, LoadState, PageHeader } from "../shared/ui.tsx"
import { useAction, useData } from "../shared/use-data.ts"
import { listTerms } from "../taxonomy/data.ts"
import { duplicateArticle, listArticles, PAGE_SIZE, type ArticleFilters, type ArticleStatus } from "./data.ts"
import { NewArticle } from "./new-article.tsx"
import { StatusBadge } from "./status.tsx"

export const ARTICLE_LINK = "rounded font-semibold outline-none transition-colors duration-120 hover:text-solar-orange focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"

export function ArticleList() {
  const { db } = useAdmin()
  const router = useRouter()
  const [filters, setFilters] = useState<ArticleFilters>({ page: 1, sort: "updated" })
  const list = useData(() => listArticles(db, filters), [db, filters])
  const options = useData(async () => ({ categories: await listTerms(db, "categories") }), [db])
  const action = useAction()
  // Any new filter starts again from the first page.
  const filter = (changes: ArticleFilters) => setFilters((current) => ({ ...current, page: 1, ...changes }))

  const select = (label: string, value: string, onChange: (value: string) => void, choices: [string, string][]) => (
    <Field label={label}>
      {(id) => (
        <NativeSelect id={id} className="w-full" value={value} onChange={(event) => onChange(event.target.value)}>
          {choices.map(([key, text]) => <NativeSelectOption key={key} value={key}>{text}</NativeSelectOption>)}
        </NativeSelect>
      )}
    </Field>
  )

  return (
    <>
      <PageHeader title="Articles"><NewArticle /></PageHeader>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Field label="Search titles">
          {(id) => <Input id={id} type="search" value={filters.search ?? ""} onChange={(event) => filter({ search: event.target.value })} />}
        </Field>
        {select("Status", filters.status ?? "", (value) => filter({ status: (value || undefined) as ArticleStatus | undefined }), [
          ["", "All"], ["draft", "Draft"], ["published", "Published or scheduled"], ["unpublished", "Unpublished"], ["archived", "Archived"],
        ])}
        {select("Category", filters.categoryId ?? "", (value) => filter({ categoryId: value || undefined }), [
          ["", "All"], ...(options.data?.categories ?? []).map((item): [string, string] => [item.id, item.name]),
        ])}
        {select("Sort by", filters.sort ?? "updated", (value) => filter({ sort: value as ArticleFilters["sort"] }), [
          ["updated", "Last changed"], ["published", "Publication date"], ["title", "Title"],
        ])}
      </div>
      <ErrorNotice error={action.error} />
      <LoadState loading={list.loading && !list.data} error={list.error} retry={list.reload} />
      {list.data && !list.error && (list.data.rows.length === 0 ? (
        <Empty>No articles found</Empty>
      ) : (
        <Table className="min-w-2xl text-left text-sm" containerClassName="rounded-2xl border">
          <TableHeader className="bg-muted">
            <TableRow>
              {["Title", "Status", "Category", "Changed", "Actions"].map((name) => <TableHead key={name} className="p-3">{name}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.data.rows.map((row) => (
              <TableRow key={row.id} className="border-t">
                <TableCell className="max-w-64 p-3 break-words">
                  <Link href={`/articles/${row.id}`} className={ARTICLE_LINK}>{row.title || "Untitled"}</Link>
                </TableCell>
                <TableCell className="p-3"><StatusBadge status={row.status} publishAt={row.publishAt} /></TableCell>
                <TableCell className="p-3">{row.category}</TableCell>
                <TableCell className="p-3 whitespace-nowrap">{formatDate(row.updatedAt)}</TableCell>
                <TableCell className="p-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" aria-label={`Preview ${row.title}`} onPress={() => router.push(`/articles/${row.id}/preview`)}>Preview</Button>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Duplicate ${row.title}`}
                      isDisabled={action.pending}
                      onPress={() => void action.run(async () => router.push(`/articles/${await duplicateArticle(db, row.id)}`))}
                    >
                      Duplicate
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
      <Pager page={filters.page ?? 1} size={PAGE_SIZE} total={list.data?.total ?? 0} onPage={(page) => setFilters((current) => ({ ...current, page }))} />
    </>
  )
}
