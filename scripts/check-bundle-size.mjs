import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { gzipSync } from "node:zlib"

const gzipSize = (path) => gzipSync(readFileSync(path), { level: 6 }).length
function check(name, bytes, budget) {
  console.log(name, (bytes / 1024).toFixed(1), "KiB /", budget, "KiB")
  assert(bytes > 0 && bytes <= budget * 1024, name + " budget exceeded")
}

const stats = JSON.parse(readFileSync(".next/diagnostics/route-bundle-stats.json", "utf8"))
for (const route of ["/", "/en", "/tools/[toolId]", "/en/tools/[toolId]"]) {
  const chunks = stats.find((item) => item.route === route)?.firstLoadChunkPaths
  assert(chunks?.length, "Missing first load diagnostics for " + route)
  check(route + " JS gzip", chunks.reduce((sum, file) => sum + gzipSize(file), 0), route.includes("tools") ? 190 : 180)
}
const html = readFileSync(".next/server/app/index.html", "utf8")
const styles = [...html.matchAll(/<link rel="stylesheet" href="\/_next\/([^"]+)"/g)]
check("Home CSS gzip", styles.reduce((sum, match) => sum + gzipSize(".next/" + match[1]), 0), 40)

const media = ".next/static/media/"
const fonts = readdirSync(media).filter((f) => f.endsWith(".woff2"))
assert(!fonts.some((f) => f.includes("noto-sans-sc")), "Unexpected global Chinese fonts")
const initial = fonts.filter((f) => html.includes(f) || f.startsWith("newsreader-latin-wght-normal"))
check("Home fonts", initial.reduce((sum, f) => sum + statSync(media + f).size, 0), 200)
