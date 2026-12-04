import { describe, expect, it } from 'vitest'
import {
  sessionRowTitle,
  stripInlineMarkdown
} from '@/components/right-sidebar/ai-vault/session-list/plain-session-text'

describe('stripInlineMarkdown', () => {
  it('drops block markers, emphasis, code, links and images but keeps identifiers', () => {
    const source = [
      '## Fix **the** `parser`',
      '> quoted _note_',
      '- [x] see [docs](https://example.com/a_b_c) and ![logo](x.png)',
      '1. keep snake_case_name and 2*3*4',
      '```ts',
      'const a = 1',
      '```'
    ].join('\n')
    expect(stripInlineMarkdown(source)).toBe(
      'Fix the parser quoted note see docs and logo keep snake_case_name and 2*3*4 const a = 1'
    )
  })

  it('collapses whitespace and newlines into single spaces', () => {
    expect(stripInlineMarkdown('  a \n\n  b\t\tc  ')).toBe('a b c')
  })
})

describe('sessionRowTitle', () => {
  it('returns the plain one-line title', () => {
    expect(sessionRowTitle('**Refactor** the `AiVaultPanel`\nheader')).toBe(
      'Refactor the AiVaultPanel header'
    )
  })

  it('falls back to the trimmed original when stripping leaves nothing', () => {
    expect(sessionRowTitle('  ```  ')).toBe('```')
  })
})
