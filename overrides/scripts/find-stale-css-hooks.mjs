import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { listFiles, overrideRoots } from './generate-override-contracts.mjs'

const CSS_HOOK = /\[data-(slot|variant|size)\s*=\s*["']?([\w-]+)["']?\s*\]/g
const RENDERED_SLOT = /data-slot=\{?["'`]([\w-]+)["'`]\}?/g
const VARIANT_NAME = /^\s*["']?([\w-]+)["']?\s*:|["']([\w-]+)["']/gm
const COMPONENT_SOURCE = /\.(ts|tsx)$/
const STYLESHEET_REFERENCE_SOURCE = /\.(ts|tsx|css|html)$/
const COMMENT = /\/\*[\s\S]*?\*\//g
const RULE_PRELUDE = /([^{}]+)\{/g
const ATTRIBUTE_SELECTOR = /\[[^\]]*\]/g
const CLASS_SELECTOR = /\.([A-Za-z_][\w-]*)/g
const DATA_ATTRIBUTE_SELECTOR = /\[\s*(data-[\w-]+)/g
const INLINE_STYLE_SELECTOR = /\[\s*style\s*[~|^$*]?=\s*(["'])(.*?)\1\s*\]/g
const TOKEN = /[A-Za-z_][\w-]*/g

function collect(files, pattern) {
  const values = new Set()
  for (const file of files) {
    for (const match of readFileSync(file, 'utf8').matchAll(pattern)) {
      values.add(match[1] ?? match[2])
    }
  }
  return values
}

function upstreamHookValues(upstreamSource) {
  const sources = listFiles(upstreamSource).filter((file) => COMPONENT_SOURCE.test(file))
  const uiSources = listFiles(join(upstreamSource, 'components', 'ui')).filter((file) =>
    COMPONENT_SOURCE.test(file)
  )
  const variantKeys = collect(uiSources, VARIANT_NAME)
  return { slot: collect(sources, RENDERED_SLOT), variant: variantKeys, size: variantKeys }
}

function readSources(root, pattern) {
  return listFiles(root)
    .filter((file) => pattern.test(file))
    .map((file) => readFileSync(file, 'utf8'))
}

function tokensOf(texts) {
  const tokens = new Set()
  for (const text of texts) {
    for (const [token] of text.matchAll(TOKEN)) {
      tokens.add(token)
    }
  }
  return tokens
}

function rulePreludes(css) {
  return [...css.replace(COMMENT, '').matchAll(RULE_PRELUDE)]
    .map(([, prelude]) => prelude.split(';').pop().trim())
    .filter((prelude) => prelude !== '' && !prelude.startsWith('@'))
}

function stylesheetReferences(css) {
  return rulePreludes(css).flatMap((prelude) => {
    const withoutAttributes = prelude.replace(ATTRIBUTE_SELECTOR, '')
    return [
      ...[...withoutAttributes.matchAll(CLASS_SELECTOR)].map(([selector, name]) => ({
        selector,
        name
      })),
      ...[...prelude.matchAll(DATA_ATTRIBUTE_SELECTOR)].map(([, name]) => ({
        selector: `[${name}]`,
        name
      })),
      ...[...prelude.matchAll(INLINE_STYLE_SELECTOR)].map(([selector, , inlineStyle]) => ({
        selector,
        inlineStyle
      }))
    ]
  })
}

export function findStaleCssHooks(repoRoot) {
  const { overridesSource, upstreamSource } = overrideRoots(repoRoot)
  const stylesheets = listFiles(overridesSource).filter((file) => file.endsWith('.css'))
  if (stylesheets.length === 0) {
    return []
  }
  const known = upstreamHookValues(upstreamSource)
  const upstreamTexts = readSources(upstreamSource, STYLESHEET_REFERENCE_SOURCE)
  const renderedNames = tokensOf([
    ...upstreamTexts,
    ...readSources(overridesSource, COMPONENT_SOURCE)
  ])
  return stylesheets.flatMap((file) => {
    const css = readFileSync(file, 'utf8')
    const staleValues = [...css.matchAll(CSS_HOOK)]
      .filter(([, attribute, value]) => !known[attribute].has(value))
      .map(([selector]) => selector)
    const staleReferences = stylesheetReferences(css)
      .filter(({ name, inlineStyle }) =>
        inlineStyle === undefined
          ? !renderedNames.has(name)
          : !upstreamTexts.some((text) => text.includes(inlineStyle))
      )
      .map(({ selector }) => selector)
    return [...new Set([...staleValues, ...staleReferences])].map((selector) => ({
      file: relative(repoRoot, file),
      selector
    }))
  })
}
