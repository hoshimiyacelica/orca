import {
  buildDiffEditorWordWrapOptions,
  diffEditorWordWrapMode,
  syncDiffEditorOriginalWordWrap as syncSettingWordWrap
} from '@upstream/components/editor/diff/monaco-view/diff-editor-word-wrap-options'
import { THREAD_DIFF_PREVIEW_SELECTOR } from '@/features/thread-workspace/thread-diff-selection'

export { buildDiffEditorWordWrapOptions, diffEditorWordWrapMode }

type Disposable = { dispose: () => void }

type WordWrapDiffEditor = Parameters<typeof syncSettingWordWrap>[0]

function alwaysWraps(diffEditor: WordWrapDiffEditor): boolean {
  return Boolean(diffEditor.getContainerDomNode?.()?.closest(THREAD_DIFF_PREVIEW_SELECTOR))
}

function keepModifiedWrapped(diffEditor: WordWrapDiffEditor): Disposable {
  const modifiedEditor = diffEditor.getModifiedEditor()
  let disposed = false
  const apply = (): void => {
    if (disposed) {
      return
    }
    const options = modifiedEditor.getRawOptions()
    if (options.wordWrap !== 'on' || options.wordWrapOverride1 !== 'on') {
      modifiedEditor.updateOptions({ wordWrap: 'on', wordWrapOverride1: 'on' })
    }
  }
  apply()
  const subscription = modifiedEditor.onDidChangeConfiguration(() => queueMicrotask(apply))
  return {
    dispose: () => {
      disposed = true
      subscription.dispose()
    }
  }
}

export function syncDiffEditorOriginalWordWrap(
  diffEditor: WordWrapDiffEditor,
  diffWordWrap: boolean | undefined
): Disposable {
  if (!alwaysWraps(diffEditor)) {
    return syncSettingWordWrap(diffEditor, diffWordWrap)
  }
  const setting = syncSettingWordWrap(diffEditor, true)
  const modified = keepModifiedWrapped(diffEditor)
  return {
    dispose: () => {
      setting.dispose()
      modified.dispose()
    }
  }
}
