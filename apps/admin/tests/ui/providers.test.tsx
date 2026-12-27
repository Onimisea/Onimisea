import { render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { AdminGate } from "../../features/session/admin-gate.tsx"
import { useClient } from "../../features/session/client-context.ts"
import { ClientProvider } from "../../features/session/client-provider.tsx"

const replace = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }))

describe("browser setup", () => {
  it("creates one client from the server's settings, and gates with it", async () => {
    const seen: unknown[] = []
    const Probe = () => {
      seen.push(useClient())
      return <p>ready</p>
    }
    const view = render(<ClientProvider url="http://127.0.0.1:1" anonKey="k"><Probe /><AdminGate>secret</AdminGate></ClientProvider>)
    view.rerender(<ClientProvider url="http://127.0.0.1:1" anonKey="k"><Probe /><AdminGate>secret</AdminGate></ClientProvider>)
    expect(screen.getByText("ready")).toBeTruthy()
    expect(new Set(seen).size).toBe(1)
    // Nobody is signed in, so nothing private is drawn.
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"))
    expect(screen.queryByText("secret")).toBeNull()
  })
})
