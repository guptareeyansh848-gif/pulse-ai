'use client'

import { AlertTriangle, ArrowRight, Boxes, IndianRupee, LineChart, LogOut, Package } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { DataNotice } from '@/components/app/data-notice'
import { EmptyState, InsightList, PageHeader, Panel, StatCard } from '@/components/app/primitives'
import { RangeSelect } from '@/components/app/range-select'
import { ProductBars } from '@/components/charts/product-bars'
import { RevenueChart } from '@/components/charts/revenue-chart'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { createSupabaseBrowserClient } from '@/lib/supabase'
import {
  filterByRange,
  granularityFor,
  latestDate,
  productStats,
  revenueSeries,
  totals,
  windowRows,
} from '@/lib/analytics'
import { formatINR, formatNumber } from '@/lib/format'
import { buildInventoryInsights, buildSalesInsights } from '@/lib/insights'
import type { DateRange } from '@/lib/types'

const RANGE_DAYS: Record<Exclude<DateRange, 'all'>, number> = { '30d': 30, '90d': 90, '180d': 180 }

export function DashboardView() {
  const { t } = useLanguage()
  const { sales, inventoryInsights } = useBusinessData()
  const [range, setRange] = useState<DateRange>('90d')
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    const supabase = createSupabaseBrowserClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      setLoggingOut(false)
      alert(error.message)
      return
    }

    window.location.assign('/login')
  }

  const data = useMemo(() => {
    const rows = filterByRange(sales.rows, range)
    const tot = totals(rows)
    let prevChange: { revenue: number | null; units: number | null } = { revenue: null, units: null }
    const end = latestDate(sales.rows)
    if (range !== 'all' && end) {
      const days = RANGE_DAYS[range]
      const prevEnd = new Date(Date.parse(`${end}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10)
      const prev = totals(windowRows(sales.rows, prevEnd, days))
      prevChange = {
        revenue: prev.revenue > 0 ? ((tot.revenue - prev.revenue) / prev.revenue) * 100 : null,
        units: prev.units > 0 ? ((tot.units - prev.units) / prev.units) * 100 : null,
      }
    }
    const granularity = granularityFor(rows)
    return {
      rows,
      tot,
      prevChange,
      granularity,
      series: revenueSeries(rows, granularity),
      top: productStats(rows).slice(0, 5),
    }
  }, [sales.rows, range])

  const insights = useMemo(
    () => [...buildSalesInsights(sales.rows, data.rows, t), ...buildInventoryInsights(inventoryInsights, t)].slice(0, 6),
    [sales.rows, data.rows, inventoryInsights, t],
  )

  const lowCount = inventoryInsights.filter((i) => i.status === 'low' || i.status === 'out').length
  const outCount = inventoryInsights.filter((i) => i.status === 'out').length
  const compareHint = range === 'all' ? undefined : t('common.vsPrev', { days: RANGE_DAYS[range] })

  return (
    <>
      <PageHeader
        title={t('dash.title')}
        subtitle={t('dash.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <RangeSelect value={range} onChange={setRange} />
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
            >
              <LogOut className="size-4" />
              {loggingOut ? 'Logging out...' : 'Log out'}
            </button>
          </div>
        }
      />
      <DataNotice />

      {sales.rows.length === 0 ? (
        <EmptyState
          icon={<LineChart className="size-5" />}
          title={t('dash.noSales')}
          body={t('dash.noSalesBody')}
          action={
            <Link href="/sales" className="text-sm text-primary hover:underline">
              {t('dash.viewSales')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t('dash.totalRevenue')}
              value={formatINR(data.tot.revenue)}
              change={data.prevChange.revenue}
              hint={compareHint}
              icon={<IndianRupee className="size-4" />}
            />
            <StatCard
              label={t('dash.unitsSold')}
              value={formatNumber(data.tot.units)}
              change={data.prevChange.units}
              hint={compareHint}
              icon={<Package className="size-4" />}
            />
            <StatCard
              label={t('dash.products')}
              value={formatNumber(data.tot.products)}
              hint={t('dash.productsHint')}
              icon={<Boxes className="size-4" />}
            />
            <StatCard
              label={t('dash.lowStock')}
              value={formatNumber(lowCount)}
              hint={t('dash.lowStockHint', { out: outCount })}
              tone={lowCount > 0 ? 'warning' : 'default'}
              icon={<AlertTriangle className="size-4" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Panel
              className="xl:col-span-2"
              title={t('dash.revenueTrend')}
              hint={t('dash.revenueTrendHint', {
                granularity: (data.granularity === 'week' ? t('dash.weekly') : t('dash.daily')).toLowerCase(),
              })}
            >
              <RevenueChart data={data.series} />
            </Panel>
            <Panel title={t('dash.topProducts')} hint={t('dash.topProductsHint')}>
              <ProductBars items={data.top} unitsLabel={t('common.units').toLowerCase()} />
            </Panel>
          </div>
        </>
      )}

      <Panel
        title={t('dash.insights')}
        hint={t('dash.insightsHint')}
        action={
          <div className="flex flex-wrap gap-2">
            <QuickLink href="/inventory" label={t('dash.viewInventory')} />
            <QuickLink href="/assistant" label={t('dash.askAssistant')} primary />
          </div>
        }
      >
        <InsightList insights={insights} />
      </Panel>
    </>
  )
}

function QuickLink({ href, label, primary }: { href: string; label: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={
        primary
          ? 'inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90'
          : 'inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-foreground transition-colors hover:bg-secondary'
      }
    >
      {label}
      <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  )
}
