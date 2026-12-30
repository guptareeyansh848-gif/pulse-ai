'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { useAuth } from '@/components/providers/auth-provider'

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, configured } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!loading && (!configured || !user)) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [loading, configured, user, pathname, router])

  if (loading || !configured || !user) return <main className="flex min-h-dvh items-center justify-center gap-3 text-sm text-muted-foreground"><LoaderCircle className="size-5 animate-spin" /> Checking your session…</main>
  return <>{children}</>
}
