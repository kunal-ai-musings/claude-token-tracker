import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { formatCost } from "../lib/api";

interface Props {
  data: Array<{
    model: string;
    input_cost: number;
    output_cost: number;
    total_cost: number;
  }>;
}

function shortModelName(model: string): string {
  return model.replace("claude-", "").replace(/-\d{8}$/, "");
}

export default function CostTracker({ data }: Props) {
  const chartData = data.map((d) => ({
    name: shortModelName(d.model),
    input_cost: Number(d.input_cost.toFixed(4)),
    output_cost: Number(d.output_cost.toFixed(4)),
  }));

  const totalCost = data.reduce((sum, d) => sum + d.total_cost, 0);
  const totalInputCost = data.reduce((sum, d) => sum + d.input_cost, 0);
  const totalOutputCost = data.reduce((sum, d) => sum + d.output_cost, 0);

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Cost Breakdown</h3>
        <div className="text-right">
          <div className="text-lg font-bold text-white">{formatCost(totalCost)}</div>
          <div className="text-xs text-gray-500">
            {formatCost(totalInputCost)} input / {formatCost(totalOutputCost)} output
          </div>
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis
              dataKey="name"
              tick={{ fill: "#6b7280", fontSize: 11 }}
              axisLine={{ stroke: "#374151" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => `$${v}`}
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
              formatter={(value: number, name: string) => [
                formatCost(value),
                name === "input_cost" ? "Input Cost" : "Output Cost",
              ]}
            />
            <Legend
              wrapperStyle={{ fontSize: "11px" }}
              formatter={(value) => (value === "input_cost" ? "Input" : "Output")}
            />
            <Bar dataKey="input_cost" fill="#60a5fa" radius={[4, 4, 0, 0]} stackId="a" />
            <Bar dataKey="output_cost" fill="#fb923c" radius={[4, 4, 0, 0]} stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
