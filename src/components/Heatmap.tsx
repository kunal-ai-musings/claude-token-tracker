interface Props {
  data: Array<{
    day_of_week: number;
    hour_of_day: number;
    requests: number;
    total_tokens: number;
  }>;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function Heatmap({ data }: Props) {
  // Build lookup
  const lookup: Record<string, { requests: number; tokens: number }> = {};
  let maxRequests = 1;
  for (const d of data) {
    const key = `${d.day_of_week}-${d.hour_of_day}`;
    lookup[key] = { requests: d.requests, tokens: d.total_tokens };
    if (d.requests > maxRequests) maxRequests = d.requests;
  }

  function getColor(requests: number): string {
    if (requests === 0) return "bg-gray-800/40";
    const intensity = requests / maxRequests;
    if (intensity > 0.75) return "bg-orange-500";
    if (intensity > 0.5) return "bg-orange-600/80";
    if (intensity > 0.25) return "bg-orange-700/60";
    return "bg-orange-900/40";
  }

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-white mb-4">Usage Heatmap (Requests by Hour)</h3>
      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Hour labels */}
          <div className="flex mb-1 ml-10">
            {HOURS.filter((_, i) => i % 3 === 0).map((h) => (
              <div
                key={h}
                className="text-[10px] text-gray-500"
                style={{ width: `${(3 / 24) * 100}%` }}
              >
                {h.toString().padStart(2, "0")}:00
              </div>
            ))}
          </div>

          {/* Grid */}
          {DAYS.map((day, dayIdx) => (
            <div key={day} className="flex items-center gap-1 mb-0.5">
              <div className="w-8 text-[10px] text-gray-500 text-right mr-1">{day}</div>
              <div className="flex flex-1 gap-0.5">
                {HOURS.map((hour) => {
                  const cell = lookup[`${dayIdx}-${hour}`] ?? { requests: 0, tokens: 0 };
                  return (
                    <div
                      key={hour}
                      className={`flex-1 h-5 rounded-sm ${getColor(cell.requests)} transition-colors cursor-default`}
                      title={`${day} ${hour}:00 — ${cell.requests} requests`}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {/* Legend */}
          <div className="flex items-center gap-2 mt-3 ml-10">
            <span className="text-[10px] text-gray-500">Less</span>
            <div className="w-4 h-3 bg-gray-800/40 rounded-sm" />
            <div className="w-4 h-3 bg-orange-900/40 rounded-sm" />
            <div className="w-4 h-3 bg-orange-700/60 rounded-sm" />
            <div className="w-4 h-3 bg-orange-600/80 rounded-sm" />
            <div className="w-4 h-3 bg-orange-500 rounded-sm" />
            <span className="text-[10px] text-gray-500">More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
