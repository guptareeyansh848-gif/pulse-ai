'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { LanguageSwitch } from '@/components/brand/language-switch'
import { Logo } from '@/components/brand/logo'
import { useLanguage } from '@/components/providers/language-provider'

export function SiteHeader() {
  const { t } = useLanguage()
  return (
    <header className="glass sticky top-0 z-40 border-b border-border/60">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">{t('nav.features')}</a>
          <a href="#how-it-works" className="hover:text-foreground">{t('nav.howItWorks')}</a>
          <a href="#pricing" className="hover:text-foreground">{t('nav.pricing')}</a>
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <Link
            href="/dashboard"
            className="hidden h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
          >
            {t('nav.openApp')}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  )
}
