# Claude Token Tracker

A local analytics dashboard that tracks every token you spend with the Claude API. Understand exactly where your usage goes, which conversations cost the most, and how to stop running out of tokens.

![Stack](https://img.shields.io/badge/React-18-blue) ![Stack](https://img.shields.io/badge/Express-4-green) ![Stack](https://img.shields.io/badge/SQLite-local-orange) ![Stack](https://img.shields.io/badge/TypeScript-5-blue)

---

## Why This Exists

If you keep hitting Claude usage limits and getting locked out, you need visibility into **where your tokens actually go**. This app gives you that visibility with:

- Real-time tracking of every API call
- Input vs output token breakdowns
- Cost analysis per model and per conversation
- Detection of truncated responses (wasted tokens)
- Usage heatmaps showing your activity patterns

---

## Quick Start

### 1. Install

```bash
cd claude-token-tracker
npm install
```

### 2. Set your API key

```bash
# Windows (Command Prompt)
set ANTHROPIC_API_KEY=sk-ant-your-key-here

# Windows (PowerShell)
$env:ANTHROPIC_API_KEY = "sk-ant-your-key-here"

# macOS / Linux
export ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Or create a `.env` file (see `.env.example`).

### 3. Start the app

```bash
npm run dev
```

This starts both the backend (port 3456) and frontend (port 5173).

### 4. Open the dashboard

Navigate to **http://localhost:5173** in your browser.

### 5. Try it out

If you don't have existing API usage, click **"Load Demo Data"** on the empty dashboard to explore with sample data.

---

## How to Feed Data Into the Tracker

### Option A: API Proxy (Recommended)

Point your existing code at the tracker instead of the Anthropic API. The tracker logs every request then forwards it to Claude.

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  baseURL: "http://localhost:3456/api", // route through the tracker
});

// Use the SDK normally — everything is logged automatically
const response = await client.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 1024,
  messages: [{ role: "user", content: "Hello!" }],
});
```

**Tagging requests** — Pass custom headers to group requests in the dashboard:

```typescript
// These headers are optional but helpful for the dashboard
const response = await client.messages.create(
  {
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [{ role: "user", content: "Review this code" }],
  },
  {
    headers: {
      "x-conversation-id": "code-review-session-1",
      "x-label": "Code Review",
    },
  }
);
```

### Option B: Manual Logging

If you don't want to proxy requests, POST usage data after each API call:

```typescript
// After making a normal API call to Anthropic...
await fetch("http://localhost:3456/api/log", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    request_id: response.id,
    model: "claude-sonnet-4-6",
    input_tokens: response.usage.input_tokens,
    output_tokens: response.usage.output_tokens,
    cache_creation_input_tokens: response.usage.cache_creation_input_tokens,
    cache_read_input_tokens: response.usage.cache_read_input_tokens,
    stop_reason: response.stop_reason,
    conversation_id: "my-session",
    label: "My Chat",
    duration_ms: 1500,
  }),
});
```

### Option C: cURL / Quick Test

```bash
# Proxy a request through the tracker
curl -X POST http://localhost:3456/api/v1/messages \
  -H "Content-Type: application/json" \
  -H "x-api-key: sk-ant-your-key" \
  -H "x-conversation-id: test" \
  -H "x-label: Quick Test" \
  -d '{
    "model": "claude-haiku-4-5",
    "max_tokens": 256,
    "messages": [{"role": "user", "content": "Say hello in one sentence."}]
  }'
```

---

## Dashboard Panels

### Stats Cards
Four top-level metrics at a glance:
- **Total Tokens** — combined input + output with breakdown
- **Total Cost** — USD cost with request count
- **Avg Tokens / Request** — helps identify bloated prompts
- **Cache Savings** — tokens saved via prompt caching

### Usage Over Time
Stacked area chart showing input vs output tokens per time period. Use the time range selector (1H / 24H / 7D / 30D / 90D / All) to zoom in on different windows.

### Token Breakdown
Donut chart splitting your usage into:
- **Input tokens** (what you send to Claude)
- **Output tokens** (what Claude sends back)
- **Cache write tokens** (first-time cached content)
- **Cache read tokens** (reused cached content — this saves you money)

### Cost Breakdown
Bar chart showing input vs output cost per model. Output tokens cost 3-5x more than input tokens, so this shows you exactly where the money goes.

### Usage by Model
Compare which models you're using. If you're using Opus for simple tasks that Haiku could handle, this chart will make it obvious.

### Usage Heatmap
A GitHub-style heatmap showing when you make requests (day of week x hour of day). Useful for understanding your usage patterns and identifying peak hours.

### Stop Reasons
This panel is **critical for understanding token waste**:
- **end_turn** — Normal completion (good)
- **max_tokens** — Response was **truncated** because it hit the limit (bad — you paid for an incomplete answer)
- **tool_use** — Stopped to call a tool (normal for agents)

If you see a lot of `max_tokens` stops, you're burning tokens on incomplete responses. Either increase `max_tokens` or reduce your input size.

### Top Conversations
Table ranking conversations by total token usage. Shows input/output split with visual bars. Identifies which conversations are eating your budget.

### Recent Requests
Live feed of your last 30 API calls with:
- Model used
- Token counts (input / output / cache)
- Stop reason
- Cost
- Latency
- Labels

---

## Tips to Reduce Token Usage

Based on what the dashboard reveals, here are common optimizations:

### 1. If output tokens are dominant
- Set a lower `max_tokens` value
- Ask Claude to be concise in your system prompt
- Use structured outputs to avoid verbose responses

### 2. If input tokens are dominant
- Enable **prompt caching** for repeated system prompts or large documents
- Trim conversation history — don't send the full chat every time
- Summarize old messages before appending

### 3. If you see lots of `max_tokens` stops
- Increase `max_tokens` so Claude can finish its response
- Or reduce input size so there's room for the output

### 4. If expensive models are used for simple tasks
- Use `claude-haiku-4-5` ($1/$5 per M tokens) for classification, extraction, simple Q&A
- Reserve `claude-opus-4-6` ($5/$25 per M tokens) for complex reasoning

### 5. Use prompt caching aggressively
- Cache system prompts, large documents, few-shot examples
- The dashboard's "Cache Savings" card shows your savings

---

## API Endpoints Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/v1/messages` | POST | Claude API proxy — logs and forwards requests |
| `/api/log` | POST | Manually log usage data |
| `/api/estimate` | POST | Count tokens before sending (uses Anthropic's token counter) |
| `/api/seed-demo` | POST | Load ~150 sample requests for demo |
| `/api/analytics/summary` | GET | Summary stats (tokens, cost, averages) |
| `/api/analytics/over-time` | GET | Time series data |
| `/api/analytics/by-model` | GET | Usage grouped by model |
| `/api/analytics/conversations` | GET | Top conversations by usage |
| `/api/analytics/recent` | GET | Recent requests |
| `/api/analytics/heatmap` | GET | Hour-of-day x day-of-week matrix |
| `/api/analytics/cost-breakdown` | GET | Cost split by model and direction |
| `/api/analytics/stop-reasons` | GET | Stop reason distribution |

All analytics endpoints accept a `?range=` query parameter: `1h`, `24h`, `7d`, `30d`, `90d`, `all`.

---

## Model Pricing (built-in)

The tracker uses these rates to calculate costs automatically:

| Model | Input ($/1M tokens) | Output ($/1M tokens) |
|---|---|---|
| claude-opus-4-6 | $5.00 | $25.00 |
| claude-sonnet-4-6 | $3.00 | $15.00 |
| claude-haiku-4-5 | $1.00 | $5.00 |
| claude-opus-4-5 | $15.00 | $75.00 |
| claude-sonnet-4-5 | $3.00 | $15.00 |

---

## Tech Stack

- **Frontend**: React 19, Recharts, Tailwind CSS, Vite
- **Backend**: Express, TypeScript
- **Database**: SQLite (via better-sqlite3) — all data stays local
- **No cloud dependencies** — everything runs on your machine

---

## Scripts

```bash
npm run dev          # Start backend + frontend for development
npm run dev:server   # Start only the backend (port 3456)
npm run dev:client   # Start only the frontend (port 5173)
npm run build        # Build frontend for production
npm start            # Start production server
```

---

## Data Storage

All data is stored in `token_usage.db` (SQLite) in the project root. This file is gitignored by default. To reset your data, simply delete the file — it will be recreated on next startup.

---

## License

MIT
