'use client'

import { Boxes, Check, FileBarChart, Languages, LineChart, MessageSquareText } from 'lucide-react'
import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { useLanguage } from '@/components/providers/language-provider'
import type { TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
      <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{title}</h2>
    </div>
  )
}

const FEATURES: { key: 'f1' | 'f2' | 'f3' | 'f4' | 'f5'; icon: typeof LineChart; href: string }[] = [
  { key: 'f1', icon: LineChart, href: '/sales' },
  { key: 'f2', icon: Boxes, href: '/inventory' },
  { key: 'f3', icon: MessageSquareText, href: '/assistant' },
  { key: 'f4', icon: FileBarChart, href: '/dashboard' },
  { key: 'f5', icon: Languages, href: '/dashboard' },
]

export function Features() {
  const { t } = useLanguage()
  return (
    <section id="features" className="scroll-mt-20 border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-20 sm:px-6 md:py-28">
        <SectionHeading eyebrow={t('landing.featuresEyebrow')} title={t('landing.featuresTitle')} />
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ key, icon: Icon, href }, i) => (
            <Link
              key={key}
              href={href}
              className={cn(
                'group flex flex-col gap-4 bg-card p-6 transition-colors hover:bg-secondary/50 md:p-8',
                i === 0 && 'lg:col-span-2',
              )}
            >
              <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-secondary text-primary transition-colors group-hover:border-primary/50">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="text-lg font-medium text-foreground">{t(`landing.${key}.title` as TranslationKey)}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{t(`landing.${key}.body` as TranslationKey)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HowItWorks() {
  const { t } = useLanguage()
  const steps = (['s1', 's2', 's3', 's4'] as const).map((s) => ({
    title: t(`landing.${s}.title` as TranslationKey),
    body: t(`landing.${s}.body` as TranslationKey),
  }))
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-20 sm:px-6 md:py-28">
        <SectionHeading eyebrow={t('landing.howEyebrow')} title={t('landing.howTitle')} />
        <ol className="relative grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
          <span aria-hidden className="trace-line absolute left-0 right-0 top-5 hidden h-px md:block" />
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex flex-col gap-3">
              <span className="relative z-10 flex size-10 items-center justify-center rounded-full border border-primary/40 bg-background font-mono text-sm text-primary">
                {i + 1}
              </span>
              <h3 className="text-base font-medium text-foreground">{s.title}</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Pricing() {
  const { t } = useLanguage()
  const plans = [
    {
      name: t('landing.starter'),
      desc: t('landing.starterDesc'),
      price: '₹499',
      items: [t('landing.starter.1'), t('landing.starter.2'), t('landing.starter.3'), t('landing.starter.4')],
      featured: false,
    },
    {
      name: t('landing.pro'),
      desc: t('landing.proDesc'),
      price: '₹1,299',
      items: [t('landing.pro.1'), t('landing.pro.2'), t('landing.pro.3'), t('landing.pro.4')],
      featured: true,
    },
  ]
  return (
    <section id="pricing" className="scroll-mt-20 border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-20 sm:px-6 md:py-28">
        <div className="flex flex-col gap-4">
          <SectionHeading eyebrow={t('landing.pricingEyebrow')} title={t('landing.pricingTitle')} />
          <p className="max-w-2xl rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm leading-relaxed text-foreground/85">
            {t('landing.pricingNote')}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {plans.map((p) => (
            <div
              key={p.name}
              className={cn(
                'flex flex-col gap-6 rounded-2xl border bg-card p-6 md:p-8',
                p.featured ? 'border-primary/50 shadow-[0_0_80px_-30px_var(--primary)]' : 'border-border',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-medium text-foreground">{p.name}</h3>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">{t('landing.planned')}</span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
              <p className="flex items-baseline gap-1">
                <span className="tabular font-mono text-4xl text-foreground">{p.price}</span>
                <span className="text-sm text-muted-foreground">{t('landing.perMonth')}</span>
              </p>
              <ul className="flex flex-col gap-3">
                {p.items.map((it) => (
                  <li key={it} className="flex items-start gap-2.5 text-sm text-foreground/90">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {it}
                  </li>
                ))}
              </ul>
              <Link
                href="/dashboard"
                className={cn(
                  'mt-auto inline-flex h-10 items-center justify-center rounded-xl text-sm font-medium transition-opacity hover:opacity-90',
                  p.featured ? 'bg-primary text-primary-foreground' : 'border border-border text-foreground hover:bg-secondary',
                )}
              >
                {t('landing.tryDemo')}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function SiteFooter() {
  const { t } = useLanguage()
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-sm flex-col gap-3">
          <Logo />
          <p className="text-sm leading-relaxed text-muted-foreground">{t('landing.footerTagline')}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
          <Link href="/about" className="hover:text-foreground">{t('landing.footerAbout')}</Link>
          <Link href="/#features" className="hover:text-foreground">{t('nav.features')}</Link>
          <Link href="/about#contact" className="hover:text-foreground">{t('landing.footerContact')}</Link>
          <Link href="/privacy" className="hover:text-foreground">{t('landing.footerPrivacy')}</Link>
        </nav>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} PULSE AI. {t('landing.footerNote')}
        </p>
      </div>
    </footer>
  )
}
