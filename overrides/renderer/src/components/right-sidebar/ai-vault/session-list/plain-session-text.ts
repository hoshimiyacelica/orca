import type { AiVaultSession } from '@shared/ai-vault/contracts/ai-vault-types'
import { latestSessionConversationTurn } from '@shared/ai-vault/session-display/ai-vault-session-display'

const SUMMARY_MAX_LENGTH = 240

const CODE_FENCE_LINE = /^\s*(?:```|~~~).*$/
const BLOCK_MARKERS = /^\s{0,3}(?:(?:#{1,6}|>|[-*+]|\d{1,9}[.)])\s+(?:\[[ xX]\]\s+)?)+/

const INLINE_RULES: readonly (readonly [RegExp, string])[] = [
  [/!\[([^\]]*)\]\([^)]*\)/g, '$1'],
  [/\[([^\]]+)\]\([^)]*\)/g, '$1'],
  [/<(https?:\/\/[^>\s]+)>/g, '$1'],
  [/(`+)([^`]+?)\1/g, '$2'],
  [/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '$1'],
  [/(?<!\w)__(?=\S)(.+?)(?<=\S)__(?!\w)/g, '$1'],
  [/~~(?=\S)(.+?)(?<=\S)~~/g, '$1'],
  [/(?<![\w*])\*(?=[^\s*])([^*]+?)(?<=[^\s*])\*(?![\w*])/g, '$1'],
  [/(?<!\w)_(?=[^\s_])([^_]+?)(?<=[^\s_])_(?!\w)/g, '$1']
]

export function stripInlineMarkdown(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line) => !CODE_FENCE_LINE.test(line))
    .map((line) => line.replace(BLOCK_MARKERS, ''))
    .map((line) =>
      INLINE_RULES.reduce((current, [pattern, to]) => current.replace(pattern, to), line)
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function sessionSummaryText(session: AiVaultSession): string | null {
  const turn = latestSessionConversationTurn(session)
  const plain = turn ? stripInlineMarkdown(turn.text) : ''
  if (!plain) {
    return null
  }
  return plain.length > SUMMARY_MAX_LENGTH ? `${plain.slice(0, SUMMARY_MAX_LENGTH - 1)}…` : plain
}

export function sessionRowTitle(title: string): string {
  return stripInlineMarkdown(title) || title.trim()
}
