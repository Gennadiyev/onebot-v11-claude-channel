// ---------------------------------------------------------------------------
// Sender gating — allowlist + pairing flow
// State lives in ~/.claude/channels/onebot-v11/access.json
// ---------------------------------------------------------------------------

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { CONFIG_DIR } from './config.js'

const ACCESS_PATH = join(CONFIG_DIR, 'access.json')
const APPROVED_DIR = join(CONFIG_DIR, 'approved')

export interface AccessState {
  dmPolicy: 'pairing' | 'allowlist' | 'disabled'
  /** Allowed sender user IDs (strings). */
  allowFrom: string[]
  /** Per-group settings. */
  groups: Record<string, {
    requireMention: boolean
    allowFrom: string[]
  }>
  /** Pending pairing codes. */
  pending: Record<string, {
    senderId: string
    chatId: string
    createdAt: number
    expiresAt: number
  }>
  /** Regex patterns that count as a mention in groups. */
  mentionPatterns: string[]
}

const DEFAULT_ACCESS: AccessState = {
  dmPolicy: 'pairing',
  allowFrom: [],
  groups: {},
  pending: {},
  mentionPatterns: [],
}

export async function loadAccess(): Promise<AccessState> {
  try {
    const raw = await readFile(ACCESS_PATH, 'utf-8')
    return { ...DEFAULT_ACCESS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_ACCESS }
  }
}

export async function saveAccess(state: AccessState): Promise<void> {
  await mkdir(CONFIG_DIR, { recursive: true })
  await writeFile(ACCESS_PATH, JSON.stringify(state, null, 2) + '\n')
}

/** Generate a 6-character numeric pairing code. */
export function generatePairingCode(existing: Record<string, unknown>): string {
  let code: string
  do {
    code = String(Math.floor(100_000 + Math.random() * 900_000))
  } while (code in existing)
  return code
}

/** Remove expired pairing codes. Returns true if any were removed. */
export function cleanExpired(state: AccessState): boolean {
  const now = Date.now()
  let changed = false
  for (const [code, entry] of Object.entries(state.pending)) {
    if (entry.expiresAt <= now) {
      delete state.pending[code]
      changed = true
    }
  }
  return changed
}

/** Check if a sender is allowed for DMs. */
export function isDmAllowed(state: AccessState, senderId: string): boolean {
  if (state.dmPolicy === 'disabled') return false
  return state.allowFrom.includes(senderId)
}

/** Check if a sender is allowed in a specific group. */
export function isGroupAllowed(state: AccessState, groupId: string, senderId: string): boolean {
  // Global allowlist applies to groups too
  if (state.allowFrom.includes(senderId)) return true
  const group = state.groups[groupId]
  if (!group) return false
  return group.allowFrom.includes(senderId)
}

/** Write the approved/<senderId> file so the skill can signal completion. */
export async function writeApproval(senderId: string, chatId: string): Promise<void> {
  await mkdir(APPROVED_DIR, { recursive: true })
  await writeFile(join(APPROVED_DIR, senderId), chatId)
}

export { ACCESS_PATH, APPROVED_DIR }
