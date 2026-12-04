import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const INHERITED_PREFIXES = ['CLAUDE', 'ORCA_', 'ANTHROPIC_']
const INHERITED_NAMES = ['ELECTRON_RUN_AS_NODE', 'CODEX_HOME']

export function isolatedDevEnv({ cdpPort, userDataDir, baseEnv = process.env }) {
  const env = Object.fromEntries(
    Object.entries(baseEnv).filter(
      ([name]) =>
        !INHERITED_NAMES.includes(name) &&
        !INHERITED_PREFIXES.some((prefix) => name.toUpperCase().startsWith(prefix))
    )
  )
  const isolatedHome = path.join(userDataDir, 'home')
  const claudeConfigDir = path.join(userDataDir, 'claude-config')
  mkdirSync(isolatedHome, { recursive: true })
  mkdirSync(claudeConfigDir, { recursive: true })
  return Object.assign(env, {
    ELECTRON_ENABLE_LOGGING: '1',
    NODE_ENV: 'development',
    ORCA_BACKGROUND_LAUNCH: '1',
    ORCA_DEV_USER_DATA_PATH: userDataDir,
    ORCA_SKIP_DEV_WEB_PREPARE: '1',
    HOME: isolatedHome,
    USERPROFILE: isolatedHome,
    CLAUDE_CONFIG_DIR: claudeConfigDir,
    REMOTE_DEBUGGING_PORT: String(cdpPort),
    VITE_EXPOSE_STORE: 'true'
  })
}

export function launchIsolatedDevApp({ cdpPort, userDataDir }) {
  const child = spawn(
    process.execPath,
    [path.join('config', 'scripts', 'development', 'launch', 'run-electron-vite-dev.mjs')],
    {
      cwd: rootDir,
      env: isolatedDevEnv({ cdpPort, userDataDir }),
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    }
  )
  const forward = (source) => (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/).filter(Boolean)) {
      console.log(`[capture-ui:${source}] ${line}`)
    }
  }
  child.stdout?.on('data', forward('stdout'))
  child.stderr?.on('data', forward('stderr'))
  return child
}

function comparablePath(value) {
  return value.replace(/[\\/]+/g, '/').toLowerCase()
}

export async function assertPageBelongsToLaunch(page, userDataDir) {
  const reportedWorkspaceDir = await page.evaluate(
    () => window.__store?.getState?.().settings?.workspaceDir ?? ''
  )
  if (!comparablePath(reportedWorkspaceDir).startsWith(comparablePath(path.resolve(userDataDir)))) {
    throw new Error(`Connected page does not belong to the launched profile ${userDataDir}`)
  }
}
