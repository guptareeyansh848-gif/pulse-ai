import type { DateRange, InventoryInsight, InventoryRow, SalesRow, StockStatus } from '@/lib/types'

const DAY = 86_400_000

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)
}

export function latestDate(rows: SalesRow[]) {
  let max = ''
  for (const r of rows) if (r.date > max) max = r.date
  return max || null
}

export function earliestDate(rows: SalesRow[]) {
  let min = ''
  for (const r of rows) if (!min || r.date < min) min = r.date
  return min || null
}

const RANGE_DAYS: Record<Exclude<DateRange, 'all'>, number> = { '30d': 30, '90d': 90, '180d': 180 }

export function filterByRange(rows: SalesRow[], range: DateRange) {
  if (range === 'all') return rows
  const end = latestDate(rows)
  if (!end) return rows
  const start = addDays(end, -(RANGE_DAYS[range] - 1))
  return rows.filter((r) => r.date >= start)
}

export function windowRows(rows: SalesRow[], endIso: string, days: number) {
  const start = addDays(endIso, -(days - 1))
  return rows.filter((r) => r.date >= start && r.date <= endIso)
}

export function totals(rows: SalesRow[]) {
  let revenue = 0
  let units = 0
  const products = new Set<string>()
  for (const r of rows) {
    revenue += r.revenue
    units += r.units
    products.add(r.product)
  }
  return { revenue, units, products: products.size }
}

export type SeriesPoint = { key: string; revenue: number; units: number }

export function revenueSeries(rows: SalesRow[], granularity: 'day' | 'week' | 'month'): SeriesPoint[] {
  const map = new Map<string, SeriesPoint>()
  for (const r of rows) {
    let key = r.date
    if (granularity === 'month') key = r.date.slice(0, 7)
    if (granularity === 'week') {
      const d = new Date(`${r.date}T00:00:00Z`)
      const offset = (d.getUTCDay() + 6) % 7
      key = addDays(r.date, -offset)
    }
    const p = map.get(key) ?? { key, revenue: 0, units: 0 }
    p.revenue += r.revenue
    p.units += r.units
    map.set(key, p)
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key))
}

export function granularityFor(rows: SalesRow[]): 'day' | 'week' {
  const start = earliestDate(rows)
  const end = latestDate(rows)
  if (!start || !end) return 'day'
  const span = (Date.parse(end) - Date.parse(start)) / DAY
  return span > 92 ? 'week' : 'day'
}

export type ProductStat = {
  product: string
  category: string
  revenue: number
  units: number
  share: number
}

export function productStats(rows: SalesRow[]): ProductStat[] {
  const map = new Map<string, ProductStat>()
  let total = 0
  for (const r of rows) {
    const s = map.get(r.product) ?? { product: r.product, category: r.category, revenue: 0, units: 0, share: 0 }
    s.revenue += r.revenue
    s.units += r.units
    map.set(r.product, s)
    total += r.revenue
  }
  return [...map.values()]
    .map((s) => ({ ...s, share: total ? (s.revenue / total) * 100 : 0 }))
    .sort((a, b) => b.revenue - a.revenue)
}

export function categoryStats(rows: SalesRow[]) {
  const map = new Map<string, number>()
  for (const r of rows) map.set(r.category, (map.get(r.category) ?? 0) + r.revenue)
  return [...map.entries()].map(([category, revenue]) => ({ category, revenue })).sort((a, b) => b.revenue - a.revenue)
}

export type ProductChange = {
  product: string
  current: number
  previous: number
  change: number | null
}

/** Compares each product's revenue in the latest N days against the N days before that. */
export function periodComparison(rows: SalesRow[], days = 30) {
  const end = latestDate(rows)
  if (!end) return null
  const prevEnd = addDays(end, -days)
  const current = windowRows(rows, end, days)
  const previous = windowRows(rows, prevEnd, days)
  const cur = totals(current)
  const prev = totals(previous)

  const curMap = new Map<string, number>()
  const prevMap = new Map<string, number>()
  for (const r of current) curMap.set(r.product, (curMap.get(r.product) ?? 0) + r.revenue)
  for (const r of previous) prevMap.set(r.product, (prevMap.get(r.product) ?? 0) + r.revenue)
  const names = new Set([...curMap.keys(), ...prevMap.keys()])
  const products: ProductChange[] = [...names].map((product) => {
    const c = curMap.get(product) ?? 0
    const p = prevMap.get(product) ?? 0
    return { product, current: c, previous: p, change: p > 0 ? ((c - p) / p) * 100 : null }
  })

  return {
    end,
    days,
    hasPrevious: previous.length > 0,
    current: cur,
    previous: prev,
    revenueChange: prev.revenue > 0 ? ((cur.revenue - prev.revenue) / prev.revenue) * 100 : null,
    unitsChange: prev.units > 0 ? ((cur.units - prev.units) / prev.units) * 100 : null,
    products,
  }
}

export function weekdayStats(rows: SalesRow[]) {
  const totalsByDay = Array.from({ length: 7 }, () => ({ revenue: 0, days: new Set<string>() }))
  for (const r of rows) {
    const d = new Date(`${r.date}T00:00:00Z`).getUTCDay()
    totalsByDay[d].revenue += r.revenue
    totalsByDay[d].days.add(r.date)
  }
  const avgs = totalsByDay.map((t, i) => ({ weekday: i, avg: t.days.size ? t.revenue / t.days.size : 0 }))
  const valid = avgs.filter((a) => a.avg > 0)
  if (valid.length < 7) return null
  const overall = valid.reduce((s, a) => s + a.avg, 0) / valid.length
  const best = [...valid].sort((a, b) => b.avg - a.avg)[0]
  return { best: best.weekday, lift: overall ? ((best.avg - overall) / overall) * 100 : 0 }
}

const TARGET_COVER_DAYS = 30
const SLOW_COVER_DAYS = 90

export function analyseInventory(inventory: InventoryRow[], sales: SalesRow[]): InventoryInsight[] {
  const end = latestDate(sales)
  const recent = end ? windowRows(sales, end, 30) : []
  const soldByProduct = new Map<string, number>()
  for (const r of recent) {
    const k = r.product.toLowerCase()
    soldByProduct.set(k, (soldByProduct.get(k) ?? 0) + r.units)
  }
  const knownProducts = new Set(sales.map((r) => r.product.toLowerCase()))

  return inventory.map((row) => {
    let resolved: number | null = row.unitsSold30d
    let salesSource: InventoryInsight['salesSource'] = resolved != null ? 'file' : 'none'
    if (resolved == null && knownProducts.has(row.product.toLowerCase())) {
      resolved = soldByProduct.get(row.product.toLowerCase()) ?? 0
      salesSource = 'sales'
    }
    const dailyRate = resolved != null ? resolved / 30 : null
    const daysOfCover =
      dailyRate != null && dailyRate > 0 ? row.stock / dailyRate : dailyRate === 0 ? Infinity : null

    let status: StockStatus = 'healthy'
    if (row.stock <= 0) status = 'out'
    else if (row.stock <= row.reorderLevel) status = 'low'
    else if (dailyRate != null && (dailyRate === 0 || (daysOfCover ?? 0) > SLOW_COVER_DAYS)) status = 'slow'

    let suggestedReorder = 0
    let reorderMethod: InventoryInsight['reorderMethod'] = 'none'
    const needsReorder =
      status === 'out' ||
      status === 'low' ||
      (dailyRate != null && dailyRate > 0 && (daysOfCover ?? Infinity) <= row.leadTimeDays)
    if (needsReorder) {
      if (dailyRate != null && dailyRate > 0) {
        const target = Math.ceil(dailyRate * (row.leadTimeDays + TARGET_COVER_DAYS))
        suggestedReorder = Math.max(0, target - row.stock)
        reorderMethod = 'rate'
      } else {
        suggestedReorder = Math.max(0, row.reorderLevel * 2 - row.stock)
        reorderMethod = 'level'
      }
    }

    return {
      ...row,
      resolvedUnitsSold30d: resolved,
      salesSource,
      dailyRate,
      daysOfCover: daysOfCover === Infinity ? null : daysOfCover,
      status,
      suggestedReorder,
      reorderMethod,
    }
  })
}

export const REORDER_TARGET_DAYS = TARGET_COVER_DAYS
export const SLOW_MOVING_DAYS = SLOW_COVER_DAYS
