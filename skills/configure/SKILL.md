---
name: onebot-v11:configure
description: Set up the OneBot V11 channel — create or update config.json, verify connection settings. Use when the user wants to configure QQ bot connection, change ports/host, set tokens, set selfId, or troubleshoot connection issues.
---

# OneBot V11 Channel Configuration

Guide the user through configuring the OneBot V11 channel plugin.

## Config file

`~/.claude/channels/onebot-v11/config.json`

## Fields

| Field | Type | Description |
|-------|------|-------------|
| `url` | string | Forward WS URL (e.g. `ws://127.0.0.1:3001/`). If set, connects as client. Leave empty for reverse WS. |
| `host` | string | Reverse WS listen host. Default: `127.0.0.1`. Only used when `url` is empty. |
| `port` | number | Reverse WS listen port. Default: `6700`. Only used when `url` is empty. |
| `accessToken` | string | Shared secret for authentication. Must match the OneBot implementation's token. |
| `selfId` | string | Bot's own QQ ID. Required for @-mention detection in groups. |
| `mentionPatterns` | string[] | Regex patterns that trigger the bot in groups (in addition to @-mentions). |

## Steps

1. Read the current config if it exists: `~/.claude/channels/onebot-v11/config.json`
2. Ask the user for their OneBot implementation (NapCat, LLOneBot, go-cqhttp, etc.)
3. Determine connection mode:
   - **Forward WS** (recommended): Plugin connects to the OneBot implementation's WS endpoint. Set `url`.
   - **Reverse WS**: Plugin listens; the OneBot implementation connects to it. Leave `url` empty.
4. Collect: access token, bot QQ ID (`selfId`), endpoint URL or port
5. Write the config file
6. Tell the user to restart Claude Code or the channel server to apply changes

## Example config (forward WS with NapCat)

```json
{
  "url": "ws://127.0.0.1:3001/",
  "host": "127.0.0.1",
  "port": 6700,
  "accessToken": "your-secret-token",
  "selfId": "123456789",
  "mentionPatterns": []
}
```

## Troubleshooting

- **Connection refused**: Check the OneBot implementation is running and the URL/port is correct
- **Token verification failed**: Ensure `accessToken` matches the token in NapCat/go-cqhttp config
- **Proxy interference**: The plugin auto-clears proxy env vars for localhost connections, but if issues persist, check `ALL_PROXY`, `HTTP_PROXY`, `HTTPS_PROXY`
- **Group messages not arriving**: Verify `selfId` is set correctly — it's needed for @-mention detection
