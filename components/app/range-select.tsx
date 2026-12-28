'use client'

import { Segmented } from '@/components/app/primitives'
import { useLanguage } from '@/components/providers/language-provider'
import type { DateRange } from '@/lib/types'

export function RangeSelect({ value, onChange }: { value: DateRange; onChange: (v: DateRange) => void }) {
  const { t } = useLanguage()
  return (
    <Segmented
      label={t('range.label')}
      value={value}
      onChange={onChange}
      options={[
        { value: '30d', label: t('range.30d') },
        { value: '90d', label: t('range.90d') },
        { value: '180d', label: t('range.180d') },
        { value: 'all', label: t('range.all') },
      ]}
    />
  )
}
