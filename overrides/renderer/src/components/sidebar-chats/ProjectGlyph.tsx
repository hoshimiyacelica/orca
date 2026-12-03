import React from 'react'
import { RepoIconGlyph } from '@/components/repo/repo-icon'
import { cn } from '@/lib/class-names'
import { DEFAULT_REPO_BADGE_COLOR } from '@shared/repository/appearance/repo-badge-color'
import type { Repo } from '@shared/repository/repo-types'

export function ProjectGlyph({
  repo,
  className
}: {
  repo: Pick<Repo, 'repoIcon' | 'badgeColor'>
  className?: string
}): React.JSX.Element {
  const tinted =
    repo.repoIcon?.type === 'letters' ||
    (repo.repoIcon?.type === 'lucide' && repo.badgeColor !== DEFAULT_REPO_BADGE_COLOR)
  return (
    <RepoIconGlyph
      repoIcon={repo.repoIcon}
      color={tinted ? repo.badgeColor : undefined}
      className={cn('size-4 text-[14px] text-muted-foreground', className)}
      iconClassName="size-4"
    />
  )
}
