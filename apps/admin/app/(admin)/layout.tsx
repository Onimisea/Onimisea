import { AdminGate } from "../../features/session/admin-gate.tsx"
import { AdminShell } from "../../features/shell/admin-shell.tsx"

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminGate>
      <AdminShell>{children}</AdminShell>
    </AdminGate>
  )
}
