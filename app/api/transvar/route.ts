import { forwardJson, InvalidRequest, proxyJson, readJsonObject, requiredText } from "@/lib/proxy-request"

const BASE = "https://pzweuj-transvarweb.hf.space/api/"
const MODES = ["panno", "ganno", "canno", "region"]
const VERSIONS = ["hg19", "hg38", "grch37", "grch38"]
const DATABASES = ["refseq", "ensembl", "ucsc", "ccds"]

export function GET() {
  return proxyJson({ success: false, error: "Method not allowed" }, 405, { Allow: "POST" })
}

export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request, 256 * 1024)
    if (("variant" in body) === ("variants" in body)) {
      throw new InvalidRequest("Provide exactly one of variant or variants")
    }

    const { mode = "panno", refversion = "hg38", databases = ["refseq"] } = body
    if (typeof mode !== "string" || !MODES.includes(mode)) throw new InvalidRequest("Invalid mode")
    if (typeof refversion !== "string" || !VERSIONS.includes(refversion.toLowerCase())) {
      throw new InvalidRequest("Invalid refversion")
    }
    if (!Array.isArray(databases) || databases.length > DATABASES.length ||
        databases.some((db) => typeof db !== "string" || !DATABASES.includes(db)) ||
        new Set(databases).size !== databases.length) {
      throw new InvalidRequest("Invalid databases")
    }

    let input: { variant: string } | { variants: string[] }
    if ("variants" in body) {
      if (!Array.isArray(body.variants) || body.variants.length < 1 || body.variants.length > 200) {
        throw new InvalidRequest("Expected 1 to 200 variants")
      }
      input = { variants: body.variants.map((variant) => requiredText(variant, "variant", 512)) }
    } else {
      input = { variant: requiredText(body.variant, "variant", 512) }
    }

    const url = new URL("variants" in input ? "batch_annotate" : "annotate", BASE)
    const result = await forwardJson("transvar", url, 60_000, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, mode, refversion, databases }),
    })
    return "error" in result ? proxyJson({ success: false, error: result.error }, result.status) : proxyJson(result.data)
  } catch (error) {
    if (error instanceof InvalidRequest) return proxyJson({ success: false, error: error.message }, error.status)
    throw error
  }
}
