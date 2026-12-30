import { ruleBasedEngine } from './rule-based'
import type { AssistantEngine } from './types'

export type { AssistantContext, AssistantEngine, AssistantReply } from './types'

/** Single switch point for future AI-backed engines. */
export function getAssistantEngine(): AssistantEngine {
  return ruleBasedEngine
}
