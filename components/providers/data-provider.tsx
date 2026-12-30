'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { analyseInventory } from '@/lib/analytics'
import { SAMPLE_INVENTORY, SAMPLE_SALES } from '@/lib/sample-data'
import { useAuth } from '@/components/providers/auth-provider'
import { createSupabaseBrowserClient } from '@/lib/supabase'
import type { DataSource, InventoryInsight, InventoryRow, SalesRow } from '@/lib/types'

type Dataset<T> = { rows: T[]; source: DataSource; fileName: string | null }
type SyncStatus = 'loading' | 'saved' | 'syncing' | 'error'
type DataContextValue = {
  sales: Dataset<SalesRow>; inventory: Dataset<InventoryRow>; inventoryInsights: InventoryInsight[]
  syncStatus: SyncStatus; syncError: string | null
  setSales: (rows: SalesRow[], fileName: string) => void; setInventory: (rows: InventoryRow[], fileName: string) => void
  resetSales: () => void; resetInventory: () => void
}
const DataContext = createContext<DataContextValue | null>(null)
const sampleSales: Dataset<SalesRow> = { rows: SAMPLE_SALES, source: 'sample', fileName: null }
const sampleInventory: Dataset<InventoryRow> = { rows: SAMPLE_INVENTORY, source: 'sample', fileName: null }

/** Supabase is the source of truth after authentication; sample data is only a fallback for empty tables. */
export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, configured } = useAuth()
  const [sales, setSalesState] = useState<Dataset<SalesRow>>(sampleSales)
  const [inventory, setInventoryState] = useState<Dataset<InventoryRow>>(sampleInventory)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading')
  const [syncError, setSyncError] = useState<string | null>(null)
  const activeUser = user?.id ?? null
  const loadToken = useRef(0)

  useEffect(() => {
    if (authLoading) return
    if (!configured || !user) {
      setSalesState(sampleSales); setInventoryState(sampleInventory)
      setLoadedFor(null); setSyncStatus('saved'); setSyncError(null)
      return
    }

    const token = ++loadToken.current
    setLoadedFor(null); setSyncStatus('loading'); setSyncError(null)
    const load = async () => {
      try {
        const supabase = createSupabaseBrowserClient()
        const [salesResult, inventoryResult] = await Promise.all([
          supabase.from('sales_rows').select('sale_date, product, category, units, unit_price, revenue').eq('user_id', user.id).order('sale_date', { ascending: true }),
          supabase.from('inventory_items').select('product, category, stock, reorder_level, units_sold_30d, lead_time_days').eq('user_id', user.id).order('product', { ascending: true }),
        ])
        if (salesResult.error) throw salesResult.error
        if (inventoryResult.error) throw inventoryResult.error
        if (token !== loadToken.current) return
        const salesRows: SalesRow[] = (salesResult.data ?? []).map((r: any) => ({
          date: r.sale_date, product: r.product, category: r.category, units: Number(r.units), unitPrice: Number(r.unit_price), revenue: Number(r.revenue),
        }))
        const inventoryRows: InventoryRow[] = (inventoryResult.data ?? []).map((r: any) => ({
          product: r.product, category: r.category, stock: Number(r.stock), reorderLevel: Number(r.reorder_level),
          unitsSold30d: r.units_sold_30d == null ? null : Number(r.units_sold_30d), leadTimeDays: Number(r.lead_time_days),
        }))
        setSalesState(salesRows.length ? { rows: salesRows, source: 'upload', fileName: 'Cloud data' } : sampleSales)
        setInventoryState(inventoryRows.length ? { rows: inventoryRows, source: 'upload', fileName: 'Cloud data' } : sampleInventory)
        setLoadedFor(user.id)
        setSyncStatus('saved')
      } catch (error) {
        if (token !== loadToken.current) return
        setSyncError(error instanceof Error ? error.message : 'Could not load cloud data.')
        setSyncStatus('error')
        // Keep the workspace usable with sample data, but do not overwrite cloud data on a failed read.
      }
    }
    void load()
    return () => { loadToken.current++ }
  }, [authLoading, configured, user])

  useEffect(() => {
    if (!activeUser || loadedFor !== activeUser) return
    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing'); setSyncError(null)
      try {
        const supabase = createSupabaseBrowserClient()
        // Each RPC replaces one dataset inside a single database transaction.
        // Persist the visible dataset regardless of whether it is a user CSV or
        // the built-in demo. This seeds empty accounts with demo rows, so the
        // sample workspace survives refreshes and can be inspected in Supabase.
        const salesPayload = sales.rows.map((r) => ({
          sale_date: r.date, product: r.product, category: r.category, units: r.units, unit_price: r.unitPrice, revenue: r.revenue,
        }))
        const inventoryPayload = inventory.rows.map((r) => ({
          product: r.product, category: r.category, stock: r.stock, reorder_level: r.reorderLevel,
          units_sold_30d: r.unitsSold30d, lead_time_days: r.leadTimeDays,
        }))
        const [salesSave, inventorySave] = await Promise.all([
          supabase.rpc('replace_sales_rows', { p_rows: salesPayload }),
          supabase.rpc('replace_inventory_items', { p_rows: inventoryPayload }),
        ])
        if (salesSave.error) throw salesSave.error
        if (inventorySave.error) throw inventorySave.error
        setSyncStatus('saved')
      } catch (error) {
        setSyncError(error instanceof Error ? error.message : 'Could not save cloud data.')
        setSyncStatus('error')
      }
    }, 900)
    return () => window.clearTimeout(timer)
  }, [activeUser, loadedFor, sales, inventory])

  const setSales = useCallback((rows: SalesRow[], fileName: string) => setSalesState({ rows, source: 'upload', fileName }), [])
  const setInventory = useCallback((rows: InventoryRow[], fileName: string) => setInventoryState({ rows, source: 'upload', fileName }), [])
  const resetSales = useCallback(() => setSalesState(sampleSales), [])
  const resetInventory = useCallback(() => setInventoryState(sampleInventory), [])
  const inventoryInsights = useMemo(() => analyseInventory(inventory.rows, sales.rows), [inventory.rows, sales.rows])
  const value = useMemo(() => ({ sales, inventory, inventoryInsights, syncStatus, syncError, setSales, setInventory, resetSales, resetInventory }), [sales, inventory, inventoryInsights, syncStatus, syncError, setSales, setInventory, resetSales, resetInventory])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
export function useBusinessData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useBusinessData must be used inside DataProvider')
  return ctx
}
