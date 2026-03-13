import express from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";
import {
  logRequest,
  getSummaryStats,
  getUsageOverTime,
  getUsageByModel,
  getTopConversations,
  getRecentRequests,
  getHourlyHeatmap,
  getCostBreakdown,
  getDailyTrend,
  getStopReasonBreakdown,
  MODEL_PRICING,
} from "./db.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT ?? 3456;

// ---------- Claude API Proxy ----------

app.post("/api/v1/messages", async (req, res) => {
  const apiKey = req.headers["x-api-key"] as string ?? process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(401).json({ error: "Missing API key. Set ANTHROPIC_API_KEY or pass x-api-key header." });
    return;
  }

  const client = new Anthropic({ apiKey });
  const startTime = Date.now();
  const conversationId = req.headers["x-conversation-id"] as string | undefined;
  const label = req.headers["x-label"] as string | undefined;

  try {
    const body = req.body;
    const response = await client.messages.create(body);

    const duration = Date.now() - startTime;
    const usage = (response as any).usage ?? {};

    logRequest({
      request_id: (response as any).id ?? `req_${Date.now()}`,
      model: body.model ?? "unknown",
      input_tokens: usage.input_tokens ?? 0,
      output_tokens: usage.output_tokens ?? 0,
      cache_creation_input_tokens: usage.cache_creation_input_tokens ?? 0,
      cache_read_input_tokens: usage.cache_read_input_tokens ?? 0,
      stop_reason: (response as any).stop_reason,
      conversation_id: conversationId,
      label,
      duration_ms: duration,
    });

    res.json(response);
  } catch (err: any) {
    const status = err?.status ?? 500;
    res.status(status).json({
      error: err?.message ?? "Proxy error",
      type: err?.error?.type,
    });
  }
});

// ---------- Manual Log Endpoint ----------
// For logging usage from existing code without proxying

app.post("/api/log", (req, res) => {
  try {
    const {
      request_id, model, input_tokens, output_tokens,
      cache_creation_input_tokens, cache_read_input_tokens,
      stop_reason, conversation_id, label, duration_ms,
    } = req.body;

    logRequest({
      request_id: request_id ?? `manual_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      model: model ?? "unknown",
      input_tokens: input_tokens ?? 0,
      output_tokens: output_tokens ?? 0,
      cache_creation_input_tokens,
      cache_read_input_tokens,
      stop_reason,
      conversation_id,
      label,
      duration_ms,
    });

    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- Analytics Endpoints ----------

function parseDateRange(req: express.Request) {
  const range = (req.query.range as string) ?? "7d";
  const now = new Date();
  let startDate: Date;

  switch (range) {
    case "1h":
      startDate = new Date(now.getTime() - 60 * 60 * 1000);
      break;
    case "24h":
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case "7d":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "30d":
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case "90d":
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case "all":
      startDate = new Date("2020-01-01");
      break;
    default:
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }

  const granularity: "hour" | "day" | "week" =
    range === "1h" || range === "24h" ? "hour" : range === "90d" || range === "all" ? "week" : "day";

  return {
    startDate: startDate.toISOString(),
    endDate: now.toISOString(),
    granularity,
  };
}

app.get("/api/analytics/summary", (req, res) => {
  const { startDate, endDate } = parseDateRange(req);
  res.json(getSummaryStats(startDate, endDate));
});

app.get("/api/analytics/over-time", (req, res) => {
  const { startDate, endDate, granularity } = parseDateRange(req);
  res.json(getUsageOverTime(startDate, endDate, granularity));
});

app.get("/api/analytics/by-model", (req, res) => {
  const { startDate, endDate } = parseDateRange(req);
  res.json(getUsageByModel(startDate, endDate));
});

app.get("/api/analytics/conversations", (req, res) => {
  const { startDate, endDate } = parseDateRange(req);
  const limit = parseInt(req.query.limit as string) || 20;
  res.json(getTopConversations(startDate, endDate, limit));
});

app.get("/api/analytics/recent", (req, res) => {
  const limit = parseInt(req.query.limit as string) || 50;
  res.json(getRecentRequests(limit));
});

app.get("/api/analytics/heatmap", (req, res) => {
  const { startDate, endDate } = parseDateRange(req);
  res.json(getHourlyHeatmap(startDate, endDate));
});

app.get("/api/analytics/cost-breakdown", (req, res) => {
  const { startDate, endDate } = parseDateRange(req);
  res.json(getCostBreakdown(startDate, endDate));
});

app.get("/api/analytics/daily-trend", (req, res) => {
  const days = parseInt(req.query.days as string) || 30;
  res.json(getDailyTrend(days));
});

app.get("/api/analytics/stop-reasons", (req, res) => {
  const { startDate, endDate } = parseDateRange(req);
  res.json(getStopReasonBreakdown(startDate, endDate));
});

app.get("/api/analytics/pricing", (_req, res) => {
  res.json(MODEL_PRICING);
});

// ---------- Token Estimator ----------

app.post("/api/estimate", async (req, res) => {
  const apiKey = req.headers["x-api-key"] as string ?? process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(401).json({ error: "Missing API key" });
    return;
  }

  try {
    const client = new Anthropic({ apiKey });
    const countResponse = await client.messages.countTokens({
      model: req.body.model ?? "claude-sonnet-4-6",
      messages: req.body.messages ?? [],
      system: req.body.system,
      tools: req.body.tools,
    });
    res.json(countResponse);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- Seed demo data endpoint ----------

app.post("/api/seed-demo", (_req, res) => {
  const models = ["claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5"];
  const stopReasons = ["end_turn", "end_turn", "end_turn", "max_tokens", "tool_use"];
  const conversations = ["chat-1", "chat-2", "chat-3", "code-review", "writing", "analysis", "debug-session"];
  const labels = ["General Chat", "Code Review", "Creative Writing", "Data Analysis", "Bug Fixing", "Planning", "Research"];

  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  for (let i = 0; i < 150; i++) {
    const model = models[Math.floor(Math.random() * models.length)];
    const convIdx = Math.floor(Math.random() * conversations.length);
    const inputTokens = Math.floor(Math.random() * 8000) + 200;
    const outputTokens = Math.floor(Math.random() * 4000) + 50;
    const cacheWrite = Math.random() > 0.7 ? Math.floor(Math.random() * 2000) : 0;
    const cacheRead = Math.random() > 0.5 ? Math.floor(Math.random() * 3000) : 0;
    const randomOffset = Math.floor(Math.random() * sevenDaysMs);
    const timestamp = new Date(now - randomOffset);

    try {
      logRequest({
        request_id: `demo_${i}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        model,
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        cache_creation_input_tokens: cacheWrite,
        cache_read_input_tokens: cacheRead,
        stop_reason: stopReasons[Math.floor(Math.random() * stopReasons.length)],
        conversation_id: conversations[convIdx],
        label: labels[convIdx],
        duration_ms: Math.floor(Math.random() * 15000) + 500,
      });
    } catch {
      // skip duplicate IDs
    }
  }

  res.json({ ok: true, message: "Seeded ~150 demo requests" });
});

app.listen(PORT, () => {
  console.log(`\n  Token Tracker API running on http://localhost:${PORT}`);
  console.log(`  Dashboard available at  http://localhost:5173\n`);
  console.log(`  Proxy endpoint:  POST http://localhost:${PORT}/api/v1/messages`);
  console.log(`  Manual log:      POST http://localhost:${PORT}/api/log`);
  console.log(`  Seed demo data:  POST http://localhost:${PORT}/api/seed-demo\n`);
});
