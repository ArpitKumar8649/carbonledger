import { useMemo } from "react";
import { motion } from "motion/react";
import { useAppContext } from "../context/AppContext";

export default function BalanceRing() {
  const { footprintAnalysis, transactions } = useAppContext();

  const totalUsed = useMemo(
    () => transactions.reduce((acc, t) => acc + t.co2_kg, 0),
    [transactions]
  );

  const budget = footprintAnalysis?.monthly_budget_kg || 250;
  const rung1 = footprintAnalysis?.ladder.today || 400;
  const rung2 = budget;
  const rung3 = footprintAnalysis?.ladder.month6 || 280;

  const remaining = budget - totalUsed;
  const isOver = remaining < 0;
  const fillRatio = isOver ? 1 : Math.max(0, Math.min(1, totalUsed / budget));
  const remainingRatio = isOver ? 0 : 1 - fillRatio;

  // Ring color
  let ringColor = "#10b981"; // green
  let ringGlow = "rgba(16,185,129,0.3)";
  if (remainingRatio < 0.2 || isOver) {
    ringColor = "#ef4444"; // red
    ringGlow = "rgba(239,68,68,0.3)";
  } else if (remainingRatio < 0.5) {
    ringColor = "#f59e0b"; // yellow
    ringGlow = "rgba(245,158,11,0.3)";
  }

  // SVG Arc math
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fillRatio);

  // Ladder strip positioning
  const maxLadderVal = Math.max(rung1, budget * 1.2, totalUsed * 1.1);
  const ladderPos = (val: number) => Math.min(100, Math.max(0, (val / maxLadderVal) * 100));

  return (
    <div className="space-y-6">
      {/* Balance Ring */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl"
      >
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
          {/* SVG Ring */}
          <div className="relative w-48 h-48 sm:w-56 sm:h-56 shrink-0">
            <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full transform -rotate-90">
              {/* Background track */}
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="transparent"
                stroke="#16272e"
                strokeWidth="14"
              />
              {/* Active arc */}
              <motion.circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="transparent"
                stroke={ringColor}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                style={{ filter: `drop-shadow(0 0 8px ${ringGlow})` }}
              />
            </svg>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {isOver ? (
                <>
                  <span className="text-3xl sm:text-4xl font-mono font-bold text-red-400">
                    {Math.abs(remaining).toFixed(0)}
                  </span>
                  <span className="text-xs text-red-400/80 font-medium mt-0.5">kg over</span>
                </>
              ) : (
                <>
                  <span className="text-3xl sm:text-4xl font-mono font-bold text-white">
                    {remaining.toFixed(0)}
                  </span>
                  <span className="text-xs text-[#7ea0aa] font-medium mt-0.5">kg left</span>
                </>
              )}
              <span className="text-[10px] text-[#527079] mt-1">
                of {budget} kg this month
              </span>
            </div>
            {/* Over badge */}
            {isOver && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg shadow-red-500/30"
              >
                OVER BUDGET
              </motion.div>
            )}
          </div>

          {/* Stats column */}
          <div className="flex-1 space-y-4 w-full">
            <h3 className="font-display text-lg text-white font-medium text-center sm:text-left">
              Monthly Balance
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#0d1c21] border border-[#1b343e] rounded-xl p-3 text-center">
                <span className="text-xs text-[#527079] font-mono uppercase block">Used</span>
                <span className="text-lg font-mono font-bold text-white">{totalUsed.toFixed(1)}</span>
                <span className="text-[10px] text-[#527079] block">kg CO₂</span>
              </div>
              <div className="bg-[#0d1c21] border border-[#1b343e] rounded-xl p-3 text-center">
                <span className="text-xs text-[#527079] font-mono uppercase block">Budget</span>
                <span className="text-lg font-mono font-bold text-emerald-400">{budget}</span>
                <span className="text-[10px] text-[#527079] block">kg CO₂</span>
              </div>
              <div className="bg-[#0d1c21] border border-[#1b343e] rounded-xl p-3 text-center">
                <span className="text-xs text-[#527079] font-mono uppercase block">Baseline</span>
                <span className="text-lg font-mono font-bold text-[#7ea0aa]">{rung1}</span>
                <span className="text-[10px] text-[#527079] block">kg CO₂</span>
              </div>
              <div className="bg-[#0d1c21] border border-[#1b343e] rounded-xl p-3 text-center">
                <span className="text-xs text-[#527079] font-mono uppercase block">6-Mo Goal</span>
                <span className="text-lg font-mono font-bold text-teal-400">{rung3}</span>
                <span className="text-[10px] text-[#527079] block">kg CO₂</span>
              </div>
            </div>
          </div>
        </div>

        {/* Carbon Ladder Strip */}
        <div className="mt-8 pt-6 border-t border-[#122229]">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-display text-white font-medium">Carbon Ladder</h4>
            <span className="text-[10px] font-mono text-[#527079]">Live position tracker</span>
          </div>

          <div className="relative h-14 px-2">
            {/* Track */}
            <div className="absolute top-6 left-0 right-0 h-2.5 bg-[#16272e] rounded-full" />

            {/* Gradient fill from 0 to "You" position */}
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${ladderPos(totalUsed)}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="absolute top-6 left-0 h-2.5 bg-gradient-to-r from-emerald-600 to-teal-400 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.3)]"
            />

            {/* Baseline marker (rung1) */}
            <div
              className="absolute top-3"
              style={{ left: `${ladderPos(rung1)}%`, transform: "translateX(-50%)" }}
            >
              <div className="w-3 h-3 rounded-full bg-[#3d575f] border-2 border-[#527079]" />
              <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[9px] font-mono text-[#527079] whitespace-nowrap mt-1">
                Baseline
              </span>
            </div>

            {/* Budget marker (rung2) */}
            <div
              className="absolute top-3"
              style={{ left: `${ladderPos(rung2)}%`, transform: "translateX(-50%)" }}
            >
              <div className="w-3 h-3 rounded-full bg-amber-500/60 border-2 border-amber-500/80" />
              <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[9px] font-mono text-amber-400/80 whitespace-nowrap mt-1">
                Budget
              </span>
            </div>

            {/* Goal marker (rung3) */}
            <div
              className="absolute top-3"
              style={{ left: `${ladderPos(rung3)}%`, transform: "translateX(-50%)" }}
            >
              <div className="w-3 h-3 rounded-full bg-teal-500/60 border-2 border-teal-500/80" />
              <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[9px] font-mono text-teal-400/80 whitespace-nowrap mt-1">
                Goal
              </span>
            </div>

            {/* Live "You" marker */}
            <motion.div
              className="absolute top-1"
              initial={{ left: "0%" }}
              animate={{ left: `${ladderPos(totalUsed)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
              style={{ transform: "translateX(-50%)" }}
            >
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono font-bold text-emerald-400 bg-[#0a1418] px-1.5 py-0.5 rounded border border-emerald-500/30 whitespace-nowrap">
                  You: {totalUsed.toFixed(0)}kg
                </span>
                <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-emerald-400 mt-0.5" />
                <div className="w-4 h-4 rounded-full bg-emerald-400 border-3 border-[#0a1418] shadow-[0_0_12px_rgba(52,211,153,0.5)] mt-0.5" />
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
