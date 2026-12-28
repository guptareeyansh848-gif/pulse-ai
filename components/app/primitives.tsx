import { ArrowDownRight, ArrowUpRight, CircleAlert, CircleCheck, Lightbulb } from 'lucide-react'
import type { Insight } from '@/lib/insights'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle: string
  actions?: React.ReactNode
}) {
  return (
    <div className="rise-in flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{title}</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  hint,
  action,
  children,
  className,
}: {
  title?: string
  hint?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('rise-in flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 md:p-6', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            {title && <h2 className="text-base font-medium text-foreground">{title}</h2>}
            {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function StatCard({
  label,
  value,
  hint,
  change,
  tone = 'default',
  icon,
}: {
  label: string
  value: string
  hint?: string
  change?: number | null
  tone?: 'default' | 'warning'
  icon?: React.ReactNode
}) {
  const up = change != null && change >= 0
  return (
    <div className="rise-in flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {icon && <span className={cn('text-muted-foreground', tone === 'warning' && 'text-warning')}>{icon}</span>}
      </div>
      <p className={cn('tabular font-mono text-2xl font-medium text-foreground md:text-[1.7rem]', tone === 'warning' && 'text-warning')}>
        {value}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {change != null && (
          <span
            className={cn(
              'tabular inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono',
              up ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
            )}
          >
            {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(Math.round(change * 10) / 10)}%
          </span>
        )}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>
    </div>
  )
}

export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {insights.map((ins) => {
        const Icon = ins.tone === 'positive' ? CircleCheck : ins.tone === 'warning' ? CircleAlert : Lightbulb
        return (
          <li key={ins.id} className="flex gap-3 rounded-xl border border-border bg-secondary/40 p-3.5">
            <Icon
              className={cn(
                'mt-0.5 size-4 shrink-0',
                ins.tone === 'positive' && 'text-success',
                ins.tone === 'warning' && 'text-warning',
                ins.tone === 'neutral' && 'text-primary',
              )}
              aria-hidden
            />
            <p className="text-pretty text-sm leading-relaxed text-foreground/90">{ins.text}</p>
          </li>
        )
      })}
    </ul>
  )
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode
  title: string
  body: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">{icon}</span>
      <h2 className="text-base font-medium text-foreground">{title}</h2>
      <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action}
    </div>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-border bg-card p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-8 rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
            value === o.value ? 'bg-secondary text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
