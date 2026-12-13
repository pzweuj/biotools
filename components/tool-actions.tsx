import type { ReactNode } from "react"

export function ToolActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>
}

export function CopyNotice({ message }: { message: string }) {
  return (
    <span role="status" aria-live="polite"
      className="fixed bottom-5 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground shadow-lg empty:hidden">
      {message}
    </span>
  )
}
