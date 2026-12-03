import type { Repo } from '@shared/repository/repo-types'
import { sanitizeRepoIcon, type RepoIcon } from '@shared/repository/appearance/repo-icon'
import {
  DEFAULT_REPO_BADGE_COLOR,
  REPO_COLORS,
  normalizeRepoBadgeColor
} from '@shared/repository/appearance/repo-badge-color'
import type { RepoUpdate } from '@/store/repos/repo-state'

export type ProjectBadgeColor = (typeof REPO_COLORS)[number]

export type ProjectEditIcon =
  | Extract<RepoIcon, { type: 'lucide' } | { type: 'emoji' }>
  | Readonly<{ type: 'keep' }>

export type ProjectEditDraft = Readonly<{
  displayName: string
  icon: ProjectEditIcon
  badgeColor: ProjectBadgeColor
}>

export function projectFolderName(path: string): string {
  const segments = path.split(/[\\/]+/).filter(Boolean)
  return segments.at(-1) ?? path
}

function toProjectBadgeColor(value: unknown): ProjectBadgeColor {
  const normalized = normalizeRepoBadgeColor(value)
  return REPO_COLORS.find((color) => color === normalized) ?? DEFAULT_REPO_BADGE_COLOR
}

function toProjectEditIcon(repoIcon: RepoIcon | null | undefined): ProjectEditIcon {
  return repoIcon?.type === 'lucide' || repoIcon?.type === 'emoji' ? repoIcon : { type: 'keep' }
}

export function draftFromRepo(repo: Repo): ProjectEditDraft {
  return {
    displayName: repo.displayName,
    icon: toProjectEditIcon(repo.repoIcon),
    badgeColor: toProjectBadgeColor(repo.badgeColor)
  }
}

export function toRepoUpdate(repo: Repo, draft: ProjectEditDraft): RepoUpdate {
  const displayName = draft.displayName.trim() || projectFolderName(repo.path)
  switch (draft.icon.type) {
    case 'lucide':
      return { displayName, repoIcon: draft.icon, badgeColor: draft.badgeColor }
    case 'emoji':
      return { displayName, repoIcon: draft.icon }
    case 'keep':
      return { displayName }
  }
}

export function matchesSearchQuery(query: string, ...fields: readonly string[]): boolean {
  const queryWords = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (queryWords.length === 0) {
    return true
  }
  const words = fields.join(' ').toLowerCase().split(/\s+/)
  return queryWords.every((queryWord) => words.some((word) => word.startsWith(queryWord)))
}

const EMOJI_PATTERN = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u{20E3}/u
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function firstStorableEmoji(value: string): string | null {
  for (const { segment } of graphemeSegmenter.segment(value)) {
    if (EMOJI_PATTERN.test(segment)) {
      return sanitizeRepoIcon({ type: 'emoji', emoji: segment }) ? segment : null
    }
  }
  return null
}
