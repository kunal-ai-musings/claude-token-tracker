import { formatTokens, formatCost, formatDuration } from "../lib/api";

interface Props {
  data: Array<{
    request_id: string;
    timestamp: string;
    model: string;
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens: number;
    cache_read_input_tokens: number;
    stop_reason: string;
    conversation_id: string | null;
    label: string | null;
    total_cost_usd: number;
    duration_ms: number;
  }>;
}

function shortModel(model: string): string {
  return model.replace("claude-", "").replace(/-\d{8}$/, "");
}

function stopBadge(reason: string) {
  const colors: Record<string, string> = {
    end_turn: "bg-green-900/40 text-green-400 border-green-800",
    max_tokens: "bg-red-900/40 text-red-400 border-red-800",
    tool_use: "bg-blue-900/40 text-blue-400 border-blue-800",
    stop_sequence: "bg-yellow-900/40 text-yellow-400 border-yellow-800",
  };
  const cls = colors[reason] ?? "bg-gray-800 text-gray-400 border-gray-700";
  return (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${cls}`}>
      {reason}
    </span>
  );
}

function timeAgo(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function RecentRequests({ data }: Props) {
  if (!data.length) return null;

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Recent Requests</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-500 border-b border-gray-800">
              <th className="text-left py-2 px-2 font-medium">Time</th>
              <th className="text-left py-2 px-2 font-medium">Model</th>
              <th className="text-right py-2 px-2 font-medium">Input</th>
              <th className="text-right py-2 px-2 font-medium">Output</th>
              <th className="text-right py-2 px-2 font-medium">Cache</th>
              <th className="text-left py-2 px-2 font-medium">Stop</th>
              <th className="text-right py-2 px-2 font-medium">Cost</th>
              <th className="text-right py-2 px-2 font-medium">Latency</th>
              <th className="text-left py-2 px-2 font-medium">Label</th>
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 30).map((req) => (
              <tr key={req.request_id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="py-2 px-2 text-gray-400 whitespace-nowrap">{timeAgo(req.timestamp)}</td>
                <td className="py-2 px-2">
                  <span className="text-gray-300 font-mono">{shortModel(req.model)}</span>
                </td>
                <td className="text-right py-2 px-2 text-blue-400">{formatTokens(req.input_tokens)}</td>
                <td className="text-right py-2 px-2 text-orange-400">{formatTokens(req.output_tokens)}</td>
                <td className="text-right py-2 px-2 text-green-400">
                  {req.cache_read_input_tokens > 0 ? formatTokens(req.cache_read_input_tokens) : "—"}
                </td>
                <td className="py-2 px-2">{req.stop_reason ? stopBadge(req.stop_reason) : "—"}</td>
                <td className="text-right py-2 px-2 text-amber-400">{formatCost(req.total_cost_usd)}</td>
                <td className="text-right py-2 px-2 text-gray-400">{formatDuration(req.duration_ms)}</td>
                <td className="py-2 px-2 text-gray-500 truncate max-w-[120px]">{req.label ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
