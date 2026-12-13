"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { X } from "lucide-react"
import { Header } from "@/components/header"
import { ToolSidebar } from "@/components/tool-sidebar"
import { useI18n } from "@/lib/i18n"
import { recordRecentTool } from "@/lib/recent-tools"

interface WorkspaceShellProps {
  children: ReactNode
  selectedToolId?: string
}

export function WorkspaceShell({ children, selectedToolId = "" }: WorkspaceShellProps) {
  const { locale, t } = useI18n()
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (selectedToolId) recordRecentTool(selectedToolId)
  }, [selectedToolId])

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)")
    const close = () => dialog.current?.close()
    wide.addEventListener("change", close)
    return () => wide.removeEventListener("change", close)
  }, [])

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal()
  }, [open])

  return (
    <div className="workspace-shell flex h-dvh flex-col bg-background">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-2 focus:z-50 focus:bg-background focus:p-2">
        {locale === "zh" ? "跳转至正文" : "Skip to content"}
      </a>
      <Header collapsed={collapsed} open={open} onToggle={() => {
        if (window.matchMedia("(min-width: 768px)").matches) setCollapsed(!collapsed)
        else if (open) dialog.current?.showModal()
        else setOpen(true)
      }} />
      <div className="workspace-layout grid min-h-0 flex-1" data-collapsed={collapsed}>
        <aside id="desktop-tools" inert={collapsed} className="hidden min-h-0 overflow-hidden md:block">
          <ToolSidebar selectedToolId={selectedToolId} />
        </aside>
        <main id="main-content" tabIndex={-1} className="min-h-0 min-w-0 overflow-y-auto">
          {children}
        </main>
      </div>
      <dialog id="mobile-tools" ref={dialog} aria-label={t("nav.subtitle")}
        className="m-0 h-dvh max-h-none w-80 max-w-[94vw] bg-sidebar text-sidebar-foreground backdrop:bg-black/40"
        onCancel={() => setOpen(false)}
        onClose={(event) => { if (!event.currentTarget.open) setOpen(false) }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}>
        {open && (
          <ToolSidebar selectedToolId={selectedToolId} onNavigate={() => dialog.current?.close()}>
            <button type="button" aria-label={t("nav.collapseSidebar")} onClick={() => dialog.current?.close()}
              className="grid size-11 place-items-center rounded-md hover:bg-muted">
              <X size={20} />
            </button>
          </ToolSidebar>
        )}
      </dialog>
    </div>
  )
}
