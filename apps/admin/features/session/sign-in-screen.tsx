"use client"

import { Card } from "@workspace/ui/components/card"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { useClient } from "./client-context.ts"
import { SignInForm } from "./sign-in-form.tsx"

export function SignInScreen() {
  const client = useClient()
  const router = useRouter()

  useEffect(() => {
    void client.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/")
    })
  }, [client, router])

  return (
    <main className="site-content grid flex-1 place-content-center justify-items-center py-10">
      <Card className="grid w-[min(24rem,90vw)] justify-items-center gap-6 p-6">
        <Image src="/icons/android-chrome-192x192.png" alt="" width={56} height={56} unoptimized />
        <h1 className="text-2xl font-extrabold">Onimisea Admin</h1>
        <SignInForm
          signIn={async (email, password) => {
            const { error } = await client.auth.signInWithPassword({ email, password })
            if (error) throw error
          }}
          onSignedIn={() => router.replace("/")}
        />
      </Card>
    </main>
  )
}
