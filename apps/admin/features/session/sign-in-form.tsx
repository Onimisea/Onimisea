"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { useState, type FormEvent } from "react"

export function SignInForm({ signIn, onSignedIn }: { signIn: (email: string, password: string) => Promise<void>; onSignedIn: () => void }) {
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError("")
    try {
      await signIn(String(form.get("email")), String(form.get("password")))
      onSignedIn()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not sign in")
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid w-full gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" isDisabled={pending}>Sign in</Button>
    </form>
  )
}
