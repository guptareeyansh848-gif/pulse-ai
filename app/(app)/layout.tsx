import { AppShell } from '@/components/app/app-shell'
import { AuthGuard } from '@/components/providers/auth-guard'

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard><AppShell>{children}</AppShell></AuthGuard>
}
