import { formatTokens, formatCost, formatDuration } from "../lib/api";

interface Props {
  summary: {
    total_requests: number;
    total_input_tokens: number;
    total_output_tokens: number;
    total_tokens: number;
    total_cache_write_tokens: number;
    total_cache_read_tokens: number;
    total_cost: number;
    avg_tokens_per_request: number;
    avg_duration_ms: number;
  };
}

export default function StatsCards({ summary }: Props) {
  const cards = [
    {
      label: "Total Tokens",
      value: formatTokens(summary.total_tokens),
      sub: `${formatTokens(summary.total_input_tokens)} in / ${formatTokens(summary.total_output_tokens)} out`,
      color: "from-blue-500 to-cyan-500",
    },
    {
      label: "Total Cost",
      value: formatCost(summary.total_cost),
      sub: `${summary.total_requests} requests`,
      color: "from-orange-500 to-amber-500",
    },
    {
      label: "Avg Tokens / Request",
      value: formatTokens(Math.round(summary.avg_tokens_per_request)),
      sub: `avg ${formatDuration(summary.avg_duration_ms)} latency`,
      color: "from-purple-500 to-pink-500",
    },
    {
      label: "Cache Savings",
      value: formatTokens(summary.total_cache_read_tokens),
      sub: `${formatTokens(summary.total_cache_write_tokens)} written to cache`,
      color: "from-green-500 to-emerald-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-gray-900/60 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors"
        >
          <div className="flex items-center gap-2 mb-3">
            <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${card.color}`} />
            <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">
              {card.label}
            </span>
          </div>
          <div className="text-2xl font-bold text-white mb-1">{card.value}</div>
          <div className="text-xs text-gray-500">{card.sub}</div>
        </div>
      ))}
    </div>
  );
}
