import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  connectToApp,
  launchDevApp,
  pickFreePort,
  stopDevApp,
  waitForStoreReady
} from '../../config/scripts/windows-apphang-repro/electron-dev-session.mjs'
import { createCompletedOnboardingProfile } from '../../config/scripts/windows-apphang-repro/wsl-workspace-fixture.mjs'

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
      width: { type: 'string', default: '1440' },
      height: { type: 'string', default: '900' },
      settle: { type: 'string', default: '3000' },
      click: { type: 'string', multiple: true, default: [] },
      hover: { type: 'string' },
      key: { type: 'string', multiple: true, default: [] },
      eval: { type: 'string', multiple: true, default: [] },
      rightClick: { type: 'string', multiple: true, default: [] }
    }
  })
  return {
    outDir: resolve(values.out),
    name: values.name,
    theme: values.theme,
    viewport: { width: Number(values.width), height: Number(values.height) },
    settleMs: Number(values.settle),
    clickSelectors: values.click,
    hoverSelector: values.hover,
    keySteps: values.key,
    evalFiles: values.eval,
    rightClickSelectors: values.rightClick
  }
}

function createProfile(outDir, theme) {
  const userDataDir = mkdtempSync(join(outDir, 'profile-'))
  createCompletedOnboardingProfile(userDataDir)
  const profilePath = join(userDataDir, 'orca-data.json')
  const profile = JSON.parse(readFileSync(profilePath, 'utf8'))
  profile.settings = { ...profile.settings, theme }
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

async function capture(options) {
  mkdirSync(options.outDir, { recursive: true })
  process.env.ORCA_BACKGROUND_LAUNCH = '1'
  const cdpPort = await pickFreePort()
  const userDataDir = createProfile(options.outDir, options.theme)
  const { child } = launchDevApp({ cdpPort, userDataDir })
  try {
    const { browser, page } = await connectToApp(cdpPort)
    await waitForStoreReady(page)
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
    if (options.hoverSelector) {
      await page.locator(options.hoverSelector).first().hover()
      await page.waitForTimeout(options.settleMs)
    }
    const screenshotPath = join(options.outDir, `${options.name}.png`)
    await page.screenshot({ path: screenshotPath })
    const tokens = await readTokens(page)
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
