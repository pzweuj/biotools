import { afterEach, describe, expect, it, vi } from "vitest"
import { guardRequest, MAX_RESPONSE_BYTES } from "@/lib/proxy-request"
import * as mutalyzer from "./mutalyzer/route"
import * as spliceai from "./spliceai/route"
import * as transvar from "./transvar/route"

const routes = [
  { name: "mutalyzer", route: mutalyzer, limit: 256 * 1024, payload: { operation: "normalize", description: "sample" } },
  { name: "spliceai", route: spliceai, limit: 8 * 1024, payload: { model: "pangolin", hg: "38", variant: "sample" } },
  { name: "transvar", route: transvar, limit: 256 * 1024, payload: { variants: ["sample"] } },
]

function request(body: BodyInit, type = "application/json") {
  return new Request("https://biotools.example/api/test", {
    method: "POST",
    headers: { "Content-Type": type },
    body,
    ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe.each(routes)("$name proxy", ({ route, payload, limit }) => {
  it("accepts JSON POST and prevents shared caching", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true }))
    vi.stubGlobal("fetch", fetchMock)
    const response = await route.POST(request(JSON.stringify(payload)))
    expect(response.status).toBe(200)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({
      cache: "no-store",
      redirect: "error",
    }))
    expect(route.GET().status).toBe(405)
    expect(route.GET().headers.get("Allow")).toBe("POST")
  })

  it("rejects invalid bodies and caps a streamed body without Content-Length", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(limit))
        controller.enqueue(new Uint8Array(1))
        controller.close()
      },
    })
    const invalid = [
      [request("["), 400],
      [request("[]"), 400],
      [request("{}", "text/plain"), 415],
      [request(stream), 413],
    ] as const
    for (const [input, status] of invalid) {
      const response = await route.POST(input)
      expect(response.status).toBe(status)
      expect(response.headers.get("Cache-Control")).toBe("no-store")
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("returns a no-store timeout response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("internal detail", "TimeoutError")))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const response = await route.POST(request(JSON.stringify(payload)))
    expect(response.status).toBe(504)
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(await response.json()).toMatchObject({ error: "Upstream timeout" })
    expect(log.mock.calls.flat()).not.toContain("internal detail")
  })
})

it("rejects ambiguous TransVar requests and non-string variants", async () => {
  const fetchMock = vi.fn()
  vi.stubGlobal("fetch", fetchMock)
  for (const body of [{ variant: {} }, { variant: "sample", variants: ["sample"] }, { variants: [" "] }]) {
    expect((await transvar.POST(request(JSON.stringify(body)))).status).toBe(400)
  }
  expect(fetchMock).not.toHaveBeenCalled()
})

it("builds Mutalyzer extraction requests from structured fields", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ ok: true }))
  vi.stubGlobal("fetch", fetchMock)
  const response = await mutalyzer.POST(request(JSON.stringify({
    operation: "description_extract", reference: "ACGT", observed: "AGGT",
  })))
  expect(response.ok).toBe(true)
  const [url] = fetchMock.mock.calls[0] as [URL]
  expect(url.origin).toBe("https://mutalyzer.nl")
  expect(url.pathname).toBe("/api/description_extract/")
  expect(Object.fromEntries(url.searchParams)).toEqual({ reference: "ACGT", observed: "AGGT" })
})

it("blocks cross-site use before contacting an upstream", async () => {
  const upstream = vi.fn()
  vi.stubGlobal("fetch", upstream)
  const req = request(JSON.stringify(routes[0].payload))
  req.headers.set("sec-fetch-site", "cross-site")
  const response = await mutalyzer.POST(req)
  expect(response.status).toBe(403)
  expect(upstream).not.toHaveBeenCalled()
})

it("limits bursts and refills a trusted client's quota", () => {
  vi.stubEnv("BIOTOOLS_TRUSTED_CLIENT_HEADER", "x-test-client")
  const req = request("{}")
  req.headers.set("x-test-client", "synthetic-client")
  for (let i = 0; i < 60; i++) guardRequest(req, 0)
  expect(() => guardRequest(req, 1)).toThrow("Too many requests")
  expect(() => guardRequest(req, 1001)).not.toThrow()
})

it("rejects oversized upstream responses with and without Content-Length", async () => {
  const upstream = vi.fn()
  vi.stubGlobal("fetch", upstream)
  vi.spyOn(console, "error").mockImplementation(() => {})
  for (const response of [
    new Response("{}", { headers: { "Content-Length": String(MAX_RESPONSE_BYTES + 1) } }),
    new Response(new Uint8Array(MAX_RESPONSE_BYTES + 1)),
  ]) {
    upstream.mockResolvedValueOnce(response)
    const result = await mutalyzer.POST(request(JSON.stringify(routes[0].payload)))
    expect(result.status).toBe(502)
    expect(result.headers.get("Cache-Control")).toBe("no-store")
  }
})
