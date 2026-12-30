export type SalesRow = {
  date: string
  product: string
  category: string
  units: number
  unitPrice: number
  revenue: number
}

export type InventoryRow = {
  product: string
  category: string
  stock: number
  reorderLevel: number
  unitsSold30d: number | null
  leadTimeDays: number
}

export type DataSource = 'sample' | 'upload'

export type DateRange = '30d' | '90d' | '180d' | 'all'

export type StockStatus = 'out' | 'low' | 'slow' | 'healthy'

export type InventoryInsight = InventoryRow & {
  resolvedUnitsSold30d: number | null
  salesSource: 'file' | 'sales' | 'none'
  dailyRate: number | null
  daysOfCover: number | null
  status: StockStatus
  suggestedReorder: number
  reorderMethod: 'rate' | 'level' | 'none'
}
