'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { analyseInventory } from '@/lib/analytics'
import { SAMPLE_INVENTORY, SAMPLE_SALES } from '@/lib/sample-data'
import type { DataSource, InventoryInsight, InventoryRow, SalesRow } from '@/lib/types'

type Dataset<T> = { rows: T[]; source: DataSource; fileName: string | null }

type DataContextValue = {
  sales: Dataset<SalesRow>
  inventory: Dataset<InventoryRow>
  inventoryInsights: InventoryInsight[]
  setSales: (rows: SalesRow[], fileName: string) => void
  setInventory: (rows: InventoryRow[], fileName: string) => void
  resetSales: () => void
  resetInventory: () => void
}

const DataContext = createContext<DataContextValue | null>(null)

const sampleSales: Dataset<SalesRow> = { rows: SAMPLE_SALES, source: 'sample', fileName: null }
const sampleInventory: Dataset<InventoryRow> = { rows: SAMPLE_INVENTORY, source: 'sample', fileName: null }

/** Uploaded data is held in memory for this browser session only; nothing is sent to a server. */
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [sales, setSalesState] = useState(sampleSales)
  const [inventory, setInventoryState] = useState(sampleInventory)

  const setSales = useCallback((rows: SalesRow[], fileName: string) => {
    setSalesState({ rows, source: 'upload', fileName })
  }, [])
  const setInventory = useCallback((rows: InventoryRow[], fileName: string) => {
    setInventoryState({ rows, source: 'upload', fileName })
  }, [])
  const resetSales = useCallback(() => setSalesState(sampleSales), [])
  const resetInventory = useCallback(() => setInventoryState(sampleInventory), [])

  const inventoryInsights = useMemo(() => analyseInventory(inventory.rows, sales.rows), [inventory.rows, sales.rows])

  const value = useMemo(
    () => ({ sales, inventory, inventoryInsights, setSales, setInventory, resetSales, resetInventory }),
    [sales, inventory, inventoryInsights, setSales, setInventory, resetSales, resetInventory],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useBusinessData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useBusinessData must be used inside DataProvider')
  return ctx
}
