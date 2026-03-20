// ---------------------------------------------------------------------------
// Onebot V11 protocol types
// Reference: ./spec/event/, ./spec/api/public.md, ./spec/message/segment.md
// ---------------------------------------------------------------------------

// ---- Message segments (array format) -------------------------------------

export interface TextSegment {
  type: 'text'
  data: { text: string }
}

export interface FaceSegment {
  type: 'face'
  data: { id: string }
}

export interface ImageSegment {
  type: 'image'
  data: {
    file: string
    type?: 'flash'
    url?: string
    cache?: 0 | 1
    proxy?: 0 | 1
    timeout?: number
  }
}

export interface RecordSegment {
  type: 'record'
  data: { file: string; magic?: 0 | 1; url?: string }
}

export interface AtSegment {
  type: 'at'
  data: { qq: string } // numeric string or "all"
}

export interface ReplySegment {
  type: 'reply'
  data: { id: string }
}

export interface ForwardSegment {
  type: 'forward'
  data: { id: string }
}

export type MessageSegment =
  | TextSegment
  | FaceSegment
  | ImageSegment
  | RecordSegment
  | AtSegment
  | ReplySegment
  | ForwardSegment
  | { type: string; data: Record<string, unknown> } // catch-all

// ---- Events --------------------------------------------------------------

/** Fields present on every event. */
export interface BaseEvent {
  time: number
  self_id: number
  post_type: string
}

/** Sender info embedded in message events. */
export interface MessageSender {
  user_id: number
  nickname: string
  sex?: 'male' | 'female' | 'unknown'
  age?: number
  // group-specific
  card?: string
  area?: string
  level?: string
  role?: 'owner' | 'admin' | 'member'
  title?: string
}

export interface PrivateMessageEvent extends BaseEvent {
  post_type: 'message'
  message_type: 'private'
  sub_type: 'friend' | 'group' | 'other'
  message_id: number
  user_id: number
  message: MessageSegment[] | string
  raw_message: string
  font: number
  sender: MessageSender
}

export interface GroupMessageEvent extends BaseEvent {
  post_type: 'message'
  message_type: 'group'
  sub_type: 'normal' | 'anonymous' | 'notice'
  message_id: number
  group_id: number
  user_id: number
  anonymous?: { id: number; name: string; flag: string } | null
  message: MessageSegment[] | string
  raw_message: string
  font: number
  sender: MessageSender
}

export type MessageEvent = PrivateMessageEvent | GroupMessageEvent

/** Lifecycle meta-event (connect / enable / disable). */
export interface LifecycleMetaEvent extends BaseEvent {
  post_type: 'meta_event'
  meta_event_type: 'lifecycle'
  sub_type: 'enable' | 'disable' | 'connect'
}

/** Heartbeat meta-event. */
export interface HeartbeatMetaEvent extends BaseEvent {
  post_type: 'meta_event'
  meta_event_type: 'heartbeat'
  status: Record<string, unknown>
  interval: number
}

export type MetaEvent = LifecycleMetaEvent | HeartbeatMetaEvent

export type OnebotEvent = MessageEvent | MetaEvent | (BaseEvent & Record<string, unknown>)

// ---- API calls -----------------------------------------------------------

export interface ApiRequest {
  action: string
  params?: Record<string, unknown>
  echo?: string | number
}

export interface ApiResponse {
  status: 'ok' | 'async' | 'failed'
  retcode: number
  data: unknown
  echo?: string | number
}

// ---- Channel config ------------------------------------------------------

export interface ChannelConfig {
  /** Forward WebSocket URL (e.g. ws://127.0.0.1:6700/). If set, connects as client. */
  url: string
  /** Reverse WebSocket listen host. Default: "127.0.0.1" */
  host: string
  /** Reverse WebSocket listen port. Default: 6700 */
  port: number
  /** Access token for Onebot V11 authentication. Empty = no auth. */
  accessToken: string
  /** Bot's own QQ ID — used for @-mention detection in groups. */
  selfId: string
  /** Mention patterns for group messages (regex strings). */
  mentionPatterns: string[]
}
