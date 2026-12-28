'use client'

import { useLanguage } from '@/components/providers/language-provider'
import type { Lang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const OPTIONS: { value: Lang; label: string; full: string }[] = [
  { value: 'en', label: 'EN', full: 'English' },
  { value: 'hi', label: 'हिं', full: 'हिंदी' },
]

export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang, t } = useLanguage()
  return (
    <div
      role="radiogroup"
      aria-label={t('common.language')}
      className={cn('inline-flex items-center rounded-full border border-border bg-secondary/60 p-0.5', className)}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={lang === o.value}
          aria-label={o.full}
          onClick={() => setLang(o.value)}
          className={cn(
            'h-7 min-w-10 rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
            lang === o.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
