import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Onimisea | Managed Services, Products & Engineering",
}

export default function Page() {
  return (
    <div className="flex flex-1 items-center justify-center py-12 md:py-16">
      <div className="flex max-w-2xl min-w-0 flex-col gap-4 text-center">
        <h1 className="text-3xl font-bold text-balance sm:text-4xl lg:text-5xl">
          Re-inventing, coming soon...
        </h1>
        <p className="text-base/7 text-pretty text-muted-foreground sm:text-lg/8">
          The new website will bring together the products I’m building,
          including WeFit, FashienOS and Onimisera, alongside managed AI
          websites for businesses and the software and AI projects I’ve shipped.
          You’ll also be able to follow product updates on the blog and ask Sera
          about the work.
        </p>
      </div>
    </div>
  )
}
