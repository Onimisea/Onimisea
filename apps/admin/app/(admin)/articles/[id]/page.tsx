import { EditorScreen } from "../../../../features/editor/editor-screen.tsx"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <EditorScreen key={id} id={id} />
}
