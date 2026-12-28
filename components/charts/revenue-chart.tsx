'use client'

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useLanguage } from '@/components/providers/language-provider'
import type { SeriesPoint } from '@/lib/analytics'
import { formatCompactINR, formatINR, formatNumber, shortDate } from '@/lib/format'

type TooltipProps = {
  active?: boolean
  payload?: { payload: SeriesPoint }[]
}

export function RevenueChart({ data, height = 280 }: { data: SeriesPoint[]; height?: number }) {
  const { lang, t } = useLanguage()

  function ChartTooltip({ active, payload }: TooltipProps) {
    if (!active || !payload?.length) return null
    const p = payload[0].payload
    return (
      <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-xl">
        <p className="text-muted-foreground">{shortDate(p.key, lang)}</p>
        <p className="tabular mt-1 font-mono text-sm text-foreground">{formatINR(p.revenue)}</p>
        <p className="tabular text-muted-foreground">
          {formatNumber(p.units)} {t('common.units').toLowerCase()}
        </p>
      </div>
    )
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="key"
            tickFormatter={(v: string) => shortDate(v, lang)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            tickFormatter={(v: number) => formatCompactINR(v, lang)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={64}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--primary)', strokeOpacity: 0.3 }} />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#revFill)"
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
