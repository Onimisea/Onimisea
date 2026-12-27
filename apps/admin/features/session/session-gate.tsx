"use client"

// Shows the admin only to a signed-in staff account. This decides what is
// drawn; the database and server decide what is allowed.

import type { BlogClient } from "@workspace/blog/client"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"

import { createApi } from "../../lib/client/api.ts"
import { AdminContext } from "./context.ts"

type State = { status: "checking" | "refused" } | { status: "in"; email: string } | { status: "error"; message: string }

export function SessionGate({ client, children }: { client: BlogClient; children: ReactNode }) {
  const router = useRouter()
  const [state, setState] = useState<State>({ status: "checking" })

  useEffect(() => {
    let active = true
    const leave = () => {
      setState({ status: "checking" })
      router.replace("/sign-in")
    }
    void (async () => {
      const { data } = await client.auth.getSession()
      if (!active) return
      if (!data.session) return leave()
      const staff = await client.rpc("is_staff")
      if (!active) return
      if (staff.error) setState({ status: "error", message: staff.error.message })
      else if (!staff.data) setState({ status: "refused" })
      else setState({ status: "in", email: data.session.user.email ?? "" })
    })()
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") leave()
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [client, router])

  const signOut = async () => {
    await client.auth.signOut()
  }

  if (state.status === "in") {
    const getToken = async () => (await client.auth.getSession()).data.session?.access_token ?? ""
    return (
      <AdminContext.Provider value={{ db: client, api: createApi(getToken), email: state.email, signOut }}>
        {children}
      </AdminContext.Provider>
    )
  }
  return (
    <main className="site-content grid min-h-svh place-content-center justify-items-center gap-4 text-center">
      {state.status === "checking" && <Spinner className="size-6" />}
      {state.status === "refused" && <p>This account cannot manage the blog.</p>}
      {state.status === "error" && <p role="alert">Could not check your access. {state.message}</p>}
      {state.status !== "checking" && <Button onPress={signOut}>Sign out</Button>}
    </main>
  )
}
