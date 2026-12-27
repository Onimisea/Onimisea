import { PreviewScreen } from "../../../features/preview/preview-screen.tsx"
import { AdminGate } from "../../../features/session/admin-gate.tsx"

// The preview itself, without the admin around it, shown inside a frame.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <AdminGate>
      <PreviewScreen id={id} framed />
    </AdminGate>
  )
}
