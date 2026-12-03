import { i18n } from '@/i18n/i18n'
import japaneseOverrides from '@/i18n/ja.overrides.json'

const JAPANESE = 'ja'
const NAMESPACE = 'translation'

let merging = false

function mergeJapaneseOverrides(): void {
  if (merging || !i18n.hasResourceBundle(JAPANESE, NAMESPACE)) {
    return
  }
  merging = true
  try {
    i18n.addResources(JAPANESE, NAMESPACE, japaneseOverrides)
  } finally {
    merging = false
  }
}

mergeJapaneseOverrides()
i18n.store.on('added', (language: string, namespace: string) => {
  if (language === JAPANESE && namespace === NAMESPACE) {
    mergeJapaneseOverrides()
  }
})
