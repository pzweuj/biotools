import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const site = "https://use.biotools.space"
const root = ".next/server/app/"
const read = (file) => readFileSync(root + file, "utf8")
const ids = readdirSync(root + "tools").filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5))
assert.equal(ids.length, 37, "Review the expected tool count when changing the registry")
const sitemap = new Set([...read("sitemap.xml.body").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]))

for (const [lang, prefix] of [["zh-CN", ""], ["en", "/en"]]) {
  const home = read(prefix ? "en.html" : "index.html")
  const links = new Set([...home.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]))
  const titles = new Set()
  for (const id of ["", ...ids]) {
    const route = id ? "/tools/" + id : ""
    const url = site + prefix + route
    if (id) assert(links.has(prefix + route), "Missing home link " + url)
    const html = id ? read((prefix + route).slice(1) + ".html") : home
    const title = html.match(/<title>(.*?)<\/title>/)?.[1]
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
    assert(main && /<h1\b[^>]*>[^<]+<\/h1>/.test(main), "Missing primary heading " + url)
    assert.equal(html.match(/<h1\b/g)?.length, 1, url)
    assert(/<p\b[^>]*>[^<]{5,}<\/p>/.test(main), "Missing introduction " + url)
    assert(title && !titles.has(title), "Duplicate title " + url)
    titles.add(title)
    assert.equal(title.match(/BioTools/g)?.length, 1, title)
    assert(html.includes('<html lang="' + lang + '"'), url)
    assert(/<meta name="description" content="[^"]+"/.test(html), url)
    assert(html.includes('rel="canonical" href="' + url + '"'), url)
    assert(html.includes('property="og:image" content="' + site + '/og-default.png"'), url)
    assert(html.includes('name="twitter:image" content="' + site + '/og-default.png"'), url)
    assert(html.includes('hrefLang="en" href="' + site + "/en" + route + '"'), url)
    assert(html.includes('hrefLang="zh-CN" href="' + site + route + '"'), url)
    assert(sitemap.has(url), "Missing sitemap entry " + url)
  }
  console.log(lang, titles.size, "static pages verified")
}
assert.equal(sitemap.size, (ids.length + 1) * 2)
const image = readFileSync("public/og-default.png")
assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630])
