"use client"

import { useEffect, useState } from "react"
import { Menu, PanelLeft, Search } from "lucide-react"
import Link from "next/link"
import { useI18n } from "@/lib/i18n"
import { LanguageSwitcher } from "./language-switcher"
import { ThemeToggle } from "./theme-toggle"
import { GitHubIcon } from "./icons/github-icon"
import { APP_VERSION } from "@/lib/config/version"
import { openPalette } from "./palette-trigger"

interface HeaderProps {
  collapsed: boolean
  open: boolean
  onToggle: () => void
}

export function Header({ collapsed, open, onToggle }: HeaderProps) {
  const { t, locale, path } = useI18n()
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const refresh = () => setOffline(!navigator.onLine)
    refresh()
    window.addEventListener("online", refresh)
    window.addEventListener("offline", refresh)
    return () => {
      window.removeEventListener("online", refresh)
      window.removeEventListener("offline", refresh)
    }
  }, [])

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b px-1 sm:px-4">
      <div className="flex items-center sm:gap-3">
        <button className="nav-control md:hidden" aria-controls="mobile-tools" aria-expanded={open}
          aria-label={t("nav.expandSidebar")} onClick={onToggle}><Menu size={20} /></button>
        <button className="nav-control hidden md:grid" aria-controls="desktop-tools" aria-expanded={!collapsed}
          aria-label={t(collapsed ? "nav.expandSidebar" : "nav.collapseSidebar")} onClick={onToggle}><PanelLeft size={18} /></button>
        <Link href={path("/")} prefetch={false} aria-label={t("nav.backToHome")} className="font-display text-2xl font-medium tracking-tight">
          BioTools
        </Link>
        <span className="hidden font-mono text-xs text-muted-foreground sm:block">v{APP_VERSION}</span>
        {offline && <span role="status" className="text-xs">{locale === "zh" ? "离线" : "Offline"}</span>}
      </div>
      <div className="flex items-center sm:gap-1">
        <button className="nav-control gap-2 sm:w-auto sm:px-3" onClick={openPalette} aria-label={t("common.search")}>
          <Search size={17} /><kbd className="hidden text-xs text-muted-foreground sm:inline">⌘ / Ctrl K</kbd>
        </button>
        <a href="https://github.com/pzweuj/biotools" target="_blank" rel="noopener noreferrer"
          className="nav-control hidden sm:grid" aria-label="GitHub"><GitHubIcon className="size-4" /></a>
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
    </header>
  )
}
