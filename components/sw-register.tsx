"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { APP_VERSION } from "@/lib/config/version"

export function SwRegister() {
  const pathname = usePathname()
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return
    void navigator.serviceWorker.register("/sw.js?v=" + APP_VERSION, {
      scope: "/", updateViaCache: "none",
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return
    let stopped = false
    const remember = async () => {
      try {
        const registration = await navigator.serviceWorker.ready
        if (stopped) return
        const assets = performance.getEntriesByType("resource")
          .map((entry) => new URL(entry.name))
          .filter((url) => url.origin === location.origin && url.pathname.startsWith("/_next/static/"))
          .map((url) => url.pathname)
        registration.active?.postMessage({ type: "remember", urls: [pathname, ...new Set(assets)] })
      } catch {
        // Optional cache. Storage restrictions must not block the workspace.
      }
    }
    const timer = window.setTimeout(remember, 350)
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [pathname])

  return null
}
