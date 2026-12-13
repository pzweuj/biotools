import type React from "react"

export interface ToolMeta {
  id: string
  nameKey: string
  descriptionKey: string
  category: string
  icon: React.ComponentType<{ className?: string }>
  executionMode: "local" | "proxy" | "external-link"
}

export interface Tool extends ToolMeta {
  component: React.ComponentType
}

export interface ToolCategory {
  id: string
  nameKey: string
  tools: Tool[]
}

export interface ToolMetaCategory {
  id: string
  nameKey: string
  tools: readonly ToolMeta[]
}
