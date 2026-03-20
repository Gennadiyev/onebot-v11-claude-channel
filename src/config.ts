// ---------------------------------------------------------------------------
// Configuration loading
// Reads from ~/.claude/channels/onebot-v11/config.json
// ---------------------------------------------------------------------------

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import type { ChannelConfig } from './types.js'

const CONFIG_DIR = join(homedir(), '.claude', 'channels', 'onebot-v11')
const CONFIG_PATH = join(CONFIG_DIR, 'config.json')

export const DEFAULT_CONFIG: ChannelConfig = {
  url: '',
  host: '127.0.0.1',
  port: 6700,
  accessToken: '',
  selfId: '',
  mentionPatterns: [],
}

export async function loadConfig(): Promise<ChannelConfig> {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<ChannelConfig>
    return { ...DEFAULT_CONFIG, ...parsed }
  } catch {
    // First run — write defaults so the user has a template to edit
    await mkdir(CONFIG_DIR, { recursive: true })
    await writeFile(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n')
    return { ...DEFAULT_CONFIG }
  }
}

export { CONFIG_DIR, CONFIG_PATH }
