import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatTokens } from "../lib/api";

interface Props {
  summary: {
    total_input_tokens: number;
    total_output_tokens: number;
    total_cache_write_tokens: number;
    total_cache_read_tokens: number;
  };
}

const COLORS = ["#3b82f6", "#f97316", "#22c55e", "#a855f7"];

export default function TokenBreakdown({ summary }: Props) {
  const data = [
    { name: "Input", value: summary.total_input_tokens, color: COLORS[0] },
    { name: "Output", value: summary.total_output_tokens, color: COLORS[1] },
    { name: "Cache Write", value: summary.total_cache_write_tokens, color: COLORS[2] },
    { name: "Cache Read", value: summary.total_cache_read_tokens, color: COLORS[3] },
  ].filter((d) => d.value > 0);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Token Breakdown</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#111827",
                border: "1px solid #374151",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value: number) => [formatTokens(value), "Tokens"]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-2 mt-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
              <span className="text-gray-400">{item.name}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-gray-300 font-medium">{formatTokens(item.value)}</span>
              <span className="text-gray-600 w-10 text-right">
                {total > 0 ? `${((item.value / total) * 100).toFixed(0)}%` : "0%"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
