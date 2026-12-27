import { LinkButton } from "@workspace/ui/components/button"

export default function NotFound() {
  return (
    <main className="site-content grid flex-1 place-content-center justify-items-center gap-4 py-10 text-center">
      <h1 className="text-2xl font-extrabold">Page not found</h1>
      <LinkButton href="/">Go to the dashboard</LinkButton>
    </main>
  )
}
