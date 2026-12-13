"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

const Palette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false })
const eventName = "biotools:open-search"

export function openPalette() {
  window.dispatchEvent(new Event(eventName))
}

export function PaletteTrigger() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const show = () => setOpen(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        if (!document.querySelector("dialog[open]")) show()
      }
    }
    window.addEventListener(eventName, show)
    document.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener(eventName, show)
      document.removeEventListener("keydown", onKey)
    }
  }, [])
  return open ? <Palette onClose={() => setOpen(false)} /> : null
}
