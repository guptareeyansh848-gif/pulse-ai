'use client'

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useLanguage } from '@/components/providers/language-provider'
import type { SeriesPoint } from '@/lib/analytics'
import { formatCompactINR, formatINR, formatNumber, monthLabel } from '@/lib/format'

type TooltipProps = {
  active?: boolean
  payload?: { payload: SeriesPoint }[]
}

export function MonthlyChart({ data }: { data: SeriesPoint[] }) {
  const { lang, t } = useLanguage()

  function ChartTooltip({ active, payload }: TooltipProps) {
    if (!active || !payload?.length) return null
    const p = payload[0].payload
    return (
      <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-xl">
        <p className="text-muted-foreground">{monthLabel(p.key, lang)}</p>
        <p className="tabular mt-1 font-mono text-sm text-foreground">{formatINR(p.revenue)}</p>
        <p className="tabular text-accent">
          {formatNumber(p.units)} {t('common.units').toLowerCase()}
        </p>
      </div>
    )
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="key"
            tickFormatter={(v: string) => monthLabel(v, lang)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="rev"
            tickFormatter={(v: number) => formatCompactINR(v, lang)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={64}
          />
          <YAxis
            yAxisId="units"
            orientation="right"
            tickFormatter={(v: number) => formatNumber(v)}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--primary)', fillOpacity: 0.06 }} />
          <Bar yAxisId="rev" dataKey="revenue" fill="var(--chart-1)" fillOpacity={0.85} radius={[6, 6, 0, 0]} maxBarSize={44} />
          <Line yAxisId="units" type="monotone" dataKey="units" stroke="var(--chart-2)" strokeWidth={2} dot={{ r: 3, fill: 'var(--chart-2)' }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
