"use client"

import { Button } from "@workspace/ui/components/button"
import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

export function HeaderThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const isMounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  const isDark = resolvedTheme === "dark"

  return (
    <Button
      aria-label="Dark mode"
      aria-pressed={isMounted ? isDark : undefined}
      variant="outline-brand"
      size="icon-lg"
      className="size-11 max-mobile:size-[2.0625rem] max-mobile:[&_svg:not([class*='size-'])]:size-3"
      onPress={() => setTheme(isDark ? "light" : "dark")}
    >
      <MoonIcon aria-hidden="true" className="dark:hidden" />
      <SunIcon aria-hidden="true" className="hidden dark:block" />
    </Button>
  )
}
