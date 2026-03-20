# OneBot V11 Claude Code Channel

A [Claude Code](https://docs.anthropic.com/en/docs/claude-code) channel plugin that bridges QQ messages via the [OneBot V11](https://github.com/botuniverse/onebot-11) protocol. Works with [NapCat](https://github.com/NapNeko/NapCatQQ), LLOneBot, go-cqhttp, and other OneBot V11 implementations.

Built on the [Claude Code Channels API](https://code.claude.com/docs/en/channels-reference).

## Prerequisites

- [Bun](https://bun.sh/) runtime
- A running OneBot V11 implementation with WebSocket enabled

## Install

```bash
git clone https://github.com/Gennadiyev/onebot-v11-claude-channel.git
cd onebot-v11-claude-channel
bun install
claude plugin add .
```

## Configure

Create `~/.claude/channels/onebot-v11/config.json`:

```json
{
  "url": "ws://127.0.0.1:3001/",
  "host": "127.0.0.1",
  "port": 6700,
  "accessToken": "your-token",
  "selfId": "your-bot-qq-id",
  "mentionPatterns": []
}
```

| Field | Description |
|-------|-------------|
| `url` | Forward WS endpoint. Leave empty for reverse WS mode. |
| `host` / `port` | Reverse WS listen address (used when `url` is empty). |
| `accessToken` | Shared secret matching your OneBot implementation. |
| `selfId` | Bot's QQ ID, needed for @-mention detection in groups. |
| `mentionPatterns` | Additional regex patterns to trigger the bot in groups. |

## Access Control

Access is managed via `~/.claude/channels/onebot-v11/access.json` or through the built-in MCP tools (`access_status`, `access_add`, `access_remove`, `access_approve`, `access_set_policy`).

- **DM policy**: `pairing` (default, requires code approval), `allowlist`, or `disabled`
- **Groups**: Per-group allowlists with optional @-mention requirement

## License

MIT
