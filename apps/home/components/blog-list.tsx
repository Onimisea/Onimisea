import { Card } from "@workspace/ui/components/card"
import Image from "next/image"

import { SiteLinkButton } from "./site-link-button"

export interface PostCard {
  id: string
  title: string
  summary: string
  /** Absent for a summary that has no full article yet. */
  href?: string
  published?: { at: string; date: string; readingMinutes: number }
  image: { src: string; alt: string; unoptimized?: boolean } | null
}

export function PostCards({ posts }: { posts: PostCard[] }) {
  return (
    <ul id="posts" aria-label="Articles" tabIndex={-1} className="scroll-mt-8 grid gap-6 text-left outline-none md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {posts.map((post) => (
        <li key={post.id} className="grid">
          <Card
            as="article"
            aria-labelledby={post.id}
            data-scroll-content=""
            className="flex flex-col overflow-hidden border-midnight-navy/10 bg-white shadow-lg shadow-midnight-navy/10"
          >
            {post.image && (
              <Image
                src={post.image.src}
                alt={post.image.alt}
                width={640}
                height={400}
                unoptimized={post.image.unoptimized}
                sizes="(min-width: 64rem) 30vw, (min-width: 48rem) 45vw, 90vw"
                className="aspect-16/10 w-full object-cover object-[50%_30%]"
              />
            )}
            <div className="flex flex-1 flex-col items-start gap-3 p-5 md:p-6">
              <h2 id={post.id} tabIndex={-1} className="scroll-mt-8 rounded-sm site-item-heading focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                {post.title}
              </h2>
              {post.published && (
                <p className="site-supporting-copy text-muted-foreground">
                  <time dateTime={post.published.at}>{post.published.date}</time> · {post.published.readingMinutes} min read
                </p>
              )}
              <p className="site-body-copy text-muted-foreground">{post.summary}</p>
              {post.href && (
                <SiteLinkButton
                  href={post.href}
                  variant="brand"
                  size="lg"
                  aria-label={`Read more: ${post.title}`}
                  // Pinned to the bottom, so buttons line up across a row.
                  className="mt-auto min-h-11 px-6"
                >
                  Read more
                </SiteLinkButton>
              )}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  )
}
