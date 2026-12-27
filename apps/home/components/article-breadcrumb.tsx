"use client"

import { Breadcrumb } from "@workspace/ui/components/breadcrumb"
import Link from "next/link"

export function ArticleBreadcrumb({ title }: { title: string }) {
  return (
    <Breadcrumb
      items={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: title }]}
      renderLink={({ href, ...props }) => <Link {...props} href={href!} />}
    />
  )
}
