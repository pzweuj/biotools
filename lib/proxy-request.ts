import { NextResponse } from "next/server"

export class InvalidRequest extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message)
  }
}

export function proxyJson(body: unknown, status = 200, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers)
  responseHeaders.set("Cache-Control", "no-store")
  return NextResponse.json(body, { status, headers: responseHeaders })
}

export async function readJsonObject(request: Request, limit: number): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new InvalidRequest("Expected application/json", 415)
  }
  if (Number(request.headers.get("content-length")) > limit) {
    throw new InvalidRequest("Request too large", 413)
  }
  const reader = request.body?.getReader()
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
    const data: unknown = JSON.parse(text + decoder.decode())
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new InvalidRequest("Expected a JSON object")
    }
    return data as Record<string, unknown>
  } catch (error) {
    if (error instanceof InvalidRequest) throw error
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
      const status = response.status >= 400 ? response.status : 502
      return { status, error: `Upstream API error: ${response.status}` } as const
    }
    return { status: 200, data: await response.json() as unknown } as const
  } catch (error) {
    const timeout = error instanceof DOMException && error.name === "TimeoutError"
    const status = timeout ? 504 : 502
    console.error("Proxy request failed", { tool, status, durationMs: Math.round(performance.now() - start) })
    return { status, error: timeout ? "Upstream timeout" : "Proxy error" } as const
  }
}
