import { forwardJson, InvalidRequest, proxyJson, readJsonObject, requiredText } from "@/lib/proxy-request"

const BASE = "https://mutalyzer.nl/api/"

export function GET() {
  return proxyJson({ error: "Method not allowed" }, 405, { Allow: "POST" })
}

export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request, 256 * 1024)
    let url: URL
    switch (body.operation) {
      case "normalize":
      case "mutate": {
        const description = requiredText(body.description, "description")
        if (description === "." || description === "..") throw new InvalidRequest("Invalid description")
        url = new URL(`${body.operation}/${encodeURIComponent(description)}`, BASE)
        break
      }
      case "map":
        url = new URL("map/", BASE)
        url.searchParams.set("description", requiredText(body.description, "description"))
        url.searchParams.set("reference_id", requiredText(body.referenceId, "referenceId"))
        break
      case "description_extract":
        url = new URL("description_extract/", BASE)
        url.searchParams.set("reference", requiredText(body.reference, "reference"))
        url.searchParams.set("observed", requiredText(body.observed, "observed"))
        break
      default:
        throw new InvalidRequest("Invalid operation")
    }

    const result = await forwardJson("mutalyzer", url, 30_000, { headers: { Accept: "application/json" } })
    return "error" in result ? proxyJson({ error: result.error }, result.status) : proxyJson(result.data)
  } catch (error) {
    if (error instanceof InvalidRequest) return proxyJson({ error: error.message }, error.status)
    throw error
  }
}
