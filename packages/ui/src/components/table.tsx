import { cn } from "cn"
import type { ComponentProps } from "react"

function Table({
  className,
  containerClassName,
  ...props
}: ComponentProps<"table"> & { containerClassName?: string }) {
  return (
    <div
      data-slot="table-container"
      className={cn("w-full overflow-x-auto", containerClassName)}
    >
      <table data-slot="table" className={cn("w-full", className)} {...props} />
    </div>
  )
}

function TableHeader(props: ComponentProps<"thead">) {
  return <thead data-slot="table-header" {...props} />
}

function TableBody(props: ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" {...props} />
}

function TableRow(props: ComponentProps<"tr">) {
  return <tr data-slot="table-row" {...props} />
}

function TableHead(props: ComponentProps<"th">) {
  return <th data-slot="table-head" {...props} />
}

function TableCell(props: ComponentProps<"td">) {
  return <td data-slot="table-cell" {...props} />
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }
