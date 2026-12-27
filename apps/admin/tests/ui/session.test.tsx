import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SessionGate } from "../../features/session/session-gate.tsx"
import { SignInForm } from "../../features/session/sign-in-form.tsx"
import { useAdmin } from "../../features/session/context.ts"

const replace = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }), usePathname: () => "/" }))

function auth({ session = { access_token: "t", user: { email: "a@b.test" } } as object | null, staff = true } = {}) {
  let listener: (event: string, next: object | null) => void = () => {}
  return {
    client: {
      auth: {
        getSession: vi.fn(async () => ({ data: { session } })),
        onAuthStateChange: vi.fn((callback) => {
          listener = callback
          return { data: { subscription: { unsubscribe: vi.fn() } } }
        }),
        signOut: vi.fn(async () => listener("SIGNED_OUT", null)),
      },
      rpc: vi.fn(async () => ({ data: staff, error: null })),
    } as never,
    expire: () => listener("SIGNED_OUT", null),
  }
}
const Inside = () => <p>Hello {useAdmin().email}</p>
const gate = (fake: ReturnType<typeof auth>) => render(<SessionGate client={fake.client}><Inside /></SessionGate>)

describe("access", () => {
  beforeEach(() => replace.mockClear())

  it("shows the admin to the owner, and returns to sign-in when the session ends", async () => {
    const fake = auth()
    gate(fake)
    expect(await screen.findByText("Hello a@b.test")).toBeTruthy()
    fake.expire()
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"))
    await waitFor(() => expect(screen.queryByText("Hello a@b.test")).toBeNull())
  })

  it("sends a visitor to sign-in without showing anything", async () => {
    gate(auth({ session: null }))
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"))
    expect(screen.queryByText(/Hello/)).toBeNull()
  })

  it("refuses an account that is not staff", async () => {
    const fake = auth({ staff: false })
    gate(fake)
    expect(await screen.findByText(/cannot manage the blog/)).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }))
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/sign-in"))
  })
})

describe("sign-in form", () => {
  it("submits, and explains a refusal", async () => {
    const signIn = vi.fn().mockRejectedValueOnce(new Error("Invalid login credentials")).mockResolvedValue(undefined)
    const done = vi.fn()
    render(<SignInForm signIn={signIn} onSignedIn={done} />)
    await userEvent.type(screen.getByLabelText("Email"), "a@b.test")
    await userEvent.type(screen.getByLabelText("Password"), "secret")
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Invalid login")
    expect(done).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }))
    await waitFor(() => expect(done).toHaveBeenCalled())
    expect(signIn).toHaveBeenLastCalledWith("a@b.test", "secret")
  })
})
