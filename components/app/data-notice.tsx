'use client'

import { AlertTriangle, CheckCircle2, Info, LoaderCircle } from 'lucide-react'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { latestDate } from '@/lib/analytics'
import { shortDate } from '@/lib/format'

export function DataNotice() {
  const { sales, inventory, syncStatus, syncError } = useBusinessData()
  const { t, lang } = useLanguage()
  const end = latestDate(sales.rows)
  const usingSample = sales.source === 'sample' || inventory.source === 'sample'
  return (
    <div className="rise-in flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">
      <p className="flex items-center gap-2 text-pretty">
        <Info className="size-3.5 shrink-0 text-primary" aria-hidden />
        {usingSample ? t('common.sampleNotice') : t('common.yourData')}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {syncStatus === 'syncing' || syncStatus === 'loading' ? <span className="inline-flex items-center gap-1.5 text-primary"><LoaderCircle className="size-3 animate-spin" /> {syncStatus === 'loading' ? 'Loading cloud data' : 'Syncing to cloud'}</span> : syncStatus === 'error' ? <span role="alert" title={syncError ?? undefined} className="inline-flex max-w-xs items-center gap-1.5 text-destructive"><AlertTriangle className="size-3.5 shrink-0" /> Cloud sync failed</span> : <span className="inline-flex items-center gap-1.5 text-emerald-500"><CheckCircle2 className="size-3.5" /> Cloud data saved</span>}
        {end && <p className="tabular font-mono">{t('common.dataThrough', { date: `${shortDate(end, lang)} ${end.slice(0, 4)}` })}</p>}
      </div>
    </div>
  )
}
