// Only versioned assets and public HTML. Never cache API, Flight, or query data.
const PREFIX = "biotools-v"
const CACHE = PREFIX + new URL(self.location.href).searchParams.get("v")
const CORE = ["/", "/en", "/privacy.html", "/site.webmanifest", "/favicon-32.png", "/icon-192.png"]

function isPage(path) {
  return CORE.includes(path) || /^\/(en\/)?tools\/[a-z0-9-]+$/.test(path)
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(CORE)
    await self.skipWaiting()
  })())
})

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((name) => name.startsWith(PREFIX) && name !== CACHE)
      .map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

async function store(cache, request, response) {
  if (response.status !== 200 || response.type !== "basic" || response.redirected ||
    /no-store|private/i.test(response.headers.get("cache-control") || "")) return
  await cache.put(request, response)
}

// The very first navigation and client-side transitions can bypass the fetch handler.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "remember" || !Array.isArray(event.data.urls)) return
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await Promise.allSettled(event.data.urls.slice(0, 80).map(async (value) => {
      const url = new URL(value, self.location.origin)
      if (url.origin !== self.location.origin || url.search || url.hash ||
        !(isPage(url.pathname) || url.pathname.startsWith("/_next/static/"))) return
      const request = new Request(url, { redirect: "error" })
      if (await cache.match(request)) return
      const response = await fetch(request)
      await store(cache, request, response)
    }))
  })())
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== self.location.origin || url.search ||
    request.headers.has("RSC") || request.headers.has("Range")) return
  const asset = url.pathname.startsWith("/_next/static/")
  const page = request.mode === "navigate" && isPage(url.pathname)
  if (!asset && !page && !CORE.includes(url.pathname)) return

  const job = serve(request, asset, page)
  event.respondWith(job.then(({ response }) => response))
  event.waitUntil(job.then(({ write }) => write).catch(() => {}))
})

async function serve(request, asset, page) {
  const cache = await caches.open(CACHE).catch(() => null)
  const cached = () => cache?.match(request, { ignoreVary: true }).catch(() => undefined)
  if (asset) {
    const hit = await cached()
    if (hit) {
      // Turbopack shares one worker bootstrap and selects its entry via #params.
      // Cache keys omit fragments. A fresh Response uses the current worker URL.
      const response = request.destination === "worker"
        ? new Response(hit.body, { headers: hit.headers, status: hit.status })
        : hit
      return { response }
    }
  }
  try {
    const response = await fetch(request)
    return {
      response,
      write: cache && store(cache, request, response.clone()),
    }
  } catch {
    const hit = await cached()
    if (hit) return { response: hit }
    const response = page
      ? new Response("当前页面尚未缓存。请联网后重试。 / Page unavailable offline. Please reconnect.", {
          status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
      : Response.error()
    return { response }
  }
}
