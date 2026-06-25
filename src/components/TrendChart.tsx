import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from "recharts";
import { motion } from "motion/react";
import { useAppContext } from "../context/AppContext";

export default function TrendChart() {
  const { footprintAnalysis, transactions } = useAppContext();

  const data = useMemo(() => {
    const today = new Date();
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0
    ).getDate();
    const currentDay = today.getDate();

    const budget = footprintAnalysis?.monthly_budget_kg || 250;
    const goal = footprintAnalysis?.ladder.month6 || 180;

    // Group transactions by day
    const dailyTotals: Record<number, number> = {};
    transactions.forEach((t) => {
      // Use the recorded date if available, else assume today
      const dateStr = t.date || new Date().toISOString();
      const d = new Date(dateStr);
      // Only count if it's the current month and year
      if (
        d.getMonth() === today.getMonth() &&
        d.getFullYear() === today.getFullYear()
      ) {
        const day = d.getDate();
        dailyTotals[day] = (dailyTotals[day] || 0) + t.co2_kg;
      }
    });

    let cumulative = 0;
    const chartData = [];

    for (let day = 1; day <= daysInMonth; day++) {
      if (day <= currentDay) {
        cumulative += dailyTotals[day] || 0;
      }

      const idealPace = (budget / daysInMonth) * day;

      chartData.push({
        day,
        actual: day <= currentDay ? cumulative : null,
        ideal: idealPace,
      });
    }

    // Add Projected Segment
    const currentTotal = cumulative;
    const projectedTotal = (currentTotal / currentDay) * daysInMonth;

    // We only want the projection line from today to end of month
    for (let day = currentDay; day <= daysInMonth; day++) {
      if (day === currentDay) {
        chartData[day - 1].projected = currentTotal;
      } else {
        chartData[day - 1].projected =
          currentTotal +
          ((projectedTotal - currentTotal) / (daysInMonth - currentDay)) *
            (day - currentDay);
      }
    }

    return { chartData, budget, goal, currentDay, projectedTotal };
  }, [transactions, footprintAnalysis]);

  const { chartData, budget, goal, currentDay, projectedTotal } = data;
  const isOffTrack = projectedTotal > budget;

  // Custom Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0a1418] border border-[#1b343e] p-3 rounded-xl shadow-xl">
          <p className="text-[#7ea0aa] text-xs font-mono mb-2">Day {label}</p>
          {payload.map((p: any) => (
            <div key={p.dataKey} className="flex items-center gap-2 text-sm">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <span className="text-white capitalize">
                {p.name}: <span className="font-mono font-bold">{p.value?.toFixed(1)}</span>
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl mt-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h3 className="font-display text-lg text-white font-medium">
            Pace & Projection
          </h3>
          <p className="text-xs text-[#527079] mt-0.5">
            Your cumulative carbon trajectory this month
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-[#7ea0aa]">Actual</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-orange-400" />
            <span className="text-[#7ea0aa]">Projected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 border-t-2 border-dashed border-[#527079]" />
            <span className="text-[#7ea0aa]">Pace</span>
          </div>
        </div>
      </div>

      <div className="h-[250px] sm:h-[300px] w-full mt-4">
        <ResponsiveContainer width="100%" height="100%" minHeight={0}>
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#162a32" vertical={false} />
            <XAxis
              dataKey="day"
              stroke="#527079"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
            />
            <YAxis
              stroke="#527079"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Horizontal references */}
            <ReferenceLine
              y={budget}
              stroke="#f59e0b"
              strokeDasharray="3 3"
              label={{ position: "insideTopLeft", value: "Budget", fill: "#f59e0b", fontSize: 10 }}
            />
            <ReferenceLine
              y={goal}
              stroke="#14b8a6"
              strokeDasharray="3 3"
              label={{ position: "insideBottomLeft", value: "Goal", fill: "#14b8a6", fontSize: 10 }}
            />

            {/* Ideal Pace (Dashed) */}
            <Line
              type="monotone"
              dataKey="ideal"
              name="Ideal Pace"
              stroke="#527079"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={false}
            />

            {/* Actual (Solid + Area) */}
            <Area
              type="monotone"
              dataKey="actual"
              stroke="none"
              fill="url(#colorActual)"
            />
            <Line
              type="monotone"
              dataKey="actual"
              name="Your CO₂"
              stroke="#10b981"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6, fill: "#0a1418", stroke: "#10b981", strokeWidth: 2 }}
            />

            {/* Projected (Dashed) */}
            <Line
              type="monotone"
              dataKey="projected"
              name="Projected"
              stroke={isOffTrack ? "#ef4444" : "#f59e0b"}
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-6 flex items-center justify-between bg-[#0d1c21] p-4 rounded-2xl border border-[#1b343e]">
        <div className="text-sm">
           <span className="text-[#7ea0aa]">End of month projection: </span>
           <span className={`font-mono font-bold ${isOffTrack ? 'text-red-400' : 'text-emerald-400'}`}>
              {projectedTotal.toFixed(1)} kg
           </span>
        </div>
        <div className="text-xs text-[#527079]">
           {isOffTrack 
              ? "Trending above budget. Time to cut back."
              : "On track to stay under budget. Keep it up!"}
        </div>
      </div>
    </motion.div>
  );
}
