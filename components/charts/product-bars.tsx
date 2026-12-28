import type { ProductStat } from '@/lib/analytics'
import { formatINR, formatNumber, formatPercent } from '@/lib/format'

export function ProductBars({ items, unitsLabel }: { items: ProductStat[]; unitsLabel: string }) {
  const max = Math.max(...items.map((i) => i.revenue), 1)
  return (
    <ol className="flex flex-col gap-4">
      {items.map((item, idx) => (
        <li key={item.product} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="tabular font-mono text-xs text-muted-foreground">{idx + 1}</span>
              <span className="truncate text-foreground">{item.product}</span>
            </span>
            <span className="tabular shrink-0 font-mono text-foreground">{formatINR(item.revenue)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-700"
              style={{ width: `${(item.revenue / max) * 100}%`, opacity: 1 - idx * 0.1 }}
            />
          </div>
          <p className="tabular text-xs text-muted-foreground">
            {formatNumber(item.units)} {unitsLabel} · {formatPercent(item.share)}
          </p>
        </li>
      ))}
    </ol>
  )
}
