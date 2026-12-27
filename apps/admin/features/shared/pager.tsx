import { Button } from "@workspace/ui/components/button"

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size))
  if (pages === 1) return null
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-3 text-sm">
      <Button variant="outline" isDisabled={page <= 1} onPress={() => onPage(page - 1)}>Previous</Button>
      <span>Page {page} of {pages}</span>
      <Button variant="outline" isDisabled={page >= pages} onPress={() => onPage(page + 1)}>Next</Button>
    </nav>
  )
}
