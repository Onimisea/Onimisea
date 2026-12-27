import { buttonVariants } from "@workspace/ui/components/button"
import Link from "next/link"

/** Opens a blank article; nothing is created until something is written. */
export function NewArticle() {
  return (
    <Link href="/articles/new" prefetch={false} data-slot="button" className={buttonVariants()}>
      New article
    </Link>
  )
}
