import React, { useId, useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { getRepoLucideIcon } from '@/components/repo/repo-icon'
import { RepoMark } from '@/components/repo/RepoMark'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import type { Repo } from '@shared/repository/repo-types'
import { getRepoExecutionHostId } from '@shared/execution-host/execution-host'
import {
  draftFromRepo,
  projectFolderName,
  toRepoUpdate,
  type ProjectEditDraft
} from '@/components/project-edit/project-edit-draft'
import {
  ProjectAppearancePicker,
  ProjectEmojiGlyph,
  projectIconTint,
  type ProjectAppearance
} from '@/components/project-edit/ProjectAppearancePicker'
import '@/i18n/ja-overrides-catalog'

function ProjectEditGlyph({
  repo,
  draft
}: {
  repo: Repo
  draft: ProjectEditDraft
}): React.JSX.Element {
  switch (draft.icon.type) {
    case 'lucide':
      return React.createElement(getRepoLucideIcon(draft.icon.name), {
        className: 'size-4',
        style: projectIconTint(draft.badgeColor)
      })
    case 'emoji':
      return <ProjectEmojiGlyph emoji={draft.icon.emoji} className="size-4" />
    case 'keep':
      return <RepoMark repo={repo} size="md" />
  }
}

export default function EditProjectDialog({
  repo,
  onClose
}: {
  repo: Repo
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const updateRepo = useAppStore((state) => state.updateRepo)
  const [draft, setDraft] = useState<ProjectEditDraft>(() => draftFromRepo(repo))
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const nameInputId = useId()

  const save = async (): Promise<void> => {
    if (saving) {
      return
    }
    setSaving(true)
    setError(null)
    const saved = await updateRepo(repo.id, toRepoUpdate(repo, draft), {
      hostId: getRepoExecutionHostId(repo)
    })
    if (!saved) {
      setError(t('overrides.projectEdit.saveFailed', 'Could not save the project.'))
      setSaving(false)
      return
    }
    onClose()
  }

  const changeAppearance = (next: ProjectAppearance): void => {
    setDraft((current) => ({ ...current, ...next }))
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        busy={saving}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          nameInputRef.current?.focus()
          nameInputRef.current?.select()
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-sm">
            {t('overrides.projectEdit.title', 'Edit project')}
          </DialogTitle>
        </DialogHeader>
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void save()
            }}
          >
            <PopoverAnchor asChild>
              <div className="flex h-8 w-full items-stretch overflow-hidden rounded-md border border-input bg-secondary has-[input:focus-visible]:ring-1 has-[input:focus-visible]:ring-ring">
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={t('overrides.projectEdit.chooseIcon', 'Choose icon')}
                    className="flex w-10 shrink-0 cursor-pointer items-center justify-center border-r border-input text-muted-foreground outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/6 data-[state=open]:bg-foreground/6"
                  >
                    <span className="flex size-4 items-center justify-center">
                      <ProjectEditGlyph repo={repo} draft={draft} />
                    </span>
                  </button>
                </PopoverTrigger>
                <Input
                  id={nameInputId}
                  ref={nameInputRef}
                  surface="embedded"
                  className="h-full px-3"
                  aria-label={t('overrides.projectEdit.projectName', 'Project name')}
                  value={draft.displayName}
                  placeholder={projectFolderName(repo.path)}
                  onChange={(event) => {
                    const displayName = event.target.value
                    setDraft((current) => ({ ...current, displayName }))
                  }}
                />
              </div>
            </PopoverAnchor>
          </form>
          <PopoverContent
            align="start"
            side="bottom"
            sideOffset={8}
            className="w-90 p-3"
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              searchInputRef.current?.focus()
            }}
          >
            <ProjectAppearancePicker
              value={draft}
              searchInputRef={searchInputRef}
              onChange={changeAppearance}
              onEmojiPicked={() => setPickerOpen(false)}
            />
          </PopoverContent>
        </Popover>
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onClose}>
            {t('auto.components.sidebar.ProjectGroupNameDialog.d99a034073', 'Cancel')}
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={() => void save()}>
            {t('auto.components.GitHubItemDialog.9df4e74bdf', 'Save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
