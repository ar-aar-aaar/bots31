# Telegram Message Sender

A dependency-free Node.js project that sends a text message through the Telegram Bot API.

## Prerequisites

- Node.js 18 or newer
- A Telegram bot token from [@BotFather](https://t.me/BotFather)
- A destination chat ID

To find a chat/group ID, add the bot to the conversation and use a Telegram bot update or user ID lookup bot. The bot must be allowed to post in the target chat.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
3. Send a message:

```powershell
npm start -- "Hello from Node.js"
```

You can also omit the argument and set `TELEGRAM_MESSAGE` in `.env`:

```powershell
npm start
```

Environment variables can instead be supplied directly:

```powershell
$env:TELEGRAM_BOT_TOKEN="..."
$env:TELEGRAM_CHAT_ID="..."
npm start -- "Hello"
```

## Security

Keep `.env` private. It is ignored by Git and should never be committed.

## Netlify API

The serverless endpoint accepts `POST` requests with a JSON body:

```json
{
  "param": "valor recibido"
}
```

By default it sends:

```text
Nuevo llamado recibido. Parametro: valor recibido
```

Configure these environment variables in Netlify under **Site configuration > Environment variables**:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- Optional: `TELEGRAM_PARAM_NAME` (defaults to `param`)
- Optional: `TELEGRAM_MESSAGE_TEMPLATE` (defaults to `Nuevo llamado recibido. Parametro: {{param}}`)

The deployed endpoint is `/api/send`. Example:

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri "https://YOUR-SITE.netlify.app/api/send" `
  -ContentType "application/json" `
  -Body '{"param":"valor recibido"}'
```

For local Netlify development:

```powershell
npm install
npm run dev
```

Then call `http://localhost:8888/api/send`.

### Calls in real time

The function writes structured JSON entries with `console.log` for each request and Telegram result. In the Netlify dashboard, open **Logs** or the real-time function log stream available for your plan to inspect calls as they arrive. Real-time log availability and retention depend on the Netlify plan; avoid logging confidential parameter values.
