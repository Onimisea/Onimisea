import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { ClientContext } from "../../features/session/client-context.ts"
import { SignInScreen } from "../../features/session/sign-in-screen.tsx"

const replace = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }))

function show({ session = null as object | null, error = null as Error | null } = {}) {
  const auth = {
    getSession: vi.fn(async () => ({ data: { session } })),
    signInWithPassword: vi.fn(async () => ({ error })),
  }
  render(<ClientContext.Provider value={{ auth } as never}><SignInScreen /></ClientContext.Provider>)
  return auth
}
async function submit() {
  await userEvent.type(screen.getByLabelText("Email"), "a@b.test")
  await userEvent.type(screen.getByLabelText("Password"), "secret")
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }))
}

describe("sign-in screen", () => {
  beforeEach(() => replace.mockClear())

  it("signs in and opens the dashboard", async () => {
    const auth = show()
    await submit()
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "a@b.test", password: "secret" })
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"))
  })

  it("stays and explains a refusal", async () => {
    show({ error: new Error("Invalid login credentials") })
    await submit()
    expect((await screen.findByRole("alert")).textContent).toContain("Invalid login")
    expect(replace).not.toHaveBeenCalled()
  })

  it("skips the form for someone already signed in", async () => {
    show({ session: {} })
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"))
  })
})
