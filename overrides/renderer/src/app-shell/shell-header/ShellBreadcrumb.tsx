import { ProjectGlyph } from '@/components/sidebar-chats/ProjectGlyph'
import { SHELL_PAGES } from '@/components/cmd-j/quick-actions'
import { statusLabel, SidebarStatusIcon } from '@/components/sidebar-chats/SidebarChatStatusGlyph'
import { useTranslate } from '@/i18n/use-translate'
import type { AppChromeLayout } from '@/app-shell/chrome/use-app-chrome-layout'
import { useShellCrumb } from '@/app-shell/shell-header/use-shell-crumb'
import { useTextClipped } from '@/app-shell/shell-header/use-text-clipped'
import type {
  ShellProjectCrumb,
  ShellThreadCrumb
} from '@/app-shell/shell-header/shell-header-model'
import '@/i18n/ja-overrides-catalog'

function FadingText(props: { className: string; children: string }): React.JSX.Element {
  const [attach, clipped] = useTextClipped()
  return (
    <span
      ref={attach}
      data-shell-text-clipped={clipped}
      className={`min-w-0 overflow-hidden whitespace-nowrap ${props.className}`}
    >
      {props.children}
    </span>
  )
}

function ProjectCrumb({ project }: { project: ShellProjectCrumb }): React.JSX.Element {
  return (
    <>
      <ProjectGlyph repo={project.repo} className="shrink-0" />
      <FadingText className="max-w-48 shrink-0 text-[13px] text-muted-foreground">
        {project.name}
      </FadingText>
    </>
  )
}

function ThreadPill({ thread }: { thread: ShellThreadCrumb }): React.JSX.Element {
  const t = useTranslate()
  const title = thread.title ?? t('overrides.shellHeader.newChat', 'New Chat')
  const status = statusLabel(thread.state, t)
  return (
    <div
      role="group"
      aria-label={status ? `${title}, ${status}` : title}
      className="flex h-7 min-w-0 items-center gap-1.5 rounded-[8px] bg-surface-selected px-2"
    >
      {thread.state.kind === 'idle' ? null : (
        <span className="ob flex shrink-0 items-center">
          <SidebarStatusIcon state={thread.state} />
        </span>
      )}
      <FadingText className="text-xs font-medium text-foreground">{title}</FadingText>
    </div>
  )
}

function Separator(): React.JSX.Element {
  return <span className="shrink-0 text-[13px] text-foreground-quaternary">/</span>
}

export function ShellBreadcrumb({ layout }: { layout: AppChromeLayout }): React.JSX.Element | null {
  const t = useTranslate()
  const crumb = useShellCrumb(layout)
  if (crumb.kind === 'none') {
    return null
  }
  if (crumb.kind === 'page') {
    const page = SHELL_PAGES.find((candidate) => candidate.id === crumb.view)
    return page ? (
      <span data-shell-no-drag="" className="px-2 text-[13px] text-muted-foreground">
        {t(page.titleKey, page.englishTitle)}
      </span>
    ) : null
  }
  const trailing =
    crumb.kind === 'chat' ? (
      <ThreadPill thread={crumb.thread} />
    ) : crumb.worktreeLabel ? (
      <FadingText className="text-[13px] text-foreground">{crumb.worktreeLabel}</FadingText>
    ) : null
  return (
    <div data-shell-no-drag="" className="flex min-w-0 items-center gap-2 pl-1">
      {crumb.project ? <ProjectCrumb project={crumb.project} /> : null}
      {crumb.project && trailing ? <Separator /> : null}
      {trailing}
    </div>
  )
}
