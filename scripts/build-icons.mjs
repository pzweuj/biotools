// Package the checked-in logo for browsers, PWA installation and social cards.
import { createRequire } from "node:module"
import { writeFile } from "node:fs/promises"

const require = createRequire(import.meta.url)
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }))
const logo = "public/logo.png"
const files = [[32, "favicon-32"], [48, "favicon"], [180, "apple-touch-icon"], [192, "icon-192"], [512, "icon-512"]]
for (const [size, name] of files) {
  await sharp(logo).resize(size).png({ palette: true }).toFile("public/" + name + ".png")
}
await sharp(logo).resize(512).webp({ quality: 90 }).toFile("public/logo.webp")

const sizes = [16, 32, 48]
const header = Buffer.alloc(6 + sizes.length * 16)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
const icons = [header]
let offset = header.length
for (const [index, size] of sizes.entries()) {
  const icon = await sharp(logo).resize(size).ensureAlpha().png().toBuffer()
  const pos = 6 + 16 * index
  header[pos] = header[pos + 1] = size
  header.writeUInt16LE(1, pos + 4)
  header.writeUInt16LE(32, pos + 6)
  header.writeUInt32LE(icon.length, pos + 8)
  header.writeUInt32LE(offset, pos + 12)
  icons.push(icon)
  offset += icon.length
}
await writeFile("public/favicon.ico", Buffer.concat(icons))

const wordmark = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <text x="442" y="330" font-family="Georgia,serif" font-size="164" fill="white">BioTools</text>
  <text x="451" y="410" font-family="Arial,sans-serif" font-size="30" letter-spacing="6" fill="#d4d4d8">BIOINFORMATICS TOOLS</text>
</svg>`)
const mark = await sharp(logo).resize(438).toBuffer()
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#050609" } })
  .composite([{ input: mark, left: 26, top: 96 }, { input: wordmark }])
  .png({ palette: true }).toFile("public/og-default.png")
