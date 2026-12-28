'use client'

import { Info } from 'lucide-react'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { latestDate } from '@/lib/analytics'
import { shortDate } from '@/lib/format'

export function DataNotice() {
  const { sales, inventory } = useBusinessData()
  const { t, lang } = useLanguage()
  const end = latestDate(sales.rows)
  const usingSample = sales.source === 'sample' || inventory.source === 'sample'
  return (
    <div className="rise-in flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">
      <p className="flex items-center gap-2 text-pretty">
        <Info className="size-3.5 shrink-0 text-primary" aria-hidden />
        {usingSample ? t('common.sampleNotice') : t('common.yourData')}
      </p>
      {end && <p className="tabular font-mono">{t('common.dataThrough', { date: `${shortDate(end, lang)} ${end.slice(0, 4)}` })}</p>}
    </div>
  )
}
