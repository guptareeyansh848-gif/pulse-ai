import type { Lang } from '@/lib/i18n'
import type { InventoryInsight, SalesRow } from '@/lib/types'

export type AssistantContext = {
  lang: Lang
  sales: SalesRow[]
  inventory: InventoryInsight[]
}

export type AssistantReply = {
  intent: string
  text: string
  bullets?: string[]
}

/**
 * Any answering strategy implements this interface. The rule-based engine ships today; an
 * AI-backed engine (for example an AI SDK route handler receiving a compact data summary)
 * can implement the same contract and be swapped in via `getAssistantEngine`.
 */
export interface AssistantEngine {
  id: 'rule-based' | 'ai'
  answer(question: string, context: AssistantContext): Promise<AssistantReply>
}
