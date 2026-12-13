import type React from "react"
import type { Metadata, Viewport } from "next"
import "@fontsource-variable/newsreader"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { ThemeProvider } from "@/components/theme-provider"
import type { Locale } from "@/lib/i18n"
import { SwRegister } from "@/components/sw-register"
import "@/app/globals.css"

const siteUrl = "https://use.biotools.space"

export function siteMetadata(language: Locale): Metadata {
  const english = language === "en"
  const title = english ? "BioTools — Bioinformatics tools" : "BioTools — 生物信息学工具库"
  const canonical = english ? "/en" : "/"
  const description = english
    ? "Browse bioinformatics tools for sequence analysis, data processing and lab calculations. Local tools run in your browser. Online tools disclose where data goes."
    : "BioTools 生物信息学工具库，提供序列分析、数据处理与实验室计算。多数工具在浏览器本地运行，联网工具会说明数据去向。"

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: "%s | BioTools",
    },
    description,
    applicationName: "BioTools",
    other: { "msapplication-TileColor": "#000000" },
    authors: [{ name: "pzweuj", url: "https://github.com/pzweuj" }],
    generator: "Next.js",
    keywords: [
      "bioinformatics",
      "DNA",
      "RNA",
      "primer",
      "Tm",
      "PCR",
      "qPCR",
      "GC content",
      "ORF",
      "translation",
      "BLOSUM",
      "TMB",
      "CRISPR",
      "sgRNA",
      "生物信息学",
      "本地计算",
    ],
    alternates: {
      canonical,
      languages: { "zh-CN": "/", en: "/en" },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "BioTools",
      images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "BioTools" }],
      locale: english ? "en_US" : "zh_CN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      images: ["/og-default.png"],
      title: "BioTools",
      description,
    },
    icons: {
      icon: [
        { url: "/favicon.ico" },
        { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    manifest: "/site.webmanifest",
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111827" },
  ],
  width: "device-width",
  initialScale: 1,
}

export function SiteLayout({
  children,
  language,
}: Readonly<{
  children: React.ReactNode
  language: Locale
}>) {
  return (
    <html lang={language === "en" ? "en" : "zh-CN"} suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Suspense fallback={<div className="flex items-center justify-center h-screen font-mono">Loading...</div>}>
            {children}
            <SwRegister />
            <Analytics />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  )
}
