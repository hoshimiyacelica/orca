import type { TuiAgent } from '@shared/agent-launch/catalog/tui-agent'
import type { ProviderRateLimits } from '@shared/agent-usage/rate-limits/rate-limit-types'

export type ModelVendorGlyphId =
  | 'anthropic'
  | 'openai'
  | 'gemini'
  | 'xai'
  | 'deepseek'
  | 'kimi'
  | 'minimax'
  | 'cursor'
  | 'opencode'
  | 'pi'
  | 'droid'
  | 'antigravity'
  | 'muse'
  | 'zcode'
  | 'generic'

type ModelFamilyRule = Readonly<{ glyph: ModelVendorGlyphId; pattern: RegExp }>

const BEDROCK_REGION_PREFIX = /^(?:us|eu|apac|jp|au|ca|global|us-gov)\./

const MODEL_FAMILY_RULES: readonly ModelFamilyRule[] = [
  {
    glyph: 'anthropic',
    pattern: /^(?:claude|anthropic|opus|sonnet|haiku|opusplan)(?:$|[-_.:@[\s])/
  },
  {
    glyph: 'openai',
    pattern: /^(?:(?:gpt|codex|chatgpt|openai)(?:$|[-_.:@\s\d])|o[134](?:$|[-_.:@\s]))/
  },
  { glyph: 'gemini', pattern: /^(?:gemini|google)(?:$|[-_.:@\s])/ },
  { glyph: 'xai', pattern: /^(?:grok|xai)(?:$|[-_.:@\s])/ },
  { glyph: 'deepseek', pattern: /^deepseek(?:$|[-_.:@\s])/ },
  { glyph: 'kimi', pattern: /^(?:kimi|moonshot)(?:$|[-_.:@\s])/ },
  { glyph: 'minimax', pattern: /^minimax(?:$|[-_.:@\s])/ },
  { glyph: 'zcode', pattern: /^(?:glm|zai|z-ai|zhipu)(?:$|[-_.:@\s\d])/ }
]

const AGENT_GLYPHS: Readonly<Partial<Record<TuiAgent, ModelVendorGlyphId>>> = {
  claude: 'anthropic',
  'claude-agent-teams': 'anthropic',
  openclaude: 'anthropic',
  codex: 'openai',
  cursor: 'cursor',
  opencode: 'opencode',
  opencode2: 'opencode',
  pi: 'pi',
  droid: 'droid',
  antigravity: 'antigravity',
  muse: 'muse',
  zcode: 'zcode',
  grok: 'xai',
  kimi: 'kimi',
  dsh: 'deepseek',
  reasonix: 'deepseek'
}

const USAGE_PROVIDER_GLYPHS: Readonly<Record<ProviderRateLimits['provider'], ModelVendorGlyphId>> =
  {
    claude: 'anthropic',
    codex: 'openai',
    'opencode-go': 'opencode',
    kimi: 'kimi',
    minimax: 'minimax',
    grok: 'xai',
    antigravity: 'antigravity',
    cursor: 'cursor',
    copilot: 'generic',
    zcode: 'zcode',
    muse: 'muse',
    deepseek: 'deepseek',
    gemini: 'gemini'
  }

function familyOfModelSegment(segment: string): ModelVendorGlyphId | null {
  return MODEL_FAMILY_RULES.find((rule) => rule.pattern.test(segment))?.glyph ?? null
}

function familyOfModelId(modelId: string): ModelVendorGlyphId | null {
  const segments = modelId
    .trim()
    .toLowerCase()
    .split('/')
    .map((segment) => segment.replace(BEDROCK_REGION_PREFIX, ''))
    .toReversed()
  for (const segment of segments) {
    const family = familyOfModelSegment(segment)
    if (family) {
      return family
    }
  }
  return null
}

export function resolveModelVendorGlyph(
  agent: TuiAgent | null | undefined,
  modelId?: string | null
): ModelVendorGlyphId {
  return (
    (modelId ? familyOfModelId(modelId) : null) ?? (agent ? AGENT_GLYPHS[agent] : null) ?? 'generic'
  )
}

export function resolveUsageProviderGlyph(
  provider: ProviderRateLimits['provider']
): ModelVendorGlyphId {
  return USAGE_PROVIDER_GLYPHS[provider]
}
