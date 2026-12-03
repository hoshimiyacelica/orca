import { describe, expect, it } from 'vitest'
import {
  activitySections,
  splitDone,
  visibleChatOrder
} from '@/components/sidebar-chats/sidebar-chat-projections'
import {
  buildSidebarChatRows,
  groupRowsByProject,
  pinnedFirst,
  type SidebarChatRow,
  type SidebarChatRowSource,
  type SidebarProject,
  type ThreadInboxState
} from '@/components/sidebar-chats/sidebar-chat-rows'

const NOW = new Date(2026, 11, 3, 15, 0).getTime()
const MINUTE = 60_000

function row(
  key: string,
  overrides: Partial<Pick<SidebarChatRow, 'state' | 'lastActivityAt' | 'children' | 'project'>> = {}
): SidebarChatRow {
  return {
    key,
    address: { target: null, workspaceId: `ws-${key}`, sessionId: key, tabId: `tab-${key}` },
    title: key,
    state: { kind: 'idle' },
    lastActivityAt: NOW - MINUTE,
    project: { hostId: 'local', repoId: 'repo-a' },
    agent: null,
    branch: null,
    worktreeLabel: null,
    reply: null,
    children: [],
    ...overrides
  }
}

function keys(rows: readonly { key: string }[]): string[] {
  return rows.map((item) => item.key)
}

function child(key: string, state: ThreadInboxState = { kind: 'idle' }) {
  return { key, title: key, state, agent: null }
}

function projectOf(repoId: string): SidebarProject {
  return {
    key: { hostId: 'local', repoId },
    repo: { id: repoId, displayName: repoId } as SidebarProject['repo']
  }
}

describe('splitDone', () => {
  it('moves a row marked done out of the live list', () => {
    const rows = [row('a'), row('b')]
    const split = splitDone(rows, { a: NOW })
    expect(keys(split.live)).toEqual(['b'])
    expect(keys(split.done)).toEqual(['a'])
  })

  it('brings a done row back when it has newer activity than the mark', () => {
    const rows = [row('a', { lastActivityAt: NOW + MINUTE })]
    const split = splitDone(rows, { a: NOW })
    expect(keys(split.live)).toEqual(['a'])
    expect(split.done).toEqual([])
  })

  it('lists done rows newest first', () => {
    const rows = [
      row('old', { lastActivityAt: NOW - 10 * MINUTE }),
      row('new', { lastActivityAt: NOW - MINUTE })
    ]
    const split = splitDone(rows, { old: NOW, new: NOW })
    expect(keys(split.done)).toEqual(['new', 'old'])
  })
})

describe('pinnedFirst', () => {
  it('puts pinned rows first and keeps the order within each side', () => {
    const rows = [row('a'), row('b'), row('c'), row('d')]
    expect(keys(pinnedFirst(rows, new Set(['c', 'b'])))).toEqual(['b', 'c', 'a', 'd'])
  })

  it('orders pinned rows first inside each project, newest first otherwise', () => {
    const rows = [
      row('new', { lastActivityAt: NOW - MINUTE }),
      row('pinned-old', { lastActivityAt: NOW - 60 * MINUTE }),
      row('mid', { lastActivityAt: NOW - 5 * MINUTE })
    ]
    const groups = groupRowsByProject({
      rows,
      projects: [projectOf('repo-a')],
      pinned: new Set(['pinned-old'])
    })
    expect(keys(groups.projects[0].rows)).toEqual(['pinned-old', 'new', 'mid'])
  })
})

describe('activitySections', () => {
  it('ranks attention, unread and running chats ahead of the date sections', () => {
    const rows = [
      row('running', { state: { kind: 'running' } }),
      row('unread', { state: { kind: 'unread' } }),
      row('approval', { state: { kind: 'attention', reason: 'approval' } }),
      row('idle')
    ]
    const sections = activitySections(rows, NOW)
    expect(keys(sections.attention)).toEqual(['approval', 'unread', 'running'])
    expect(keys(sections.today)).toEqual(['idle'])
  })

  it('splits idle chats by local calendar date', () => {
    const rows = [
      row('this-morning', { lastActivityAt: new Date(2026, 11, 3, 0, 5).getTime() }),
      row('late-last-night', { lastActivityAt: new Date(2026, 11, 2, 23, 55).getTime() }),
      row('early-yesterday', { lastActivityAt: new Date(2026, 11, 2, 0, 5).getTime() }),
      row('two-days-ago', { lastActivityAt: new Date(2026, 11, 1, 23, 0).getTime() })
    ]
    const sections = activitySections(rows, NOW)
    expect(keys(sections.today)).toEqual(['this-morning'])
    expect(keys(sections.yesterday)).toEqual(['late-last-night', 'early-yesterday'])
    expect(keys(sections.earlier)).toEqual(['two-days-ago'])
  })

  it('puts pinned chats first in every section', () => {
    const rows = [
      row('a', { lastActivityAt: NOW - MINUTE }),
      row('b', { lastActivityAt: NOW - 2 * MINUTE }),
      row('r1', { state: { kind: 'running' }, lastActivityAt: NOW - MINUTE }),
      row('r2', { state: { kind: 'running' }, lastActivityAt: NOW - 2 * MINUTE })
    ]
    const sections = activitySections(rows, NOW, new Set(['b', 'r2']))
    expect(keys(sections.today)).toEqual(['b', 'a'])
    expect(keys(sections.attention)).toEqual(['r2', 'r1'])
  })
})

describe('visibleChatOrder in the projects view', () => {
  const projects = [projectOf('repo-a'), projectOf('repo-b')]
  const idA = JSON.stringify(['local', 'repo-a'])

  function order(
    rows: readonly SidebarChatRow[],
    options: {
      collapsed?: string[]
      extraPages?: Record<string, number>
      openRowKey?: string | null
      closedChildren?: string[]
    } = {}
  ): string[] {
    return keys(
      visibleChatOrder({
        view: 'projects',
        groups: groupRowsByProject({ rows, projects }),
        collapsed: new Set(options.collapsed ?? []),
        extraPages: options.extraPages ?? {},
        openRowKey: options.openRowKey ?? null,
        closedChildren: new Set(options.closedChildren ?? [])
      })
    )
  }

  it('follows project order and skips collapsed projects', () => {
    const rows = [
      row('b1', { project: { hostId: 'local', repoId: 'repo-b' } }),
      row('a1', { lastActivityAt: NOW - 5 * MINUTE }),
      row('a2', { lastActivityAt: NOW - 6 * MINUTE })
    ]
    expect(order(rows)).toEqual(['a1', 'a2', 'b1'])
    expect(order(rows, { collapsed: [idA] })).toEqual(['b1'])
  })

  it('leaves out rows beyond the page but keeps the open chat', () => {
    const rows = Array.from({ length: 7 }, (_, index) =>
      row(`a${index}`, { lastActivityAt: NOW - index * MINUTE })
    )
    expect(order(rows)).toEqual(['a0', 'a1', 'a2', 'a3', 'a4'])
    expect(order(rows, { openRowKey: 'a6' })).toEqual(['a0', 'a1', 'a2', 'a3', 'a4', 'a6'])
    expect(order(rows, { extraPages: { [idA]: 1 } })).toHaveLength(7)
  })

  it('lists subagents right after their parent until the parent folds them', () => {
    const rows = [
      row('parent', { children: [child('kid-1'), child('kid-2')] }),
      row('other', { lastActivityAt: NOW - 5 * MINUTE })
    ]
    expect(order(rows)).toEqual(['parent', 'kid-1', 'kid-2', 'other'])
    expect(order(rows, { closedChildren: ['parent'] })).toEqual(['parent', 'other'])
  })

  it('opens the parent chat for a subagent entry', () => {
    const rows = [row('parent', { children: [child('kid-1')] })]
    const visible = visibleChatOrder({
      view: 'projects',
      groups: groupRowsByProject({ rows, projects }),
      collapsed: new Set(),
      extraPages: {},
      openRowKey: null,
      closedChildren: new Set()
    })
    expect(visible[1]).toEqual({ key: 'kid-1', address: rows[0].address })
  })
})

describe('visibleChatOrder in the activity view', () => {
  const rows = [
    row('live-today'),
    row('live-earlier', { lastActivityAt: new Date(2026, 10, 20).getTime() })
  ]
  const done = [row('settled')]

  function order(options: { earlierOpen: boolean; doneOpen: boolean }): string[] {
    return keys(
      visibleChatOrder({
        view: 'inbox',
        sections: activitySections(rows, NOW),
        earlierOpen: options.earlierOpen,
        done,
        doneOpen: options.doneOpen,
        closedChildren: new Set()
      })
    )
  }

  it('hides the earlier fold and the done list while they are closed', () => {
    expect(order({ earlierOpen: false, doneOpen: false })).toEqual(['live-today'])
  })

  it('includes them in section order once opened', () => {
    expect(order({ earlierOpen: true, doneOpen: true })).toEqual([
      'live-today',
      'live-earlier',
      'settled'
    ])
  })
})

describe('buildSidebarChatRows', () => {
  function source(overrides: Partial<SidebarChatRowSource> = {}): SidebarChatRowSource {
    return {
      address: { target: null, workspaceId: 'ws', sessionId: 's', tabId: 't' },
      hostKey: 'local',
      title: 'chat',
      status: null,
      unread: false,
      lastActivityAt: NOW,
      project: null,
      agent: 'claude',
      branch: 'main',
      worktreeLabel: 'repo (main)',
      reply: null,
      children: [],
      ...overrides
    }
  }

  it('shows an idle chat as running while one of its subagents runs', () => {
    const [built] = buildSidebarChatRows(
      [
        source({
          children: [{ key: 'kid', title: 'kid', status: 'working', unread: false, agent: null }]
        })
      ],
      null
    )
    expect(built.state).toEqual({ kind: 'running' })
    expect(built.children[0].state).toEqual({ kind: 'running' })
  })

  it('does not show the chat open in the center as unread', () => {
    const rows = buildSidebarChatRows([source({ status: 'done', unread: true })], null)
    expect(rows[0].state).toEqual({ kind: 'unread' })
    const open = buildSidebarChatRows([source({ status: 'done', unread: true })], rows[0].key)
    expect(open[0].state).toEqual({ kind: 'idle' })
  })
})
