import { formatTokens, formatCost } from "../lib/api";

interface Props {
  data: Array<{
    conversation_id: string;
    label: string;
    requests: number;
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
    total_cost: number;
    first_request: string;
    last_request: string;
  }>;
}

export default function ConversationList({ data }: Props) {
  if (!data.length) return null;

  const maxTokens = Math.max(...data.map((d) => d.total_tokens));

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">
        Top Conversations by Token Usage
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-500 border-b border-gray-800">
              <th className="text-left py-2 px-2 font-medium">Conversation</th>
              <th className="text-right py-2 px-2 font-medium">Requests</th>
              <th className="text-right py-2 px-2 font-medium">Input</th>
              <th className="text-right py-2 px-2 font-medium">Output</th>
              <th className="text-right py-2 px-2 font-medium">Total</th>
              <th className="text-right py-2 px-2 font-medium">Cost</th>
              <th className="text-left py-2 px-2 font-medium w-40">Bar</th>
            </tr>
          </thead>
          <tbody>
            {data.map((conv) => (
              <tr key={conv.conversation_id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="py-2.5 px-2">
                  <div className="text-gray-200 font-medium truncate max-w-[200px]">{conv.label}</div>
                </td>
                <td className="text-right py-2.5 px-2 text-gray-400">{conv.requests}</td>
                <td className="text-right py-2.5 px-2 text-blue-400">{formatTokens(conv.input_tokens)}</td>
                <td className="text-right py-2.5 px-2 text-orange-400">{formatTokens(conv.output_tokens)}</td>
                <td className="text-right py-2.5 px-2 text-gray-200 font-medium">{formatTokens(conv.total_tokens)}</td>
                <td className="text-right py-2.5 px-2 text-amber-400">{formatCost(conv.total_cost)}</td>
                <td className="py-2.5 px-2">
                  <div className="flex h-2 rounded-full overflow-hidden bg-gray-800">
                    <div
                      className="bg-blue-500 transition-all"
                      style={{
                        width: `${maxTokens > 0 ? (conv.input_tokens / maxTokens) * 100 : 0}%`,
                      }}
                    />
                    <div
                      className="bg-orange-500 transition-all"
                      style={{
                        width: `${maxTokens > 0 ? (conv.output_tokens / maxTokens) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
