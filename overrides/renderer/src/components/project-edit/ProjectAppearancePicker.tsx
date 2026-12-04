import React, { useId, useMemo, useState, type KeyboardEvent, type RefObject } from 'react'
import { cn } from '@/lib/class-names'
import { Input } from '@/components/ui/input'
import { toggleVariants } from '@/components/ui/toggle'
import { getRepoLucideIconOptions } from '@/components/repo/repo-icon'
import { useTranslate } from '@/i18n/use-translate'
import {
  DEFAULT_REPO_BADGE_COLOR,
  REPO_COLORS
} from '@shared/repository/appearance/repo-badge-color'
import {
  firstStorableEmoji,
  matchesSearchQuery,
  type ProjectBadgeColor,
  type ProjectEditDraft
} from '@/components/project-edit/project-edit-draft'
import { PROJECT_EMOJI_OPTIONS } from '@/components/project-edit/project-emoji-options'
import { handleRadioGridKeyDown } from '@/components/project-edit/radio-grid-keyboard'

const PICKER_TABS = ['emoji', 'icons'] as const
type PickerTab = (typeof PICKER_TABS)[number]

const GRID_COLUMNS = 8

const CELL_CLASS =
  'flex aspect-square cursor-pointer items-center justify-center rounded-lg outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-1 focus-visible:ring-ring'
const SELECTED_CELL_CLASS = 'bg-foreground/10 hover:bg-foreground/10'

const COLOR_LABELS: Readonly<Record<ProjectBadgeColor, { key: string; english: string }>> = {
  '#737373': { key: 'overrides.projectEdit.color.default', english: 'Default color' },
  '#ef4444': { key: 'overrides.projectEdit.color.red', english: 'Red' },
  '#f97316': { key: 'overrides.projectEdit.color.orange', english: 'Orange' },
  '#eab308': { key: 'overrides.projectEdit.color.yellow', english: 'Yellow' },
  '#22c55e': { key: 'overrides.projectEdit.color.green', english: 'Green' },
  '#14b8a6': { key: 'overrides.projectEdit.color.teal', english: 'Teal' },
  '#8b5cf6': { key: 'overrides.projectEdit.color.purple', english: 'Purple' },
  '#ec4899': { key: 'overrides.projectEdit.color.pink', english: 'Pink' }
}

export type ProjectAppearance = Pick<ProjectEditDraft, 'icon' | 'badgeColor'>

export function ProjectEmojiGlyph({
  emoji,
  className
}: {
  emoji: string
  className?: string
}): React.JSX.Element {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={cn('shrink-0 overflow-visible', className)}>
      <text x="10" y="10.5" dominantBaseline="central" textAnchor="middle" fontSize="19">
        {emoji}
      </text>
    </svg>
  )
}

export function projectIconTint(color: ProjectBadgeColor): React.CSSProperties | undefined {
  return color === DEFAULT_REPO_BADGE_COLOR ? undefined : { color }
}

export function ProjectAppearancePicker({
  value,
  searchInputRef,
  onChange,
  onEmojiPicked
}: {
  value: ProjectAppearance
  searchInputRef: RefObject<HTMLInputElement | null>
  onChange: (next: ProjectAppearance) => void
  onEmojiPicked: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [tab, setTab] = useState<PickerTab>(value.icon.type === 'emoji' ? 'emoji' : 'icons')
  const [query, setQuery] = useState('')
  const fieldId = useId()
  const trimmedQuery = query.trim()

  const selectedIcon = value.icon.type === 'lucide' ? value.icon.name : null
  const selectedEmoji = value.icon.type === 'emoji' ? value.icon.emoji : null

  const iconOptions = getRepoLucideIconOptions()
  const icons = useMemo(
    () =>
      iconOptions.filter((option) =>
        matchesSearchQuery(trimmedQuery, option.label, option.englishLabel, option.keywords)
      ),
    [iconOptions, trimmedQuery]
  )
  const emoji = useMemo(() => {
    const matches = PROJECT_EMOJI_OPTIONS.filter(
      (option) => option.emoji === trimmedQuery || matchesSearchQuery(trimmedQuery, option.keywords)
    ).map((option) => option.emoji)
    const typed = firstStorableEmoji(trimmedQuery)
    return typed && !matches.includes(typed) ? [typed, ...matches] : matches
  }, [trimmedQuery])

  const selectedIconListed = icons.some((option) => option.name === selectedIcon)
  const selectedEmojiListed = selectedEmoji !== null && emoji.includes(selectedEmoji)
  const searchLabel =
    tab === 'emoji'
      ? t('auto.components.settings.RepositoryIconPicker.searchEmojiPlaceholder', 'Search emoji')
      : t('overrides.projectEdit.searchIcons', 'Search icons')

  const selectTab = (next: PickerTab): void => {
    setTab(next)
    setQuery('')
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const index = PICKER_TABS.indexOf(tab)
    const nextIndexByKey: Readonly<Record<string, number>> = {
      ArrowLeft: (index - 1 + PICKER_TABS.length) % PICKER_TABS.length,
      ArrowRight: (index + 1) % PICKER_TABS.length,
      Home: 0,
      End: PICKER_TABS.length - 1
    }
    const nextIndex = nextIndexByKey[event.key]
    const next = nextIndex === undefined ? undefined : PICKER_TABS[nextIndex]
    if (!next) {
      return
    }
    event.preventDefault()
    selectTab(next)
    event.currentTarget.querySelector<HTMLElement>(`[data-picker-tab="${next}"]`)?.focus()
  }

  const tint = projectIconTint(value.badgeColor)

  return (
    <div className="flex w-full flex-col gap-3">
      <div
        role="tablist"
        aria-label={t('overrides.projectEdit.iconType', 'Project icon type')}
        onKeyDown={handleTabKeyDown}
        className="flex gap-1"
      >
        {PICKER_TABS.map((option) => {
          const active = tab === option
          return (
            <button
              key={option}
              type="button"
              role="tab"
              id={`${fieldId}-${option}-tab`}
              aria-selected={active}
              aria-controls={`${fieldId}-panel`}
              data-picker-tab={option}
              data-state={active ? 'on' : 'off'}
              tabIndex={active ? 0 : -1}
              onClick={() => {
                selectTab(option)
                searchInputRef.current?.focus()
              }}
              className={cn(
                toggleVariants({ variant: 'segmented', size: 'xs' }),
                'rounded-full px-3 font-normal'
              )}
            >
              {option === 'emoji'
                ? t('auto.components.settings.RepositoryIconPicker.c490787d24', 'Emoji')
                : t('auto.components.settings.PluginFilterPopover.icons', 'Icons')}
            </button>
          )
        })}
      </div>

      <div
        id={`${fieldId}-panel`}
        role="tabpanel"
        aria-labelledby={`${fieldId}-${tab}-tab`}
        className="flex flex-col gap-3"
      >
        <Input
          ref={searchInputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
        />

        {tab === 'icons' ? (
          <div
            role="radiogroup"
            aria-label={t('auto.components.settings.RepositoryIconPicker.642dc29c6d', 'Color')}
            onKeyDown={(event) => handleRadioGridKeyDown(event, '[data-project-color]')}
            className="grid grid-cols-8 gap-1"
          >
            {REPO_COLORS.map((color) => {
              const selected = value.badgeColor === color
              const label = COLOR_LABELS[color]
              return (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  data-project-color=""
                  aria-checked={selected}
                  aria-label={t(label.key, label.english)}
                  title={t(label.key, label.english)}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => onChange({ icon: value.icon, badgeColor: color })}
                  className={cn(CELL_CLASS, 'rounded-full', selected && SELECTED_CELL_CLASS)}
                >
                  <span
                    aria-hidden
                    className="size-5 rounded-full bg-muted-foreground"
                    style={color === DEFAULT_REPO_BADGE_COLOR ? undefined : { background: color }}
                  />
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="-mx-1 max-h-44 overflow-y-auto px-1 pb-0.5 scrollbar-sleek">
          {tab === 'icons' ? (
            icons.length > 0 ? (
              <div
                role="radiogroup"
                aria-label={t('auto.components.settings.RepositoryIconPicker.b2d7fd2116', 'Icon')}
                onKeyDown={(event) =>
                  handleRadioGridKeyDown(event, '[data-project-icon]', { columns: GRID_COLUMNS })
                }
                className="grid grid-cols-8 gap-1"
              >
                {icons.map((option, index) => {
                  const selected = selectedIcon === option.name
                  const Icon = option.icon
                  return (
                    <button
                      key={option.name}
                      type="button"
                      role="radio"
                      data-project-icon=""
                      aria-checked={selected}
                      aria-label={option.label}
                      title={option.label}
                      tabIndex={selected || (!selectedIconListed && index === 0) ? 0 : -1}
                      onClick={() =>
                        onChange({
                          icon: { type: 'lucide', name: option.name },
                          badgeColor: value.badgeColor
                        })
                      }
                      className={cn(
                        CELL_CLASS,
                        'text-muted-foreground',
                        selected && SELECTED_CELL_CLASS
                      )}
                    >
                      <Icon className="size-5" style={tint} />
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {t('overrides.projectEdit.noIconsMatch', 'No icons match “{{query}}”.', {
                  query: trimmedQuery
                })}
              </p>
            )
          ) : emoji.length > 0 ? (
            <div
              role="radiogroup"
              aria-label={t('auto.components.settings.RepositoryIconPicker.c490787d24', 'Emoji')}
              onKeyDown={(event) =>
                handleRadioGridKeyDown(event, '[data-project-emoji]', {
                  columns: GRID_COLUMNS,
                  selectOnMove: false
                })
              }
              className="grid grid-cols-8 gap-1"
            >
              {emoji.map((option, index) => {
                const selected = selectedEmoji === option
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    data-project-emoji=""
                    aria-checked={selected}
                    aria-label={option}
                    tabIndex={selected || (!selectedEmojiListed && index === 0) ? 0 : -1}
                    onClick={() => {
                      onChange({
                        icon: { type: 'emoji', emoji: option },
                        badgeColor: value.badgeColor
                      })
                      onEmojiPicked()
                    }}
                    className={cn(CELL_CLASS, selected && SELECTED_CELL_CLASS)}
                  >
                    <ProjectEmojiGlyph emoji={option} className="size-6" />
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t(
                'overrides.projectEdit.noEmojiMatch',
                'No emoji match. Paste any emoji to use it.'
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
