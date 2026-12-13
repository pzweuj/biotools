import { NextResponse } from "next/server"

export class InvalidRequest extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message)
  }
}

export function proxyJson(body: unknown, status = 200, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers)
  responseHeaders.set("Cache-Control", "no-store")
  if (status === 429) responseHeaders.set("Retry-After", "1")
  return NextResponse.json(body, { status, headers: responseHeaders })
}

// Per-instance backstop. Only configure an identity header behind a trusted proxy
// which overwrites it. Without one, use a shared quota instead of accepting spoofed IDs.
const buckets = new Map<string, { tokens: number; updated: number }>()
export const MAX_RESPONSE_BYTES = 8 * 1024 * 1024

export function guardRequest(request: Request, now = Date.now()) {
  const origin = request.headers.get("origin")
  const site = request.headers.get("sec-fetch-site")
  if ((site && site !== "same-origin" && site !== "none") ||
      (origin && origin !== new URL(request.url).origin && site !== "same-origin")) {
    throw new InvalidRequest("Cross-origin request rejected", 403)
  }

  const header = process.env.BIOTOOLS_TRUSTED_CLIENT_HEADER
  const client = header && request.headers.get(header)?.trim().slice(0, 128)
  const capacity = client ? 60 : 300
  const key = client || "shared"
  const bucket = buckets.get(key) ?? { tokens: capacity, updated: now }
  bucket.tokens = Math.min(capacity, bucket.tokens + Math.max(0, now - bucket.updated) * capacity / 60_000)
  bucket.updated = now
  if (bucket.tokens < 1) throw new InvalidRequest("Too many requests", 429)
  bucket.tokens--
  if (buckets.size >= 4096 && !buckets.has(key)) {
    const oldest = buckets.keys().next().value
    if (oldest) buckets.delete(oldest)
  }
  buckets.set(key, bucket)
}

export async function readJsonObject(request: Request, limit: number): Promise<Record<string, unknown>> {
  guardRequest(request)
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new InvalidRequest("Expected application/json", 415)
  }
  if (Number(request.headers.get("content-length")) > limit) {
    throw new InvalidRequest("Request too large", 413)
  }
  const data = await readBoundedJson(request.body, limit)
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new InvalidRequest("Expected a JSON object")
  }
  return data as Record<string, unknown>
}

async function readBoundedJson(body: ReadableStream<Uint8Array> | null, limit: number): Promise<unknown> {
  const reader = body?.getReader()
  if (!reader) throw new InvalidRequest("Missing request body")

  const decoder = new TextDecoder("utf-8", { fatal: true })
  let size = 0
  let text = ""
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        void reader.cancel().catch(() => {})
        throw new InvalidRequest("Request too large", 413)
      }
      text += decoder.decode(value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } catch (error) {
    if (error instanceof InvalidRequest || (error instanceof DOMException && error.name === "TimeoutError")) throw error
    void reader.cancel().catch(() => {})
    throw new InvalidRequest("Invalid JSON body")
  } finally {
    reader.releaseLock()
  }
}

export function requiredText(value: unknown, key: string, maxLength?: number): string {
  if (typeof value !== "string" || !value.trim() || (maxLength !== undefined && value.length > maxLength)) {
    throw new InvalidRequest(`Invalid ${key} parameter`)
  }
  return value
}

export async function forwardJson(tool: string, url: URL | string, timeout: number, init?: RequestInit) {
  const start = performance.now()
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    })
    if (!response.ok) {
      void response.body?.cancel().catch(() => {})
      const status = response.status >= 400 ? response.status : 502
      return { status, error: `Upstream API error: ${response.status}` } as const
    }
    if (Number(response.headers.get("content-length")) > MAX_RESPONSE_BYTES) {
      void response.body?.cancel().catch(() => {})
      return { status: 502, error: "Upstream response too large" } as const
    }
    return { status: 200, data: await readBoundedJson(response.body, MAX_RESPONSE_BYTES) } as const
  } catch (error) {
    const timeout = error instanceof DOMException && error.name === "TimeoutError"
    const status = timeout ? 504 : 502
    console.error("Proxy request failed", { tool, status, durationMs: Math.round(performance.now() - start) })
    return { status, error: timeout ? "Upstream timeout" : "Proxy error" } as const
  }
}
