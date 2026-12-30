import Papa from 'papaparse'
import type { InventoryRow, SalesRow } from '@/lib/types'

export const MAX_CSV_BYTES = 5 * 1024 * 1024
const MAX_ROWS = 100_000

export type ParseResult<T> =
  | { ok: true; rows: T[]; skipped: number; warnings: string[] }
  | { ok: false; error: string }

type RawRow = Record<string, string>

const SALES_ALIASES = {
  date: ['date', 'sale_date', 'order_date', 'invoice_date', 'day'],
  product: ['product', 'product_name', 'item', 'item_name', 'name', 'sku'],
  category: ['category', 'type', 'department'],
  units: ['units_sold', 'units', 'quantity', 'qty', 'sold'],
  unitPrice: ['unit_price', 'price', 'selling_price', 'mrp', 'rate'],
  revenue: ['revenue', 'amount', 'total', 'sales', 'total_amount', 'net_amount'],
}

const INVENTORY_ALIASES = {
  product: ['product', 'product_name', 'item', 'item_name', 'name', 'sku'],
  category: ['category', 'type', 'department'],
  stock: ['current_stock', 'stock', 'quantity', 'qty', 'on_hand', 'stock_on_hand'],
  reorderLevel: ['reorder_level', 'reorder_point', 'min_stock', 'minimum_stock', 'reorder'],
  unitsSold30d: ['units_sold_30d', 'units_sold', 'sold_30d', 'monthly_sales', 'sales_30d'],
  leadTimeDays: ['lead_time_days', 'lead_time', 'supplier_lead_time'],
}

function normaliseHeader(h: string) {
  return h
    .trim()
    .toLowerCase()
    .replace(/^\uFEFF/, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

function pickColumn(headers: string[], aliases: string[]) {
  return aliases.find((a) => headers.includes(a)) ?? null
}

function toNumber(value: string | undefined) {
  if (value == null) return NaN
  const cleaned = value.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '')
  if (cleaned === '') return NaN
  return Number(cleaned)
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function isValidDate(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

/** Accepts YYYY-MM-DD, DD-MM-YYYY and DD/MM/YYYY (common Indian format). */
export function parseDate(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  let m = v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    return isValidDate(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null
  }
  m = v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)
  if (m) {
    const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
    return isValidDate(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null
  }
  return null
}

async function readCsv(file: File): Promise<{ headers: string[]; rows: RawRow[] } | { error: string }> {
  if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
    return { error: 'Please upload a .csv file. Excel files can be exported as CSV via File → Save As.' }
  }
  if (file.size === 0) return { error: 'This file is empty.' }
  if (file.size > MAX_CSV_BYTES) return { error: 'File is larger than 5 MB. Please split it into smaller files.' }

  const text = await file.text()
  const parsed = Papa.parse<RawRow>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normaliseHeader,
  })
  if (parsed.errors.length) {
    const first = parsed.errors[0]
    return { error: `CSV formatting issue near row ${first.row == null ? 'unknown' : first.row + 2}: ${first.message}` }
  }
  const headers = parsed.meta.fields ?? []
  if (headers.length === 0 || parsed.data.length === 0) {
    return { error: 'No rows found. Make sure the first row contains column headers.' }
  }
  if (parsed.data.length > MAX_ROWS) {
    return { error: `This file has more than ${MAX_ROWS.toLocaleString('en-IN')} rows. Please split it.` }
  }
  return { headers, rows: parsed.data }
}

export async function parseSalesCsv(file: File): Promise<ParseResult<SalesRow>> {
  const result = await readCsv(file)
  if ('error' in result) return { ok: false, error: result.error }
  const { headers, rows } = result

  const col = {
    date: pickColumn(headers, SALES_ALIASES.date),
    product: pickColumn(headers, SALES_ALIASES.product),
    category: pickColumn(headers, SALES_ALIASES.category),
    units: pickColumn(headers, SALES_ALIASES.units),
    unitPrice: pickColumn(headers, SALES_ALIASES.unitPrice),
    revenue: pickColumn(headers, SALES_ALIASES.revenue),
  }
  const missing: string[] = []
  if (!col.date) missing.push('date')
  if (!col.product) missing.push('product')
  if (!col.units) missing.push('units_sold')
  if (!col.unitPrice && !col.revenue) missing.push('unit_price or revenue')
  if (missing.length) {
    return {
      ok: false,
      error: `Missing required column(s): ${missing.join(', ')}. Found: ${headers.join(', ')}.`,
    }
  }

  const out: SalesRow[] = []
  let skipped = 0
  for (const raw of rows) {
    const date = parseDate(raw[col.date!])
    const product = raw[col.product!]?.trim()
    const units = toNumber(raw[col.units!])
    const price = col.unitPrice ? toNumber(raw[col.unitPrice]) : NaN
    const revenueRaw = col.revenue ? toNumber(raw[col.revenue]) : NaN
    if (!date || !product || !Number.isFinite(units) || units < 0) {
      skipped++
      continue
    }
    const revenue = Number.isFinite(revenueRaw) ? revenueRaw : Number.isFinite(price) ? price * units : NaN
    if (!Number.isFinite(revenue) || revenue < 0) {
      skipped++
      continue
    }
    out.push({
      date,
      product: product.slice(0, 120),
      category: (col.category ? raw[col.category]?.trim() : '') || 'Uncategorised',
      units,
      unitPrice: Number.isFinite(price) ? price : units > 0 ? revenue / units : 0,
      revenue,
    })
  }

  if (out.length === 0) {
    return {
      ok: false,
      error: 'No valid rows could be read. Check that dates use YYYY-MM-DD or DD-MM-YYYY and numbers have no text.',
    }
  }
  const warnings = skipped ? [`${skipped} row(s) were skipped because of missing or invalid values.`] : []
  return { ok: true, rows: out.sort((a, b) => a.date.localeCompare(b.date)), skipped, warnings }
}

export async function parseInventoryCsv(file: File): Promise<ParseResult<InventoryRow>> {
  const result = await readCsv(file)
  if ('error' in result) return { ok: false, error: result.error }
  const { headers, rows } = result

  const col = {
    product: pickColumn(headers, INVENTORY_ALIASES.product),
    category: pickColumn(headers, INVENTORY_ALIASES.category),
    stock: pickColumn(headers, INVENTORY_ALIASES.stock),
    reorderLevel: pickColumn(headers, INVENTORY_ALIASES.reorderLevel),
    unitsSold30d: pickColumn(headers, INVENTORY_ALIASES.unitsSold30d),
    leadTimeDays: pickColumn(headers, INVENTORY_ALIASES.leadTimeDays),
  }
  const missing: string[] = []
  if (!col.product) missing.push('product')
  if (!col.stock) missing.push('current_stock')
  if (!col.reorderLevel) missing.push('reorder_level')
  if (missing.length) {
    return {
      ok: false,
      error: `Missing required column(s): ${missing.join(', ')}. Found: ${headers.join(', ')}.`,
    }
  }

  const out: InventoryRow[] = []
  const seenProducts = new Set<string>()
  let skipped = 0
  for (const raw of rows) {
    const product = raw[col.product!]?.trim()
    const stock = toNumber(raw[col.stock!])
    const reorderLevel = toNumber(raw[col.reorderLevel!])
    if (!product || !Number.isFinite(stock) || !Number.isFinite(reorderLevel) || stock < 0 || reorderLevel < 0) {
      skipped++
      continue
    }
    const productKey = product.trim().toLocaleLowerCase()
    if (seenProducts.has(productKey)) {
      return { ok: false, error: `Duplicate inventory product found: ${product}. Keep one row per product because inventory is stored by unique product name.` }
    }
    seenProducts.add(productKey)
    const sold = col.unitsSold30d ? toNumber(raw[col.unitsSold30d]) : NaN
    const lead = col.leadTimeDays ? toNumber(raw[col.leadTimeDays]) : NaN
    out.push({
      product: product.slice(0, 120),
      category: (col.category ? raw[col.category]?.trim() : '') || 'Uncategorised',
      stock,
      reorderLevel,
      unitsSold30d: Number.isFinite(sold) && sold >= 0 ? sold : null,
      leadTimeDays: Number.isFinite(lead) && lead > 0 && lead <= 180 ? lead : 7,
    })
  }

  if (out.length === 0) {
    return { ok: false, error: 'No valid rows could be read. Stock and reorder level must be numbers.' }
  }
  const warnings: string[] = []
  if (skipped) warnings.push(`${skipped} row(s) were skipped because of missing or invalid values.`)
  if (!col.leadTimeDays) warnings.push('No lead_time_days column found — assuming 7 days for every product.')
  return { ok: true, rows: out, skipped, warnings }
}

function download(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadSalesCsv(rows: SalesRow[], filename = 'pulse-ai-sample-sales.csv') {
  const csv = Papa.unparse(
    rows.map((r) => ({
      date: r.date,
      product: r.product,
      category: r.category,
      units_sold: r.units,
      unit_price: r.unitPrice,
    })),
  )
  download(filename, csv)
}

export function downloadInventoryCsv(rows: InventoryRow[], filename = 'pulse-ai-sample-inventory.csv') {
  const csv = Papa.unparse(
    rows.map((r) => ({
      product: r.product,
      category: r.category,
      current_stock: r.stock,
      reorder_level: r.reorderLevel,
      units_sold_30d: r.unitsSold30d ?? '',
      lead_time_days: r.leadTimeDays,
    })),
  )
  download(filename, csv)
}
