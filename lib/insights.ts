import { periodComparison, productStats, weekdayStats } from '@/lib/analytics'
import { formatINR, formatPercent } from '@/lib/format'
import type { TParams, TranslationKey } from '@/lib/i18n'
import type { InventoryInsight, SalesRow } from '@/lib/types'

export type InsightTone = 'positive' | 'warning' | 'neutral'

export type Insight = {
  id: string
  tone: InsightTone
  text: string
}

type T = (key: TranslationKey, params?: TParams) => string

export function buildSalesInsights(allSales: SalesRow[], rangeSales: SalesRow[], t: T): Insight[] {
  const out: Insight[] = []
  const cmp = periodComparison(allSales, 30)

  if (cmp && cmp.revenueChange != null) {
    const pct = formatPercent(Math.abs(cmp.revenueChange))
    const params = { pct, cur: formatINR(cmp.current.revenue), prev: formatINR(cmp.previous.revenue) }
    if (Math.abs(cmp.revenueChange) < 2) out.push({ id: 'rev', tone: 'neutral', text: t('ins.revenueFlat', params) })
    else if (cmp.revenueChange > 0) out.push({ id: 'rev', tone: 'positive', text: t('ins.revenueUp', params) })
    else out.push({ id: 'rev', tone: 'warning', text: t('ins.revenueDown', params) })
  }

  const top = productStats(rangeSales)[0]
  if (top) {
    out.push({
      id: 'top',
      tone: 'neutral',
      text: t('ins.topProduct', {
        product: top.product,
        revenue: formatINR(top.revenue),
        share: formatPercent(top.share),
      }),
    })
  }

  if (cmp) {
    const meaningful = cmp.products.filter((p) => p.change != null && p.previous >= 500)
    const grower = [...meaningful].sort((a, b) => (b.change ?? 0) - (a.change ?? 0))[0]
    const decliner = [...meaningful].sort((a, b) => (a.change ?? 0) - (b.change ?? 0))[0]
    if (grower && (grower.change ?? 0) > 3) {
      out.push({ id: 'grow', tone: 'positive', text: t('ins.grower', { product: grower.product, pct: formatPercent(grower.change!) }) })
    }
    if (decliner && (decliner.change ?? 0) < -3) {
      out.push({
        id: 'decline',
        tone: 'warning',
        text: t('ins.decliner', { product: decliner.product, pct: formatPercent(Math.abs(decliner.change!)) }),
      })
    }
  }

  const wd = weekdayStats(rangeSales)
  if (wd && wd.lift > 5) {
    out.push({
      id: 'weekday',
      tone: 'neutral',
      text: t('ins.weekday', { day: t(`weekday.${wd.best}` as TranslationKey), pct: formatPercent(wd.lift) }),
    })
  }

  return out
}

export function buildInventoryInsights(inventory: InventoryInsight[], t: T): Insight[] {
  if (inventory.length === 0) return []
  const out: Insight[] = []
  const outOfStock = inventory
    .filter((i) => i.status === 'out')
    .sort((a, b) => (b.resolvedUnitsSold30d ?? 0) - (a.resolvedUnitsSold30d ?? 0))
  const low = inventory.filter((i) => i.status === 'low' || i.status === 'out')
  const slow = inventory.filter((i) => i.status === 'slow')

  if (outOfStock[0] && outOfStock[0].resolvedUnitsSold30d != null) {
    out.push({
      id: 'out',
      tone: 'warning',
      text: t('ins.outAlert', { product: outOfStock[0].product, units: outOfStock[0].resolvedUnitsSold30d }),
    })
  }
  if (low.length > 0) {
    const example = low.find((i) => i.status === 'low') ?? low[0]
    out.push({ id: 'low', tone: 'warning', text: t('ins.stockAlert', { count: low.length, product: example.product }) })
  } else {
    out.push({ id: 'low', tone: 'positive', text: t('ins.stockOk') })
  }
  if (slow.length > 0) {
    out.push({ id: 'slow', tone: 'neutral', text: t('ins.slow', { count: slow.length, product: slow[0].product }) })
  }
  return out
}
