"use client"

import { createContext, useContext, useState, useEffect, useRef, useCallback, type ReactNode } from "react"

export type Locale = "zh" | "en"
type Messages = Record<string, unknown>

interface I18nContextType {
  locale: Locale
  t: (key: string, fallback?: string) => string
  switchLocale: (locale: Locale) => void
  path: (route: string) => string
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

interface I18nProviderProps {
  children: ReactNode
  language: Locale
  messages: Messages
}

export function I18nProvider({ children, language, messages }: I18nProviderProps) {
  const [alternate, setAlternate] = useState<Messages | null>(null)
  const locale = alternate ? (language === "zh" ? "en" : "zh") : language
  const dict = alternate ?? messages
  const generation = useRef(0)
  const [failed, setFailed] = useState(false)

  const t = useCallback((key: string, fallback?: string): string => {
    let value: unknown = dict
    for (const part of key.split(".")) {
      if (value && typeof value === "object" && Object.hasOwn(value, part)) {
        value = (value as Messages)[part]
      } else return fallback || key
    }
    return typeof value === "string" ? value : fallback || key
  }, [dict])

  // Switching in place preserves form and output state, including non-persistent tools.
  const switchLocale = useCallback(async (next: Locale) => {
    const revision = ++generation.current
    setFailed(false)
    try {
      const loaded = next === language ? null : next === "en"
        ? (await import("./locales/en")).en
        : (await import("./locales/zh")).zh
      if (revision !== generation.current) return
      setAlternate(loaded)
      document.documentElement.lang = next === "zh" ? "zh-CN" : "en"
      try { localStorage.setItem("biotools-locale", next) } catch {}
    } catch {
      if (revision === generation.current) setFailed(true)
    }
  }, [language])

  useEffect(() => {
    document.documentElement.lang = language === "en" ? "en" : "zh-CN"
    try {
      if (language === "zh" && localStorage.getItem("biotools-locale") === "en") void switchLocale("en")
    } catch {}
    const cancel = () => { generation.current++ }
    return cancel
  }, [language, switchLocale])

  const path = (route: string) => locale === "en" ? "/en" + (route === "/" ? "" : route) : route

  return (
    <I18nContext.Provider value={{ locale, t, switchLocale, path }}>
      {failed && <p role="alert">{locale === "en" ? "Could not load language. Try again." : "语言加载失败，请重试。"}</p>}
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error("useI18n must be used within an I18nProvider")
  return context
}
