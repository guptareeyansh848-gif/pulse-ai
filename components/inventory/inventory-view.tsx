'use client'

import { AlertTriangle, Boxes, Calculator, PackageX, Snail } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CsvUpload } from '@/components/app/csv-upload'
import { EmptyState, InsightList, PageHeader, Panel, Segmented, StatCard } from '@/components/app/primitives'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { REORDER_TARGET_DAYS, SLOW_MOVING_DAYS } from '@/lib/analytics'
import { downloadInventoryCsv, parseInventoryCsv } from '@/lib/csv'
import { formatNumber } from '@/lib/format'
import { buildInventoryInsights } from '@/lib/insights'
import { SAMPLE_INVENTORY } from '@/lib/sample-data'
import type { InventoryInsight, StockStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

type Filter = 'action' | 'all' | StockStatus

const STATUS_ORDER: Record<StockStatus, number> = { out: 0, low: 1, slow: 2, healthy: 3 }

export function InventoryView() {
  const { t } = useLanguage()
  const { inventory, inventoryInsights, setInventory, resetInventory } = useBusinessData()
  const [filter, setFilter] = useState<Filter>('action')

  const counts = useMemo(() => {
    const c = { out: 0, low: 0, slow: 0, healthy: 0 }
    for (const i of inventoryInsights) c[i.status]++
    return c
  }, [inventoryInsights])

  const rows = useMemo(() => {
    const list = inventoryInsights.filter((i) => {
      if (filter === 'all') return true
      if (filter === 'action') return i.status === 'out' || i.status === 'low' || i.suggestedReorder > 0
      return i.status === filter
    })
    return [...list].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.product.localeCompare(b.product))
  }, [inventoryInsights, filter])

  const insights = useMemo(() => buildInventoryInsights(inventoryInsights, t), [inventoryInsights, t])

  const statusLabel: Record<StockStatus, string> = {
    out: t('inv.outOfStock'),
    low: t('inv.low'),
    slow: t('inv.slow'),
    healthy: t('inv.healthy'),
  }

  return (
    <>
      <PageHeader title={t('inv.title')} subtitle={t('inv.subtitle')} />

      <CsvUpload
        title={t('inv.uploadTitle')}
        source={inventory.source}
        fileName={inventory.fileName}
        rowCount={inventory.rows.length}
        requiredColumns={['product', 'current_stock', 'reorder_level']}
        optionalColumns={['category', 'units_sold_30d', 'lead_time_days']}
        parse={parseInventoryCsv}
        onLoaded={setInventory}
        onReset={resetInventory}
        onDownloadSample={() => downloadInventoryCsv(SAMPLE_INVENTORY)}
      />

      {inventoryInsights.length === 0 ? (
        <EmptyState icon={<Boxes className="size-5" />} title={t('inv.emptyTitle')} body={t('inv.subtitle')} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label={t('inv.totalProducts')} value={formatNumber(inventoryInsights.length)} icon={<Boxes className="size-4" />} />
            <StatCard
              label={t('inv.outOfStock')}
              value={formatNumber(counts.out)}
              tone={counts.out ? 'warning' : 'default'}
              icon={<PackageX className="size-4" />}
            />
            <StatCard
              label={t('inv.low')}
              value={formatNumber(counts.low)}
              tone={counts.low ? 'warning' : 'default'}
              icon={<AlertTriangle className="size-4" />}
            />
            <StatCard label={t('inv.slow')} value={formatNumber(counts.slow)} icon={<Snail className="size-4" />} />
          </div>

          <Panel title={t('sales.insights')}>
            <InsightList insights={insights} />
          </Panel>

          <Panel
            title={t('inv.title')}
            action={
              <Segmented<Filter>
                label={t('inv.status')}
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'action', label: t('inv.needsAction') },
                  { value: 'out', label: t('inv.outOfStock') },
                  { value: 'low', label: t('inv.low') },
                  { value: 'slow', label: t('inv.slow') },
                  { value: 'all', label: t('inv.filterAll') },
                ]}
              />
            }
          >
            <div className="-mx-5 overflow-x-auto md:-mx-6">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th scope="col" className="px-5 pb-3 font-medium md:px-6">{t('common.product')}</th>
                    <th scope="col" className="px-3 pb-3 text-right font-medium">{t('inv.stock')}</th>
                    <th scope="col" className="px-3 pb-3 text-right font-medium">{t('inv.reorderLevel')}</th>
                    <th scope="col" className="px-3 pb-3 text-right font-medium">{t('inv.sold30')}</th>
                    <th scope="col" className="px-3 pb-3 text-right font-medium">{t('inv.daysLeft')}</th>
                    <th scope="col" className="px-3 pb-3 font-medium">{t('inv.status')}</th>
                    <th scope="col" className="px-5 pb-3 text-right font-medium md:px-6">{t('inv.reorder')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <InventoryRowView key={r.product} row={r} statusLabel={statusLabel[r.status]} />
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <p className="px-5 py-6 text-center text-sm text-muted-foreground">{t('inv.noRows')}</p>}
            </div>
          </Panel>

          <Panel title={t('inv.howCalc')} action={<Calculator className="size-4 text-primary" aria-hidden />}>
            <ul className="flex flex-col gap-3 text-sm leading-relaxed text-foreground/85">
              <li>{t('inv.calcRate', { target: REORDER_TARGET_DAYS })}</li>
              <li>{t('inv.calcLevel')}</li>
              <li>{t('inv.calcSlow', { days: SLOW_MOVING_DAYS })}</li>
            </ul>
          </Panel>
        </>
      )}
    </>
  )
}

function InventoryRowView({ row, statusLabel }: { row: InventoryInsight; statusLabel: string }) {
  const { t } = useLanguage()
  const explanation =
    row.reorderMethod === 'rate' && row.dailyRate != null
      ? t('inv.explain', {
          rate: Math.round(row.dailyRate * 10) / 10,
          lead: row.leadTimeDays,
          target: REORDER_TARGET_DAYS,
          stock: row.stock,
        })
      : row.reorderMethod === 'level'
        ? t('inv.explainLevel', { level: row.reorderLevel, stock: row.stock })
        : null

  return (
    <tr className="border-b border-border/60 align-top last:border-0 hover:bg-secondary/30">
      <td className="px-5 py-3 md:px-6">
        <p className="text-foreground">{row.product}</p>
        <p className="text-xs text-muted-foreground">{row.category}</p>
      </td>
      <td className={cn('tabular px-3 py-3 text-right font-mono', row.stock <= 0 && 'text-destructive')}>{formatNumber(row.stock)}</td>
      <td className="tabular px-3 py-3 text-right font-mono text-muted-foreground">{formatNumber(row.reorderLevel)}</td>
      <td className="px-3 py-3 text-right">
        {row.resolvedUnitsSold30d != null ? (
          <>
            <p className="tabular font-mono">{formatNumber(row.resolvedUnitsSold30d)}</p>
            <p className="text-xs text-muted-foreground">
              {row.salesSource === 'file' ? t('inv.salesFromFile') : t('inv.salesFromSales')}
            </p>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">{t('inv.noHistory')}</span>
        )}
      </td>
      <td className="tabular px-3 py-3 text-right font-mono">
        {row.stock <= 0 ? '0' : row.daysOfCover != null ? t('inv.days', { n: Math.round(row.daysOfCover * 10) / 10 }) : '—'}
      </td>
      <td className="px-3 py-3">
        <StatusPill status={row.status} label={statusLabel} />
      </td>
      <td className="px-5 py-3 text-right md:px-6">
        {row.suggestedReorder > 0 ? (
          <>
            <p className="tabular font-mono text-primary">+{formatNumber(row.suggestedReorder)}</p>
            {explanation && <p className="tabular text-xs text-muted-foreground">{explanation}</p>}
          </>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  )
}

function StatusPill({ status, label }: { status: StockStatus; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs',
        status === 'out' && 'bg-destructive/15 text-destructive',
        status === 'low' && 'bg-warning/15 text-warning',
        status === 'slow' && 'bg-chart-2/15 text-chart-2',
        status === 'healthy' && 'bg-success/10 text-success',
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  )
}
