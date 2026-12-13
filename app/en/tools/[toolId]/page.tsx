import { renderTool, toolMetadata, toolParams, type RouteProps } from "@/lib/tool-route"

export const dynamicParams = false
export const generateStaticParams = toolParams

export function generateMetadata(props: RouteProps) {
  return toolMetadata(props, "en")
}

export default function ToolPage(props: RouteProps) {
  return renderTool(props, "en")
}
