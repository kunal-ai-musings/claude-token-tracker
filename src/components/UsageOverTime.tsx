import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { formatTokens } from "../lib/api";

interface Props {
  data: Array<{
    period: string;
    requests: number;
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
    total_cost: number;
  }>;
}

function formatPeriod(period: string): string {
  if (period.includes("T")) {
    // Hourly: show HH:MM
    return period.slice(11, 16);
  }
  if (period.includes("-") && period.length === 10) {
    // Daily: show Mon DD
    const d = new Date(period + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  return period;
}

export default function UsageOverTime({ data }: Props) {
  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Token Usage Over Time</h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="inputGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="outputGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis
              dataKey="period"
              tickFormatter={formatPeriod}
              tick={{ fill: "#6b7280", fontSize: 11 }}
              axisLine={{ stroke: "#374151" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatTokens(v)}
              tick={{ fill: "#6b7280", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={50}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#111827",
                border: "1px solid #374151",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              labelFormatter={formatPeriod}
              formatter={(value: number, name: string) => [
                formatTokens(value),
                name === "input_tokens" ? "Input" : "Output",
              ]}
            />
            <Legend
              wrapperStyle={{ fontSize: "11px" }}
              formatter={(value) => (value === "input_tokens" ? "Input Tokens" : "Output Tokens")}
            />
            <Area
              type="monotone"
              dataKey="input_tokens"
              stroke="#3b82f6"
              fill="url(#inputGrad)"
              strokeWidth={2}
              stackId="1"
            />
            <Area
              type="monotone"
              dataKey="output_tokens"
              stroke="#f97316"
              fill="url(#outputGrad)"
              strokeWidth={2}
              stackId="1"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
