import { WorkspaceShell } from "@/components/workspace-shell"
import { ProjectIntro } from "@/components/project-intro"
import { Providers } from "@/components/providers"

export default function HomePage() {
  return (
    <Providers language="zh">
      <WorkspaceShell>
        <ProjectIntro />
      </WorkspaceShell>
    </Providers>
  )
}
