import type { Metadata } from 'next'
import { InventoryView } from '@/components/inventory/inventory-view'

export const metadata: Metadata = { title: 'Inventory Intelligence' }

export default function InventoryPage() {
  return <InventoryView />
}
