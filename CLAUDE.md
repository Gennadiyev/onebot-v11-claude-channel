# Onebot V11 Claude Code Channel

A Claude Code channel plugin that bridges QQ messages via the Onebot V11 protocol (reverse WebSocket).

## Architecture

- **Entry point**: `src/index.ts` — MCP server + event dispatcher
- **WebSocket**: `src/ws.ts` — reverse WS server, accepts Onebot V11 connections, bidirectional API calls
- **Access control**: `src/access.ts` — sender allowlist + pairing flow, state in `~/.claude/channels/onebot-v11/access.json`
- **Config**: `src/config.ts` — loads `~/.claude/channels/onebot-v11/config.json`
- **Message utils**: `src/message.ts` — segment rendering, mention detection, text extraction
- **Types**: `src/types.ts` — Onebot V11 protocol types (events, segments, API)
- **Protocol spec**: `spec/` — cloned `botuniverse/onebot-11` repo for reference

## Key files for future work

| Task | Read these files |
|------|-----------------|
| Add new message segment types | `src/types.ts`, `src/message.ts` |
| Modify access/pairing logic | `src/access.ts`, `src/index.ts` (handlePrivateMessage) |
| Add new MCP tools | `src/index.ts` (ListToolsRequestSchema, CallToolRequestSchema handlers) |
| Change WS behavior or auth | `src/ws.ts`, `src/config.ts` |
| Understand Onebot V11 protocol | `spec/` (especially `spec/event/`, `spec/api/public.md`, `spec/message/segment.md`) |

## Config files (runtime)

- `~/.claude/channels/onebot-v11/config.json` — host, port, accessToken, selfId, mentionPatterns
- `~/.claude/channels/onebot-v11/access.json` — dmPolicy, allowFrom, groups, pending

## Commands

- `bun install` — install dependencies
- `bun run dev` — run the channel server
- `bun run typecheck` — type-check without emitting
