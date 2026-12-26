"use client"

import { cn } from "cn"
import type { ComponentProps } from "react"
import {
  Dialog as PopoverDialog,
  DialogTrigger,
  Popover as PopoverPrimitive,
  type DialogTriggerProps,
} from "react-aria-components"

function PopoverTrigger(props: DialogTriggerProps) {
  return <DialogTrigger data-slot="popover-trigger" {...props} />
}

function Popover({
  className,
  placement = "bottom",
  offset = 4,
  ...props
}: Omit<ComponentProps<typeof PopoverPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <PopoverPrimitive
      data-slot="popover-content"
      placement={placement}
      offset={offset}
      className={cn(
        "z-50 w-72 rounded-2xl bg-popover p-4 text-sm text-popover-foreground shadow-lg",
        className
      )}
      {...props}
    />
  )
}

export { Popover, PopoverDialog, PopoverTrigger }
