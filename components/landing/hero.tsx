'use client'

import { AlertTriangle, ArrowRight, CircleCheck } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { RevenueChart } from '@/components/charts/revenue-chart'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { filterByRange, periodComparison, productStats, revenueSeries, totals } from '@/lib/analytics'
import { formatINR, formatNumber, formatPercent } from '@/lib/format'
import { SAMPLE_INVENTORY, SAMPLE_SALES } from '@/lib/sample-data'
import { analyseInventory } from '@/lib/analytics'

export function Hero() {
  const { t } = useLanguage()
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-10 px-4 pb-16 pt-16 sm:px-6 md:pt-24">
        <div className="rise-in flex max-w-3xl flex-col items-center gap-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary pulse-dot" aria-hidden />
            {t('landing.badge')}
          </span>
          <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl md:text-6xl">
            {t('landing.title')}
          </h1>
          <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">{t('landing.subtitle')}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_0_40px_-8px_var(--primary)] transition-opacity hover:opacity-90"
            >
              {t('landing.ctaPrimary')}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm text-foreground transition-colors hover:bg-secondary"
            >
              {t('landing.ctaSecondary')}
            </a>
          </div>
        </div>
        <DashboardPreview />
        <p className="text-center text-xs text-muted-foreground">{t('landing.previewCaption')}</p>
      </div>
    </section>
  )
}

function DashboardPreview() {
  const { t } = useLanguage()
  const { sales } = useBusinessData()
  const rows = sales.source === 'sample' ? SAMPLE_SALES : sales.rows
  const data = useMemo(() => {
    const range = filterByRange(rows, '90d')
    const cmp = periodComparison(rows, 30)
    const inv = analyseInventory(SAMPLE_INVENTORY, SAMPLE_SALES)
    return {
      tot: totals(range),
      series: revenueSeries(range, 'week'),
      top: productStats(range).slice(0, 3),
      change: cmp?.revenueChange ?? null,
      low: inv.filter((i) => i.status === 'low' || i.status === 'out'),
    }
  }, [rows])

  return (
    <div className="rise-in relative w-full max-w-5xl [animation-delay:120ms]">
      <div className="rounded-2xl border border-border bg-card/80 p-2 shadow-[0_30px_120px_-40px_var(--primary)]">
        <div className="flex items-center gap-1.5 px-3 py-2" aria-hidden>
          <span className="size-2.5 rounded-full bg-muted" />
          <span className="size-2.5 rounded-full bg-muted" />
          <span className="size-2.5 rounded-full bg-muted" />
          <span className="ml-3 font-mono text-xs text-muted-foreground">pulse-ai / {t('nav.dashboard').toLowerCase()}</span>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <div className="flex flex-col gap-4 rounded-xl bg-background/70 p-5 md:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('dash.totalRevenue')} · {t('range.90d')}</p>
                <p className="tabular mt-1 font-mono text-3xl text-foreground">{formatINR(data.tot.revenue)}</p>
              </div>
              {data.change != null && (
                <span className="tabular rounded-md bg-success/10 px-2 py-1 font-mono text-xs text-success">
                  {formatPercent(data.change, true)} · 30d
                </span>
              )}
            </div>
            <RevenueChart data={data.series} height={200} />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-3 rounded-xl bg-background/70 p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('dash.topProducts')}</p>
              <ol className="flex flex-col gap-2.5">
                {data.top.map((p) => (
                  <li key={p.product} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate text-foreground">{p.product}</span>
                    <span className="tabular shrink-0 font-mono text-xs text-muted-foreground">{formatNumber(p.units)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-1 flex-col gap-3 rounded-xl bg-background/70 p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('dash.lowStock')}</p>
              {data.low.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {data.low.slice(0, 3).map((i) => (
                    <li key={i.product} className="flex items-center gap-2 text-sm text-foreground">
                      <AlertTriangle className="size-3.5 shrink-0 text-warning" aria-hidden />
                      <span className="truncate">{i.product}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-sm text-foreground">
                  <CircleCheck className="size-3.5 text-success" aria-hidden />
                  {t('ins.stockOk')}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
