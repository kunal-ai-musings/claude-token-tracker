import { useState, useEffect, useCallback } from "react";
import {
  getSummary, getOverTime, getByModel, getConversations,
  getRecent, getHeatmap, getCostBreakdown, getStopReasons,
  seedDemo,
} from "./lib/api";
import StatsCards from "./components/StatsCards";
import UsageOverTime from "./components/UsageOverTime";
import TokenBreakdown from "./components/TokenBreakdown";
import ModelUsage from "./components/ModelUsage";
import CostTracker from "./components/CostTracker";
import ConversationList from "./components/ConversationList";
import Heatmap from "./components/Heatmap";
import RecentRequests from "./components/RecentRequests";
import StopReasons from "./components/StopReasons";

const RANGES = [
  { label: "1H", value: "1h" },
  { label: "24H", value: "24h" },
  { label: "7D", value: "7d" },
  { label: "30D", value: "30d" },
  { label: "90D", value: "90d" },
  { label: "All", value: "all" },
];

export default function App() {
  const [range, setRange] = useState("7d");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [summary, overTime, byModel, conversations, recent, heatmap, costBreakdown, stopReasons] =
        await Promise.all([
          getSummary(range),
          getOverTime(range),
          getByModel(range),
          getConversations(range),
          getRecent(),
          getHeatmap(range),
          getCostBreakdown(range),
          getStopReasons(range),
        ]);
      setData({ summary, overTime, byModel, conversations, recent, heatmap, costBreakdown, stopReasons });
    } catch (err) {
      console.error("Failed to load analytics:", err);
    }
    setLoading(false);
  }, [range]);

  useEffect(() => { loadData(); }, [loadData]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(loadData, 30_000);
    return () => clearInterval(interval);
  }, [loadData]);

  async function handleSeedDemo() {
    setSeeding(true);
    await seedDemo();
    await loadData();
    setSeeding(false);
  }

  const isEmpty = data?.summary?.total_requests === 0;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              T
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">Claude Token Tracker</h1>
              <p className="text-xs text-gray-500">Deep usage analytics</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Range Selector */}
            <div className="flex bg-gray-900 rounded-lg p-0.5 border border-gray-800">
              {RANGES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setRange(r.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                    range === r.value
                      ? "bg-orange-600 text-white shadow-sm"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="px-3 py-1.5 text-xs bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 border border-gray-700 transition-colors disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Empty State */}
        {isEmpty && !loading && (
          <div className="text-center py-20 bg-gray-900/50 rounded-2xl border border-gray-800">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-800 rounded-2xl flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">No usage data yet</h2>
            <p className="text-gray-400 mb-2 max-w-md mx-auto">
              Route your Claude API calls through this proxy to start tracking, or load demo data to explore the dashboard.
            </p>
            <p className="text-gray-500 text-sm mb-6 font-mono">
              POST http://localhost:3456/api/v1/messages
            </p>
            <button
              onClick={handleSeedDemo}
              disabled={seeding}
              className="px-6 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-500 font-medium transition-colors disabled:opacity-50"
            >
              {seeding ? "Seeding..." : "Load Demo Data"}
            </button>
          </div>
        )}

        {/* Dashboard */}
        {data && !isEmpty && (
          <>
            <StatsCards summary={data.summary} />

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2">
                <UsageOverTime data={data.overTime} />
              </div>
              <TokenBreakdown summary={data.summary} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <CostTracker data={data.costBreakdown} />
              <ModelUsage data={data.byModel} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2">
                <Heatmap data={data.heatmap} />
              </div>
              <StopReasons data={data.stopReasons} />
            </div>

            <ConversationList data={data.conversations} />
            <RecentRequests data={data.recent} />
          </>
        )}
      </main>
    </div>
  );
}
