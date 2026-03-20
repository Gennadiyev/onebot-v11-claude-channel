// ---------------------------------------------------------------------------
// Message utilities — segment rendering, mention detection, text extraction
// ---------------------------------------------------------------------------

import type { MessageSegment, MessageEvent, GroupMessageEvent } from './types.js'

/** Extract plain-text content from a message (string or segment array). */
export function extractText(message: MessageSegment[] | string): string {
  if (typeof message === 'string') return message
  return message
    .filter((seg): seg is { type: 'text'; data: { text: string } } => seg.type === 'text')
    .map((seg) => seg.data.text)
    .join('')
    .trim()
}

/** Render a full message to a human-readable string for Claude's context. */
export function renderMessage(message: MessageSegment[] | string): string {
  if (typeof message === 'string') return message
  return message
    .map((seg) => {
      switch (seg.type) {
        case 'text':
          return seg.data.text
        case 'at':
          return `@${seg.data.qq}`
        case 'face':
          return `[face:${seg.data.id}]`
        case 'image':
          return `[image:${(seg.data as { url?: string; file: string }).url ?? (seg.data as { file: string }).file}]`
        case 'reply':
          return `[reply:${seg.data.id}]`
        case 'record':
          return '[voice]'
        case 'forward':
          return '[forward]'
        default:
          return `[${seg.type}]`
      }
    })
    .join('')
    .trim()
}

/** Check if a group message mentions the bot. */
export function isMentioned(
  event: GroupMessageEvent,
  selfId: string,
  mentionPatterns: string[],
): boolean {
  if (!selfId && mentionPatterns.length === 0) return false

  // Check @-segment targeting the bot
  if (typeof event.message !== 'string') {
    const hasAtSegment = event.message.some(
      (seg) => seg.type === 'at' && String(seg.data.qq) === selfId,
    )
    if (hasAtSegment) return true
  }

  // Check raw_message against mention patterns
  const text = event.raw_message ?? ''
  for (const pattern of mentionPatterns) {
    if (new RegExp(pattern, 'i').test(text)) return true
  }

  return false
}

/** Build a sender display string. */
export function senderName(event: MessageEvent): string {
  const s = event.sender
  if (event.message_type === 'group' && s.card) return s.card
  return s.nickname ?? String(event.user_id)
}
