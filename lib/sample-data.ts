import type { InventoryRow, SalesRow } from '@/lib/types'

type ProductSpec = {
  name: string
  category: string
  price: number
  baseDaily: number
  monthlyTrend: number
  festiveLift?: number
  stock: number
  reorderLevel: number
  leadTimeDays: number
}

// Illustrative demo catalogue for a neighbourhood general store. Not real store data.
const PRODUCTS: ProductSpec[] = [
  { name: 'Aashirvaad Atta 5kg', category: 'Staples', price: 285, baseDaily: 9, monthlyTrend: 0.02, stock: 42, reorderLevel: 60, leadTimeDays: 4 },
  { name: 'Tata Salt 1kg', category: 'Staples', price: 28, baseDaily: 22, monthlyTrend: 0, stock: 310, reorderLevel: 150, leadTimeDays: 5 },
  { name: 'Fortune Sunflower Oil 1L', category: 'Staples', price: 165, baseDaily: 12, monthlyTrend: 0.01, stock: 95, reorderLevel: 80, leadTimeDays: 5 },
  { name: 'India Gate Basmati Rice 5kg', category: 'Staples', price: 620, baseDaily: 4, monthlyTrend: 0.03, festiveLift: 0.7, stock: 0, reorderLevel: 25, leadTimeDays: 7 },
  { name: 'Toor Dal 1kg', category: 'Staples', price: 165, baseDaily: 8, monthlyTrend: -0.01, stock: 120, reorderLevel: 60, leadTimeDays: 5 },
  { name: 'Amul Butter 500g', category: 'Dairy', price: 285, baseDaily: 6, monthlyTrend: 0.015, stock: 18, reorderLevel: 30, leadTimeDays: 2 },
  { name: 'Britannia Bread 400g', category: 'Bakery', price: 45, baseDaily: 18, monthlyTrend: 0, stock: 40, reorderLevel: 36, leadTimeDays: 1 },
  { name: 'Parle-G Biscuits 800g', category: 'Snacks', price: 90, baseDaily: 14, monthlyTrend: -0.005, stock: 260, reorderLevel: 120, leadTimeDays: 6 },
  { name: 'Maggi Noodles 12-pack', category: 'Snacks', price: 168, baseDaily: 7, monthlyTrend: 0.05, stock: 34, reorderLevel: 50, leadTimeDays: 6 },
  { name: "Haldiram's Bhujia 400g", category: 'Snacks', price: 110, baseDaily: 6, monthlyTrend: 0.02, festiveLift: 1.3, stock: 150, reorderLevel: 50, leadTimeDays: 6 },
  { name: 'Red Label Tea 500g', category: 'Beverages', price: 280, baseDaily: 5, monthlyTrend: 0.01, stock: 70, reorderLevel: 40, leadTimeDays: 7 },
  { name: 'Surf Excel Easy Wash 1kg', category: 'Home Care', price: 140, baseDaily: 6, monthlyTrend: -0.035, stock: 140, reorderLevel: 40, leadTimeDays: 7 },
  { name: 'Colgate Strong Teeth 200g', category: 'Personal Care', price: 110, baseDaily: 5, monthlyTrend: 0, stock: 60, reorderLevel: 40, leadTimeDays: 7 },
  { name: 'Dettol Soap 4-pack', category: 'Personal Care', price: 200, baseDaily: 3, monthlyTrend: -0.04, stock: 96, reorderLevel: 30, leadTimeDays: 7 },
  { name: 'Clinic Plus Shampoo 340ml', category: 'Personal Care', price: 215, baseDaily: 1.1, monthlyTrend: -0.07, stock: 88, reorderLevel: 20, leadTimeDays: 10 },
]

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function toISO(d: Date) {
  return d.toISOString().slice(0, 10)
}

const START = Date.UTC(2026, 6, 1)
const END = Date.UTC(2026, 11, 27)
const DAY = 86_400_000

function buildSales(): SalesRow[] {
  const rand = mulberry32(2026)
  const rows: SalesRow[] = []
  for (let t = START; t <= END; t += DAY) {
    const date = new Date(t)
    const monthIndex = (date.getUTCFullYear() - 2026) * 12 + date.getUTCMonth() - 6
    const weekday = date.getUTCDay()
    const weekendBoost = weekday === 0 || weekday === 6 ? 1.18 : 1
    const iso = toISO(date)
    const festive = iso >= '2026-10-20' && iso <= '2026-11-12'
    const postFestive = iso >= '2026-12-01'
    for (const p of PRODUCTS) {
      const trend = Math.pow(1 + p.monthlyTrend, monthIndex)
      const lift = festive ? 1 + (p.festiveLift ?? 0.3) : 1
      const dip = postFestive ? 0.9 : 1
      const noise = 0.7 + rand() * 0.6
      const units = Math.max(0, Math.round(p.baseDaily * trend * lift * dip * weekendBoost * noise))
      if (units === 0) continue
      rows.push({
        date: iso,
        product: p.name,
        category: p.category,
        units,
        unitPrice: p.price,
        revenue: units * p.price,
      })
    }
  }
  return rows
}

export const SAMPLE_SALES: SalesRow[] = buildSales()

function unitsLast30(product: string) {
  const cutoff = toISO(new Date(END - 29 * DAY))
  return SAMPLE_SALES.filter((r) => r.product === product && r.date >= cutoff).reduce(
    (sum, r) => sum + r.units,
    0,
  )
}

export const SAMPLE_INVENTORY: InventoryRow[] = PRODUCTS.map((p) => ({
  product: p.name,
  category: p.category,
  stock: p.stock,
  reorderLevel: p.reorderLevel,
  unitsSold30d: unitsLast30(p.name),
  leadTimeDays: p.leadTimeDays,
}))
