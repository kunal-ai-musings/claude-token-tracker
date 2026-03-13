const BASE = "/api";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function getSummary(range: string) {
  return fetchJson<any>(`/analytics/summary?range=${range}`);
}

export async function getOverTime(range: string) {
  return fetchJson<any[]>(`/analytics/over-time?range=${range}`);
}

export async function getByModel(range: string) {
  return fetchJson<any[]>(`/analytics/by-model?range=${range}`);
}

export async function getConversations(range: string) {
  return fetchJson<any[]>(`/analytics/conversations?range=${range}`);
}

export async function getRecent(limit = 50) {
  return fetchJson<any[]>(`/analytics/recent?limit=${limit}`);
}

export async function getHeatmap(range: string) {
  return fetchJson<any[]>(`/analytics/heatmap?range=${range}`);
}

export async function getCostBreakdown(range: string) {
  return fetchJson<any[]>(`/analytics/cost-breakdown?range=${range}`);
}

export async function getDailyTrend(days = 30) {
  return fetchJson<any[]>(`/analytics/daily-trend?days=${days}`);
}

export async function getStopReasons(range: string) {
  return fetchJson<any[]>(`/analytics/stop-reasons?range=${range}`);
}

export async function seedDemo() {
  const res = await fetch(`${BASE}/seed-demo`, { method: "POST" });
  return res.json();
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function formatCost(n: number): string {
  if (n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}
