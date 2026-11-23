import { forwardJson, InvalidRequest, proxyJson, readJsonObject, requiredText } from "@/lib/proxy-request"

const UPSTREAM = {
  spliceai: {
    "37": "https://spliceai-37-xwkwwwxdwq-uc.a.run.app/spliceai/",
    "38": "https://spliceai-38-xwkwwwxdwq-uc.a.run.app/spliceai/",
  },
  pangolin: {
    "37": "https://pangolin-37-xwkwwwxdwq-uc.a.run.app/pangolin/",
    "38": "https://pangolin-38-xwkwwwxdwq-uc.a.run.app/pangolin/",
  },
}

export function GET() {
  return proxyJson({ error: "Method not allowed" }, 405, { Allow: "POST" })
}

export async function POST(request: Request) {
  try {
    const { model, hg, variant, distance = "50", mask = "0" } = await readJsonObject(request, 8 * 1024)
    if (model !== "spliceai" && model !== "pangolin") throw new InvalidRequest("Invalid model")
    if (hg !== "37" && hg !== "38") throw new InvalidRequest("Invalid hg")
    if (typeof distance !== "string" || !/^\d{1,4}$/.test(distance) || Number(distance) < 1 || Number(distance) > 1000) {
      throw new InvalidRequest("Invalid distance parameter (must be integer 1-1000)")
    }
    if (mask !== "0" && mask !== "1") throw new InvalidRequest("Invalid mask")
    const url = new URL(UPSTREAM[model][hg])
    url.search = new URLSearchParams({ hg, variant: requiredText(variant, "variant", 256), distance: String(Number(distance)), mask }).toString()

    const result = await forwardJson("spliceai", url, 30_000, { headers: { Accept: "application/json" } })
    return "error" in result ? proxyJson({ error: result.error }, result.status) : proxyJson(result.data)
  } catch (error) {
    if (error instanceof InvalidRequest) return proxyJson({ error: error.message }, error.status)
    throw error
  }
}
