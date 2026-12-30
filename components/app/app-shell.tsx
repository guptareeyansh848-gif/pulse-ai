'use client'

import { ArrowLeft, Boxes, LayoutDashboard, LineChart, Menu, MessageSquareText, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LanguageSwitch } from '@/components/brand/language-switch'
import { Logo } from '@/components/brand/logo'
import { DataNotice } from '@/components/app/data-notice'
import { useLanguage } from '@/components/providers/language-provider'
import type { TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const NAV: { href: string; key: TranslationKey; icon: typeof LayoutDashboard }[] = [
  { href: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/sales', key: 'nav.sales', icon: LineChart },
  { href: '/inventory', key: 'nav.inventory', icon: Boxes },
  { href: '/assistant', key: 'nav.assistant', icon: MessageSquareText },
]

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { t } = useLanguage()
  return (
    <nav aria-label={t('nav.workspace')} className="flex flex-col gap-1">
      {NAV.map(({ href, key, icon: Icon }) => {
        const active = pathname === href
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
              active
                ? 'bg-sidebar-accent text-foreground'
                : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
            )}
          >
            {active && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />}
            <Icon className={cn('size-4', active ? 'text-primary' : '')} />
            {t(key)}
          </Link>
        )
      })}
    </nav>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const { t } = useLanguage()
  const pathname = usePathname()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col justify-between border-r border-sidebar-border bg-sidebar px-4 py-6 lg:flex">
        <div className="flex flex-col gap-8">
          <Logo className="px-2" />
          <NavLinks />
        </div>
        <div className="flex flex-col gap-4 px-2">
          <LanguageSwitch />
          <Link href="/" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" />
            {t('nav.backToSite')}
          </Link>
        </div>
      </aside>

      <header className="glass sticky top-0 z-40 flex items-center justify-between border-b border-border px-4 py-3 lg:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t('nav.menu')}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="flex size-9 items-center justify-center rounded-lg border border-border text-foreground"
          >
            <Menu className="size-4" />
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" id="mobile-nav">
          <button
            type="button"
            aria-label={t('nav.closeMenu')}
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-72 flex-col gap-6 border-l border-border bg-sidebar p-5 animate-in slide-in-from-right">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="flex size-9 items-center justify-center rounded-lg border border-border"
              >
                <X className="size-4" />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <Link href="/" className="mt-auto flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" />
              {t('nav.backToSite')}
            </Link>
          </div>
        </div>
      )}

      <main key={pathname} className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6"><DataNotice />{children}</div>
      </main>
    </div>
  )
}
