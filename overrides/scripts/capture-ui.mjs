import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  connectToApp,
  pickFreePort,
  stopDevApp,
  waitForStoreReady
} from '../../config/scripts/windows-apphang-repro/electron-dev-session.mjs'
import { createCompletedOnboardingProfile } from '../../config/scripts/windows-apphang-repro/wsl-workspace-fixture.mjs'
import { assertPageBelongsToLaunch, launchIsolatedDevApp } from './launch-isolated-dev-app.mjs'

const PROBED_TOKENS = [
  '--background',
  '--sidebar',
  '--worktree-sidebar',
  '--card',
  '--popover',
  '--secondary',
  '--accent',
  '--border',
  '--surface-border',
  '--app-surface-divider'
]

function parseCaptureArgs(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      out: { type: 'string', default: 'C:/scratchpad/orca-ui-redesign/captures' },
      name: { type: 'string', default: 'shell' },
      theme: { type: 'string', default: 'dark' },
      profile: { type: 'string' },
      width: { type: 'string', default: '1440' },
      height: { type: 'string', default: '900' },
      settle: { type: 'string', default: '3000' },
      click: { type: 'string', multiple: true, default: [] },
      hover: { type: 'string' },
      key: { type: 'string', multiple: true, default: [] },
      eval: { type: 'string', multiple: true, default: [] },
      rightClick: { type: 'string', multiple: true, default: [] },
      probe: { type: 'string', multiple: true, default: [] },
      probeAll: { type: 'string', multiple: true, default: [] },
      read: { type: 'string', multiple: true, default: [] },
      evalAfter: { type: 'string', multiple: true, default: [] },
      headerSelector: { type: 'string', default: '[data-shell-header]' }
    }
  })
  return {
    outDir: resolve(values.out),
    name: values.name,
    theme: values.theme,
    profileDir: values.profile ? resolve(values.profile) : null,
    viewport: { width: Number(values.width), height: Number(values.height) },
    settleMs: Number(values.settle),
    clickSelectors: values.click,
    hoverSelector: values.hover,
    keySteps: values.key,
    evalFiles: values.eval,
    rightClickSelectors: values.rightClick,
    probeSelectors: values.probe,
    probeAllSelectors: values.probeAll,
    readFiles: values.read,
    evalAfterFiles: values.evalAfter,
    headerSelector: values.headerSelector
  }
}

function createProfile(outDir, theme, profileDir) {
  if (profileDir && existsSync(join(profileDir, 'orca-data.json'))) {
    return profileDir
  }
  const userDataDir = profileDir ?? mkdtempSync(join(outDir, 'profile-'))
  mkdirSync(userDataDir, { recursive: true })
  createCompletedOnboardingProfile(userDataDir)
  const profilePath = join(userDataDir, 'orca-data.json')
  const profile = JSON.parse(readFileSync(profilePath, 'utf8'))
  profile.settings = {
    ...profile.settings,
    theme,
    workspaceDir: join(userDataDir, 'workspaces')
  }
  writeFileSync(profilePath, `${JSON.stringify(profile, null, 2)}\n`)
  return userDataDir
}

const PROBED_SLOTS = [
  'button',
  'input',
  'badge',
  'card',
  'tabs-list',
  'switch',
  'dropdown-menu-item',
  'dropdown-menu-sub-trigger',
  'tooltip-content'
]

async function readTokens(page) {
  return page.evaluate(
    ({ names, slots }) => {
      const style = getComputedStyle(document.documentElement)
      const slotStyle = (slot) => {
        const element = document.querySelector(`[data-slot="${slot}"]`)
        if (!element) {
          return null
        }
        const computed = getComputedStyle(element)
        return {
          variant: element.getAttribute('data-variant'),
          size: element.getAttribute('data-size'),
          height: element.getBoundingClientRect().height,
          backgroundColor: computed.backgroundColor,
          borderColor: computed.borderTopColor,
          boxShadow: computed.boxShadow
        }
      }
      return {
        htmlClass: document.documentElement.className,
        bodyBackground: getComputedStyle(document.body).backgroundColor,
        tokens: Object.fromEntries(
          names.map((name) => [name, style.getPropertyValue(name).trim()])
        ),
        slots: Object.fromEntries(slots.map((slot) => [slot, slotStyle(slot)]))
      }
    },
    { names: PROBED_TOKENS, slots: PROBED_SLOTS }
  )
}

async function readProbes(page, selectors, allSelectors, headerSelector) {
  return page.evaluate(
    ({ probeSelectors, allSelectors: everySelectors, header }) => {
      const describe = (element) => {
        const rect = element.getBoundingClientRect()
        const computed = getComputedStyle(element)
        return {
          rect: {
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            left: rect.left,
            width: rect.width,
            height: rect.height
          },
          borderRadius: computed.borderRadius,
          backgroundColor: computed.backgroundColor,
          borderWidths: {
            top: computed.borderTopWidth,
            right: computed.borderRightWidth,
            bottom: computed.borderBottomWidth,
            left: computed.borderLeftWidth
          },
          borderColors: {
            top: computed.borderTopColor,
            right: computed.borderRightColor,
            bottom: computed.borderBottomColor,
            left: computed.borderLeftColor
          },
          appRegion: computed.getPropertyValue('-webkit-app-region').trim(),
          height: computed.height
        }
      }
      const probes = Object.fromEntries(
        probeSelectors.map((selector) => {
          const element = document.querySelector(selector)
          return [selector, element ? describe(element) : null]
        })
      )
      const probeAll = Object.fromEntries(
        everySelectors.map((selector) => [
          selector,
          [...document.querySelectorAll(selector)].map((element) => ({
            ...describe(element),
            visible:
              element.getClientRects().length > 0 &&
              getComputedStyle(element).visibility !== 'hidden'
          }))
        ])
      )
      const dragDescendants = Object.fromEntries(
        probeSelectors.map((selector) => {
          const element = document.querySelector(selector)
          const count = element
            ? [...element.querySelectorAll('*')].filter(
                (child) =>
                  getComputedStyle(child).getPropertyValue('-webkit-app-region').trim() === 'drag'
              ).length
            : null
          return [selector, count]
        })
      )
      const headerElement = document.querySelector(header)
      const headerButtons = headerElement
        ? [...headerElement.querySelectorAll('button')].map((button) => ({
            label: button.getAttribute('aria-label'),
            height: button.getBoundingClientRect().height,
            appRegion: getComputedStyle(button).getPropertyValue('-webkit-app-region').trim()
          }))
        : []
      return {
        devicePixelRatio: window.devicePixelRatio,
        probes,
        probeAll,
        dragDescendants,
        headerButtons
      }
    },
    { probeSelectors: selectors, allSelectors, header: headerSelector }
  )
}

async function capture(options) {
  mkdirSync(options.outDir, { recursive: true })
  const cdpPort = await pickFreePort()
  const userDataDir = createProfile(options.outDir, options.theme, options.profileDir)
  const child = launchIsolatedDevApp({ cdpPort, userDataDir })
  try {
    const { browser, page } = await connectToApp(cdpPort)
    await waitForStoreReady(page)
    await assertPageBelongsToLaunch(page, userDataDir)
    await page.setViewportSize(options.viewport)
    await page.waitForTimeout(options.settleMs)
    for (const file of options.evalFiles) {
      await page.evaluate(readFileSync(resolve(file), 'utf8'))
      await page.waitForTimeout(options.settleMs)
    }
    for (const selector of options.rightClickSelectors) {
      await page.locator(selector).first().click({ button: 'right' })
      await page.waitForTimeout(options.settleMs)
    }
    for (const selector of options.clickSelectors) {
      await page.locator(selector).first().click()
      await page.waitForTimeout(options.settleMs)
    }
    for (const step of options.keySteps) {
      await (step.startsWith('type:')
        ? page.keyboard.insertText(step.slice('type:'.length))
        : page.keyboard.press(step))
      await page.waitForTimeout(options.settleMs)
    }
    for (const file of options.evalAfterFiles) {
      await page.evaluate(readFileSync(resolve(file), 'utf8'))
      await page.waitForTimeout(options.settleMs)
    }
    if (options.hoverSelector) {
      await page.locator(options.hoverSelector).first().hover()
      await page.waitForTimeout(options.settleMs)
    }
    const screenshotPath = join(options.outDir, `${options.name}.png`)
    await page.screenshot({ path: screenshotPath })
    const reads = {}
    for (const file of options.readFiles) {
      reads[file] = await page.evaluate(readFileSync(resolve(file), 'utf8'))
    }
    const tokens = {
      reads,
      ...(await readTokens(page)),
      ...(await readProbes(
        page,
        options.probeSelectors,
        options.probeAllSelectors,
        options.headerSelector
      ))
    }
    writeFileSync(
      join(options.outDir, `${options.name}.json`),
      `${JSON.stringify(tokens, null, 2)}\n`
    )
    await browser.close()
    return { screenshotPath, tokens }
  } finally {
    await stopDevApp(child)
  }
}

const result = await capture(parseCaptureArgs(process.argv.slice(2)))
console.log(JSON.stringify(result, null, 2))
process.exit(0)
