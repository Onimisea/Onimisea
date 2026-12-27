"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { useId, type ComponentProps, type ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function Field({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className={`grid min-w-0 content-start gap-2 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function ErrorNotice({ error }: { error?: (Error & { details?: string[] }) | null }) {
  if (!error) return null
  return (
    <div role="alert" className="rounded-2xl border border-destructive p-4 text-sm">
      <p className="font-semibold text-destructive">{error.message}</p>
      {error.details && (
        <ul className="mt-2 list-disc pl-5">
          {error.details.map((detail) => <li key={detail}>{detail}</li>)}
        </ul>
      )}
    </div>
  )
}

/** Loading and failure states shared by every screen. */
export function LoadState({ loading, error, retry }: { loading: boolean; error?: Error; retry: () => void }) {
  if (error) {
    return (
      <div className="grid justify-items-start gap-3">
        <ErrorNotice error={error} />
        <Button variant="outline" onPress={retry}>Try again</Button>
      </div>
    )
  }
  return loading ? <Spinner className="size-6" /> : null
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</p>
}

/** Asks before something that cannot be undone or that the public will see. */
export function Confirm({
  title,
  body,
  action,
  onConfirm,
  ...dialog
}: { title: string; body: ReactNode; action: string; onConfirm: () => void } & Pick<ComponentProps<typeof AlertDialog>, "isOpen" | "onOpenChange">) {
  return (
    <AlertDialog {...dialog}>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{body}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction onPress={onConfirm}>{action}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialog>
  )
}

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
