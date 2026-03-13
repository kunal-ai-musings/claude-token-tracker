import { formatTokens } from "../lib/api";

interface Props {
  data: Array<{
    stop_reason: string;
    count: number;
    total_tokens: number;
  }>;
}

const REASON_INFO: Record<string, { label: string; color: string; description: string }> = {
  end_turn: {
    label: "End Turn",
    color: "bg-green-500",
    description: "Normal completion",
  },
  max_tokens: {
    label: "Max Tokens",
    color: "bg-red-500",
    description: "Hit token limit — response was truncated",
  },
  tool_use: {
    label: "Tool Use",
    color: "bg-blue-500",
    description: "Stopped to call a tool",
  },
  stop_sequence: {
    label: "Stop Sequence",
    color: "bg-yellow-500",
    description: "Hit a custom stop sequence",
  },
  unknown: {
    label: "Unknown",
    color: "bg-gray-500",
    description: "No stop reason recorded",
  },
};

export default function StopReasons({ data }: Props) {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Stop Reasons</h3>
      <div className="space-y-3">
        {data.map((item) => {
          const info = REASON_INFO[item.stop_reason] ?? REASON_INFO.unknown;
          const pct = total > 0 ? (item.count / total) * 100 : 0;

          return (
            <div key={item.stop_reason}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${info.color}`} />
                  <span className="text-xs text-gray-300 font-medium">{info.label}</span>
                </div>
                <span className="text-xs text-gray-400">{item.count} ({pct.toFixed(0)}%)</span>
              </div>
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${info.color} rounded-full transition-all`}
                  style={{ width: `${pct}%`, opacity: 0.7 }}
                />
              </div>
              <div className="flex justify-between mt-0.5">
                <span className="text-[10px] text-gray-600">{info.description}</span>
                <span className="text-[10px] text-gray-600">{formatTokens(item.total_tokens)} tokens</span>
              </div>
            </div>
          );
        })}
      </div>

      {data.some((d) => d.stop_reason === "max_tokens" && d.count > 0) && (
        <div className="mt-4 p-3 bg-red-950/30 border border-red-900/40 rounded-lg">
          <p className="text-[11px] text-red-300 font-medium mb-1">Token Limit Hits Detected</p>
          <p className="text-[10px] text-red-400/70">
            Some responses were truncated. Consider increasing max_tokens or
            reducing input size to avoid incomplete responses.
          </p>
        </div>
      )}
    </div>
  );
}
