import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "..", "token_usage.db");

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS api_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id TEXT UNIQUE,
    timestamp TEXT NOT NULL DEFAULT (datetime('now')),
    model TEXT NOT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    cache_creation_input_tokens INTEGER NOT NULL DEFAULT 0,
    cache_read_input_tokens INTEGER NOT NULL DEFAULT 0,
    stop_reason TEXT,
    conversation_id TEXT,
    label TEXT,
    system_prompt_tokens INTEGER NOT NULL DEFAULT 0,
    input_cost_usd REAL NOT NULL DEFAULT 0,
    output_cost_usd REAL NOT NULL DEFAULT 0,
    total_cost_usd REAL NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0
  );

  CREATE INDEX IF NOT EXISTS idx_timestamp ON api_requests(timestamp);
  CREATE INDEX IF NOT EXISTS idx_model ON api_requests(model);
  CREATE INDEX IF NOT EXISTS idx_conversation ON api_requests(conversation_id);
`);

// Model pricing (per million tokens)
const MODEL_PRICING: Record<string, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  "claude-opus-4-6":       { input: 5.00,  output: 25.00, cacheWrite: 6.25,  cacheRead: 0.50 },
  "claude-sonnet-4-6":     { input: 3.00,  output: 15.00, cacheWrite: 3.75,  cacheRead: 0.30 },
  "claude-haiku-4-5":      { input: 1.00,  output: 5.00,  cacheWrite: 1.25,  cacheRead: 0.10 },
  "claude-opus-4-5":       { input: 15.00, output: 75.00, cacheWrite: 18.75, cacheRead: 1.50 },
  "claude-sonnet-4-5":     { input: 3.00,  output: 15.00, cacheWrite: 3.75,  cacheRead: 0.30 },
  "claude-sonnet-4-0":     { input: 3.00,  output: 15.00, cacheWrite: 3.75,  cacheRead: 0.30 },
  "claude-opus-4-0":       { input: 15.00, output: 75.00, cacheWrite: 18.75, cacheRead: 1.50 },
};

function getDefaultPricing() {
  return { input: 3.00, output: 15.00, cacheWrite: 3.75, cacheRead: 0.30 };
}

function getPricing(model: string) {
  // Try exact match first, then prefix match
  if (MODEL_PRICING[model]) return MODEL_PRICING[model];
  for (const [key, pricing] of Object.entries(MODEL_PRICING)) {
    if (model.startsWith(key)) return pricing;
  }
  return getDefaultPricing();
}

function calculateCost(model: string, inputTokens: number, outputTokens: number, cacheCreation: number, cacheRead: number) {
  const pricing = getPricing(model);
  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  const cacheWriteCost = (cacheCreation / 1_000_000) * pricing.cacheWrite;
  const cacheReadCost = (cacheRead / 1_000_000) * pricing.cacheRead;
  return {
    inputCost: inputCost + cacheWriteCost + cacheReadCost,
    outputCost,
    totalCost: inputCost + outputCost + cacheWriteCost + cacheReadCost,
  };
}

// --- Insert ---

const insertStmt = db.prepare(`
  INSERT INTO api_requests (
    request_id, timestamp, model, input_tokens, output_tokens,
    cache_creation_input_tokens, cache_read_input_tokens,
    stop_reason, conversation_id, label,
    input_cost_usd, output_cost_usd, total_cost_usd, duration_ms
  ) VALUES (
    @request_id, @timestamp, @model, @input_tokens, @output_tokens,
    @cache_creation_input_tokens, @cache_read_input_tokens,
    @stop_reason, @conversation_id, @label,
    @input_cost_usd, @output_cost_usd, @total_cost_usd, @duration_ms
  )
`);

export function logRequest(data: {
  request_id: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  stop_reason?: string;
  conversation_id?: string;
  label?: string;
  duration_ms?: number;
}) {
  const costs = calculateCost(
    data.model,
    data.input_tokens,
    data.output_tokens,
    data.cache_creation_input_tokens ?? 0,
    data.cache_read_input_tokens ?? 0
  );

  insertStmt.run({
    request_id: data.request_id,
    timestamp: new Date().toISOString(),
    model: data.model,
    input_tokens: data.input_tokens,
    output_tokens: data.output_tokens,
    cache_creation_input_tokens: data.cache_creation_input_tokens ?? 0,
    cache_read_input_tokens: data.cache_read_input_tokens ?? 0,
    stop_reason: data.stop_reason ?? null,
    conversation_id: data.conversation_id ?? null,
    label: data.label ?? null,
    input_cost_usd: costs.inputCost,
    output_cost_usd: costs.outputCost,
    total_cost_usd: costs.totalCost,
    duration_ms: data.duration_ms ?? 0,
  });
}

// --- Analytics Queries ---

export function getSummaryStats(startDate: string, endDate: string) {
  return db.prepare(`
    SELECT
      COUNT(*) as total_requests,
      COALESCE(SUM(input_tokens), 0) as total_input_tokens,
      COALESCE(SUM(output_tokens), 0) as total_output_tokens,
      COALESCE(SUM(input_tokens + output_tokens), 0) as total_tokens,
      COALESCE(SUM(cache_creation_input_tokens), 0) as total_cache_write_tokens,
      COALESCE(SUM(cache_read_input_tokens), 0) as total_cache_read_tokens,
      COALESCE(SUM(total_cost_usd), 0) as total_cost,
      COALESCE(SUM(input_cost_usd), 0) as total_input_cost,
      COALESCE(SUM(output_cost_usd), 0) as total_output_cost,
      COALESCE(AVG(input_tokens + output_tokens), 0) as avg_tokens_per_request,
      COALESCE(AVG(duration_ms), 0) as avg_duration_ms
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
  `).get(startDate, endDate);
}

export function getUsageOverTime(startDate: string, endDate: string, granularity: "hour" | "day" | "week") {
  const groupExpr =
    granularity === "hour"
      ? "strftime('%Y-%m-%dT%H:00:00', timestamp)"
      : granularity === "week"
        ? "strftime('%Y-%W', timestamp)"
        : "date(timestamp)";

  return db.prepare(`
    SELECT
      ${groupExpr} as period,
      COUNT(*) as requests,
      SUM(input_tokens) as input_tokens,
      SUM(output_tokens) as output_tokens,
      SUM(input_tokens + output_tokens) as total_tokens,
      SUM(total_cost_usd) as total_cost
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
    GROUP BY period
    ORDER BY period
  `).all(startDate, endDate);
}

export function getUsageByModel(startDate: string, endDate: string) {
  return db.prepare(`
    SELECT
      model,
      COUNT(*) as requests,
      SUM(input_tokens) as input_tokens,
      SUM(output_tokens) as output_tokens,
      SUM(input_tokens + output_tokens) as total_tokens,
      SUM(total_cost_usd) as total_cost,
      AVG(input_tokens + output_tokens) as avg_tokens_per_request
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
    GROUP BY model
    ORDER BY total_cost DESC
  `).all(startDate, endDate);
}

export function getTopConversations(startDate: string, endDate: string, limit = 20) {
  return db.prepare(`
    SELECT
      COALESCE(conversation_id, 'unlabeled-' || id) as conversation_id,
      COALESCE(label, conversation_id, 'Request #' || id) as label,
      COUNT(*) as requests,
      SUM(input_tokens) as input_tokens,
      SUM(output_tokens) as output_tokens,
      SUM(input_tokens + output_tokens) as total_tokens,
      SUM(total_cost_usd) as total_cost,
      MIN(timestamp) as first_request,
      MAX(timestamp) as last_request
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
    GROUP BY COALESCE(conversation_id, 'unlabeled-' || id)
    ORDER BY total_tokens DESC
    LIMIT ?
  `).all(startDate, endDate, limit);
}

export function getRecentRequests(limit = 50) {
  return db.prepare(`
    SELECT
      request_id, timestamp, model,
      input_tokens, output_tokens,
      cache_creation_input_tokens, cache_read_input_tokens,
      stop_reason, conversation_id, label,
      total_cost_usd, duration_ms
    FROM api_requests
    ORDER BY timestamp DESC
    LIMIT ?
  `).all(limit);
}

export function getHourlyHeatmap(startDate: string, endDate: string) {
  return db.prepare(`
    SELECT
      CAST(strftime('%w', timestamp) AS INTEGER) as day_of_week,
      CAST(strftime('%H', timestamp) AS INTEGER) as hour_of_day,
      COUNT(*) as requests,
      SUM(input_tokens + output_tokens) as total_tokens
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
    GROUP BY day_of_week, hour_of_day
  `).all(startDate, endDate);
}

export function getCostBreakdown(startDate: string, endDate: string) {
  return db.prepare(`
    SELECT
      model,
      SUM(input_cost_usd) as input_cost,
      SUM(output_cost_usd) as output_cost,
      SUM(total_cost_usd) as total_cost,
      SUM(input_tokens) as input_tokens,
      SUM(output_tokens) as output_tokens,
      SUM(cache_creation_input_tokens) as cache_write_tokens,
      SUM(cache_read_input_tokens) as cache_read_tokens
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
    GROUP BY model
    ORDER BY total_cost DESC
  `).all(startDate, endDate);
}

export function getDailyTrend(days = 30) {
  return db.prepare(`
    SELECT
      date(timestamp) as date,
      COUNT(*) as requests,
      SUM(input_tokens + output_tokens) as total_tokens,
      SUM(total_cost_usd) as total_cost
    FROM api_requests
    WHERE timestamp >= date('now', '-' || ? || ' days')
    GROUP BY date(timestamp)
    ORDER BY date
  `).all(days);
}

export function getStopReasonBreakdown(startDate: string, endDate: string) {
  return db.prepare(`
    SELECT
      COALESCE(stop_reason, 'unknown') as stop_reason,
      COUNT(*) as count,
      SUM(input_tokens + output_tokens) as total_tokens
    FROM api_requests
    WHERE timestamp >= ? AND timestamp < ?
    GROUP BY stop_reason
    ORDER BY count DESC
  `).all(startDate, endDate);
}

export { db, getPricing, MODEL_PRICING };
