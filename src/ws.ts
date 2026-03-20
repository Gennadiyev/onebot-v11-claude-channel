// ---------------------------------------------------------------------------
// WebSocket transport — supports both forward WS (client) and reverse WS (server).
//
// Forward WS: connects to the Onebot implementation's WS endpoint as a client.
//   Set config.url to the endpoint (e.g. ws://127.0.0.1:6700/).
//
// Reverse WS: listens on config.host:config.port for incoming connections.
//   Leave config.url empty to use this mode.
// ---------------------------------------------------------------------------

import type { ChannelConfig, OnebotEvent, ApiRequest, ApiResponse } from './types.js'

type PendingResolve = (resp: ApiResponse) => void

interface WsState {
  pending: Map<string, PendingResolve>
  echoCounter: number
}

let wsState: WsState = { pending: new Map(), echoCounter: 0 }
let sendFn: ((data: string) => void) | null = null

/** Send an API call over the active WS and await the response. */
export function callApi(action: string, params: Record<string, unknown> = {}): Promise<ApiResponse> {
  return new Promise((resolve, reject) => {
    if (!sendFn) return reject(new Error('No active Onebot connection'))
    const echo = String(++wsState.echoCounter)
    const req: ApiRequest = { action, params, echo }
    wsState.pending.set(echo, resolve)
    sendFn(JSON.stringify(req))

    // Timeout after 30s
    setTimeout(() => {
      if (wsState.pending.delete(echo)) {
        reject(new Error(`API call ${action} timed out`))
      }
    }, 30_000)
  })
}

export function hasActiveConnection(): boolean {
  return sendFn !== null
}

// ---- Shared message handler -----------------------------------------------

function handleRawMessage(raw: string, onEvent: (event: OnebotEvent) => void): void {
  try {
    const data = JSON.parse(raw)

    // API response (has echo field matching a pending call)
    if (data.echo !== undefined && wsState.pending.has(String(data.echo))) {
      const resolve = wsState.pending.get(String(data.echo))!
      wsState.pending.delete(String(data.echo))
      resolve(data as ApiResponse)
      return
    }

    // Event
    if (data.post_type) {
      onEvent(data as OnebotEvent)
    }
  } catch (err) {
    console.error('[onebot-v11] Failed to parse message:', err)
  }
}

function resetState(): void {
  wsState = { pending: new Map(), echoCounter: 0 }
}

function activate(send: (data: string) => void): void {
  sendFn = send
  resetState()
}

function deactivate(): void {
  sendFn = null
}

// ---- Forward WS (client) -------------------------------------------------

function startForwardWs(
  config: ChannelConfig,
  onEvent: (event: OnebotEvent) => void,
): { stop: () => void } {
  let ws: WebSocket
  let stopped = false
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null

  function connect() {
    if (stopped) return

    // Bypass proxy for localhost — OneBot is always local
    const host = new URL(config.url).hostname
    if (host === '127.0.0.1' || host === 'localhost' || host === '::1') {
      for (const k of ['ALL_PROXY', 'all_proxy', 'HTTP_PROXY', 'http_proxy', 'HTTPS_PROXY', 'https_proxy']) {
        delete process.env[k]
      }
    }

    // Append access_token as query param (standard for Onebot V11 forward WS)
    const url = new URL(config.url)
    if (config.accessToken) {
      url.searchParams.set('access_token', config.accessToken)
    }

    console.error(`[onebot-v11] Connecting to ${config.url} ...`)
    ws = new WebSocket(url.toString())

    ws.onopen = () => {
      console.error(`[onebot-v11] Connected to ${config.url}`)
      activate((data) => ws.send(data))
    }

    ws.onmessage = (ev) => {
      const raw =
        typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data as ArrayBuffer)
      handleRawMessage(raw, onEvent)
    }

    ws.onclose = () => {
      deactivate()
      if (!stopped) {
        console.error('[onebot-v11] Connection closed, reconnecting in 5s...')
        reconnectTimer = setTimeout(connect, 5000)
      } else {
        console.error('[onebot-v11] Connection closed')
      }
    }

    ws.onerror = (err) => {
      console.error('[onebot-v11] WebSocket error:', err)
    }
  }

  connect()

  return {
    stop: () => {
      stopped = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      ws?.close()
      deactivate()
    },
  }
}

// ---- Reverse WS (server) -------------------------------------------------

function startReverseWs(
  config: ChannelConfig,
  onEvent: (event: OnebotEvent) => void,
): { stop: () => void } {
  const server = Bun.serve<{ selfId: string | null }>({
    hostname: config.host,
    port: config.port,
    fetch(req, server) {
      // Validate access token if configured
      if (config.accessToken) {
        const url = new URL(req.url)
        const paramToken = url.searchParams.get('access_token')
        const headerAuth = req.headers.get('Authorization')
        const headerToken = headerAuth?.startsWith('Bearer ')
          ? headerAuth.slice(7)
          : headerAuth?.startsWith('Token ')
            ? headerAuth.slice(6)
            : null
        const token = paramToken || headerToken
        if (token !== config.accessToken) {
          return new Response('Unauthorized', { status: 401 })
        }
      }

      const selfId = req.headers.get('X-Self-ID')
      const upgraded = server.upgrade(req, {
        data: { selfId },
      })
      if (!upgraded) {
        return new Response('WebSocket upgrade failed', { status: 400 })
      }
    },
    websocket: {
      open(ws) {
        const id = ws.data.selfId ?? 'unknown'
        console.error(`[onebot-v11] Connection established (self_id: ${id})`)
        activate((data) => ws.send(data))
      },
      message(_ws, raw) {
        const str = typeof raw === 'string' ? raw : new TextDecoder().decode(raw)
        handleRawMessage(str, onEvent)
      },
      close() {
        deactivate()
        console.error('[onebot-v11] Connection closed')
      },
    },
  })

  console.error(`[onebot-v11] Reverse WebSocket listening on ws://${config.host}:${config.port}`)
  return { stop: () => server.stop() }
}

// ---- Public entry point ---------------------------------------------------

/** Start the WebSocket transport. Uses forward WS if config.url is set, reverse WS otherwise. */
export function startWsServer(
  config: ChannelConfig,
  onEvent: (event: OnebotEvent) => void,
): { stop: () => void } {
  if (config.url) {
    return startForwardWs(config, onEvent)
  }
  return startReverseWs(config, onEvent)
}
