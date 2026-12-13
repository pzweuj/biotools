import { SiteLayout, siteMetadata } from "@/components/site-layout"

export { viewport } from "@/components/site-layout"
export const metadata = siteMetadata("zh")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteLayout language="zh">{children}</SiteLayout>
}
