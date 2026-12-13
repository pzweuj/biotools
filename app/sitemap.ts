import type { MetadataRoute } from "next"
import { TOOL_IDS } from "@/lib/config/tools.meta"

const BASE_URL = "https://use.biotools.space"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...TOOL_IDS.map((id) => "/tools/" + id)].flatMap((path) => {
    const languages = { "zh-CN": BASE_URL + path, en: BASE_URL + "/en" + path }
    return Object.values(languages).map((url) => ({ url, alternates: { languages } }))
  })
}
