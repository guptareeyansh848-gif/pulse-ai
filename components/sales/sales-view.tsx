'use client'

import { ArrowDownRight, LineChart, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CsvUpload } from '@/components/app/csv-upload'
import { EmptyState, InsightList, PageHeader, Panel, StatCard } from '@/components/app/primitives'
import { RangeSelect } from '@/components/app/range-select'
import { MonthlyChart } from '@/components/charts/monthly-chart'
import { ProductBars } from '@/components/charts/product-bars'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { categoryStats, filterByRange, periodComparison, productStats, revenueSeries, totals } from '@/lib/analytics'
import { downloadSalesCsv, parseSalesCsv } from '@/lib/csv'
import { formatINR, formatNumber, formatPercent } from '@/lib/format'
import { buildSalesInsights } from '@/lib/insights'
import { SAMPLE_SALES } from '@/lib/sample-data'
import type { DateRange } from '@/lib/types'

export function SalesView() {
  const { t } = useLanguage()
  const { sales, setSales, resetSales } = useBusinessData()
  const [range, setRange] = useState<DateRange>('180d')
  const [query, setQuery] = useState('')

  const data = useMemo(() => {
    const rows = filterByRange(sales.rows, range)
    const cmp = periodComparison(sales.rows, 30)
    const decliners = (cmp?.products ?? [])
      .filter((p) => p.change != null && p.change < 0)
      .sort((a, b) => (a.change ?? 0) - (b.change ?? 0))
      .slice(0, 5)
    return {
      rows,
      tot: totals(rows),
      monthly: revenueSeries(rows, 'month'),
      products: productStats(rows),
      categories: categoryStats(rows),
      decliners,
    }
  }, [sales.rows, range])

  const insights = useMemo(() => buildSalesInsights(sales.rows, data.rows, t), [sales.rows, data.rows, t])
  const filtered = data.products.filter((p) => p.product.toLowerCase().includes(query.trim().toLowerCase()))
  const catTotal = data.categories.reduce((s, c) => s + c.revenue, 0)

  return (
    <>
      <PageHeader title={t('sales.title')} subtitle={t('sales.subtitle')} actions={<RangeSelect value={range} onChange={setRange} />} />

      <CsvUpload
        title={t('sales.uploadTitle')}
        source={sales.source}
        fileName={sales.fileName}
        rowCount={sales.rows.length}
        requiredColumns={['date', 'product', 'units_sold', 'unit_price | revenue']}
        optionalColumns={['category']}
        parse={parseSalesCsv}
        onLoaded={setSales}
        onReset={resetSales}
        onDownloadSample={() => downloadSalesCsv(SAMPLE_SALES)}
      />

      {data.rows.length === 0 ? (
        <EmptyState icon={<LineChart className="size-5" />} title={t('dash.noSales')} body={t('dash.noSalesBody')} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label={t('common.revenue')} value={formatINR(data.tot.revenue)} />
            <StatCard label={t('dash.unitsSold')} value={formatNumber(data.tot.units)} />
            <StatCard
              label={t('sales.avgOrder')}
              value={formatINR(data.tot.units ? data.tot.revenue / data.tot.units : 0)}
            />
          </div>

          <Panel title={t('sales.monthlyTrend')} hint={t('sales.monthlyHint')}>
            <MonthlyChart data={data.monthly} />
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <span className="size-2.5 rounded-sm bg-chart-1" aria-hidden />
                {t('common.revenue')}
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-3 rounded bg-chart-2" aria-hidden />
                {t('common.units')}
              </span>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title={t('sales.best')} hint={t('sales.bestHint')}>
              <ProductBars items={data.products.slice(0, 5)} unitsLabel={t('common.units').toLowerCase()} />
            </Panel>
            <Panel title={t('sales.under')} hint={t('sales.underHint')}>
              {data.decliners.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('sales.noDecliners')}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {data.decliners.map((d) => (
                    <li key={d.product} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm text-foreground">{d.product}</span>
                        <span className="tabular font-mono text-xs text-muted-foreground">
                          {formatINR(d.previous)} → {formatINR(d.current)}
                        </span>
                      </div>
                      <span className="tabular inline-flex shrink-0 items-center gap-0.5 rounded-md bg-destructive/10 px-1.5 py-0.5 font-mono text-xs text-destructive">
                        <ArrowDownRight className="size-3" aria-hidden />
                        {formatPercent(Math.abs(d.change ?? 0))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Panel title={t('sales.insights')} className="lg:col-span-2">
              <InsightList insights={insights} />
            </Panel>
            <Panel title={t('sales.categories')}>
              <ul className="flex flex-col gap-3">
                {data.categories.map((c) => {
                  const pct = catTotal ? (c.revenue / catTotal) * 100 : 0
                  return (
                    <li key={c.category} className="flex flex-col gap-1.5">
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="text-foreground">{c.category}</span>
                        <span className="tabular font-mono text-xs text-muted-foreground">{formatPercent(pct)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-chart-2" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          </div>

          <Panel
            title={t('sales.allProducts')}
            hint={t('sales.allProductsHint', { count: data.products.length })}
            action={
              <label className="relative">
                <span className="sr-only">{t('sales.searchPlaceholder')}</span>
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('sales.searchPlaceholder')}
                  className="h-8 w-52 rounded-lg border border-border bg-input pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-2 focus:outline-ring"
                />
              </label>
            }
          >
            <div className="-mx-5 overflow-x-auto md:-mx-6">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th scope="col" className="px-5 pb-3 font-medium md:px-6">{t('common.product')}</th>
                    <th scope="col" className="px-3 pb-3 font-medium">{t('common.category')}</th>
                    <th scope="col" className="px-3 pb-3 text-right font-medium">{t('common.units')}</th>
                    <th scope="col" className="px-3 pb-3 text-right font-medium">{t('common.revenue')}</th>
                    <th scope="col" className="px-5 pb-3 text-right font-medium md:px-6">{t('common.share')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.product} className="border-b border-border/60 last:border-0 hover:bg-secondary/30">
                      <td className="px-5 py-3 text-foreground md:px-6">{p.product}</td>
                      <td className="px-3 py-3 text-muted-foreground">{p.category}</td>
                      <td className="tabular px-3 py-3 text-right font-mono">{formatNumber(p.units)}</td>
                      <td className="tabular px-3 py-3 text-right font-mono">{formatINR(p.revenue)}</td>
                      <td className="tabular px-5 py-3 text-right font-mono text-muted-foreground md:px-6">{formatPercent(p.share)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <p className="px-5 py-6 text-center text-sm text-muted-foreground">{t('sales.noMatch', { q: query })}</p>
              )}
            </div>
          </Panel>
        </>
      )}
    </>
  )
}
