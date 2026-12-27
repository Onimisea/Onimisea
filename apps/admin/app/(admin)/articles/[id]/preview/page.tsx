import { PreviewScreen } from "../../../../../features/preview/preview-screen.tsx"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PreviewScreen id={id} />
}
