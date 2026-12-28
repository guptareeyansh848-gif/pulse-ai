'use client'

import { ArrowUp, Cpu, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/app/primitives'
import { LogoMark } from '@/components/brand/logo'
import { useBusinessData } from '@/components/providers/data-provider'
import { useLanguage } from '@/components/providers/language-provider'
import { type AssistantReply, getAssistantEngine } from '@/lib/assistant'
import { cn } from '@/lib/utils'

type Message = { id: number; role: 'user' | 'assistant'; text: string; bullets?: string[] }

export function AssistantView() {
  const { t, lang } = useLanguage()
  const { sales, inventoryInsights } = useBusinessData()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const nextId = useRef(1)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, pending])

  async function ask(question: string) {
    const q = question.trim()
    if (!q || pending) return
    setInput('')
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: q }])
    setPending(true)
    let reply: AssistantReply
    try {
      reply = await getAssistantEngine().answer(q, { lang, sales: sales.rows, inventory: inventoryInsights })
    } catch {
      reply = { intent: 'error', text: 'Something went wrong while calculating the answer. Please try again.' }
    }
    setMessages((m) => [...m, { id: nextId.current++, role: 'assistant', text: reply.text, bullets: reply.bullets }])
    setPending(false)
  }

  const suggestions = [t('ai.q1'), t('ai.q2'), t('ai.q3'), t('ai.q4')]

  return (
    <>
      <PageHeader
        title={t('ai.title')}
        subtitle={t('ai.subtitle')}
        actions={
          messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-foreground hover:bg-secondary"
            >
              <Trash2 className="size-3.5" aria-hidden />
              {t('ai.clear')}
            </button>
          )
        }
      />

      <div className="rise-in flex items-start gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3">
        <Cpu className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">{t('ai.mode')}.</span> {t('ai.modeHint')}{' '}
          {t('ai.basedOn', { sales: sales.rows.length.toLocaleString('en-IN'), inv: inventoryInsights.length })}
        </p>
      </div>

      <section className="rise-in flex min-h-[60dvh] flex-col rounded-2xl border border-border bg-card">
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5 md:p-6" aria-live="polite">
          <Bubble role="assistant" text={t('ai.welcome')} label={t('ai.assistant')} />
          {messages.map((m) => (
            <Bubble key={m.id} role={m.role} text={m.text} bullets={m.bullets} label={m.role === 'user' ? t('ai.you') : t('ai.assistant')} />
          ))}
          {pending && (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <LogoMark className="size-7 animate-pulse" />
              {t('ai.thinking')}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="flex flex-col gap-3 border-t border-border p-4 md:p-5">
          {messages.length === 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('ai.suggested')}</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="rounded-full border border-border bg-secondary/50 px-3 py-1.5 text-left text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-secondary"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              ask(input)
            }}
            className="flex items-end gap-2 rounded-xl border border-border bg-input p-2 focus-within:border-primary/60"
          >
            <label htmlFor="ai-input" className="sr-only">
              {t('ai.placeholder')}
            </label>
            <textarea
              id="ai-input"
              rows={1}
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return
                  e.preventDefault()
                  ask(input)
                }
              }}
              placeholder={t('ai.placeholder')}
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || pending}
              aria-label={t('ai.send')}
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
            >
              <ArrowUp className="size-4" />
            </button>
          </form>
        </div>
      </section>
    </>
  )
}

function Bubble({ role, text, bullets, label }: { role: 'user' | 'assistant'; text: string; bullets?: string[]; label: string }) {
  const isUser = role === 'user'
  return (
    <div className={cn('flex gap-3', isUser && 'flex-row-reverse')}>
      {isUser ? (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs text-foreground" aria-hidden>
          {label.slice(0, 1)}
        </span>
      ) : (
        <LogoMark className="size-7 shrink-0" />
      )}
      <div className={cn('flex max-w-[85%] flex-col gap-1', isUser && 'items-end')}>
        <span className="sr-only">{label}:</span>
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed',
            isUser ? 'rounded-tr-sm bg-primary text-primary-foreground' : 'rounded-tl-sm bg-secondary text-foreground',
          )}
        >
          <p className="text-pretty whitespace-pre-line">{text}</p>
          {bullets && bullets.length > 0 && (
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-4 text-foreground/90">
              {bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
