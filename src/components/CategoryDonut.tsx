import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from "recharts";
import { motion } from "motion/react";
import { Transaction } from "../types";
import { useAppContext } from "../context/AppContext";
import CategoryBottomSheet from "./CategoryBottomSheet";

const CATEGORY_CONFIG: Record<string, { color: string; icon: string }> = {
  Transport: { color: "#60a5fa", icon: "🚕" },
  Food:      { color: "#34d399", icon: "🥗" },
  Energy:    { color: "#fbbf24", icon: "⚡" },
  Shopping:  { color: "#c084fc", icon: "📦" },
  Waste:     { color: "#fb7185", icon: "🗑️" },
};

// Active shape renderer for the selected slice
const renderActiveShape = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 4}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        style={{ filter: `drop-shadow(0 0 10px ${fill}40)` }}
      />
      <text x={cx} y={cy - 12} textAnchor="middle" fill="#fff" fontSize="20" fontWeight="bold" fontFamily="monospace">
        {value.toFixed(1)}
      </text>
      <text x={cx} y={cy + 6} textAnchor="middle" fill="#7ea0aa" fontSize="10">
        kg CO₂
      </text>
      <text x={cx} y={cy + 22} textAnchor="middle" fill="#527079" fontSize="10">
        {payload.name} · {(percent * 100).toFixed(0)}%
      </text>
    </g>
  );
};

interface CategoryDonutProps {
  onFilterByCategory: (category: string) => void;
}

export default function CategoryDonut({ onFilterByCategory }: CategoryDonutProps) {
  const { transactions } = useAppContext();
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Aggregate by category
  const categoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    transactions.forEach((t) => {
      const cat = t.category || "Other";
      totals[cat] = (totals[cat] || 0) + t.co2_kg;
    });

    return Object.entries(totals)
      .map(([name, value]) => ({
        name,
        value: parseFloat(value.toFixed(2)),
        color: CATEGORY_CONFIG[name]?.color || "#64748b",
        icon: CATEGORY_CONFIG[name]?.icon || "📋",
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const totalKg = useMemo(
    () => categoryData.reduce((acc, d) => acc + d.value, 0),
    [categoryData]
  );

  // Get transactions for the selected category
  const selectedTransactions = useMemo(
    () => transactions.filter((t) => t.category === selectedCategory),
    [transactions, selectedCategory]
  );

  const selectedTotalKg = useMemo(
    () => selectedTransactions.reduce((acc, t) => acc + t.co2_kg, 0),
    [selectedTransactions]
  );

  if (transactions.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-[#0a1418] border border-[#122229] rounded-3xl p-8 shadow-xl text-center"
      >
        <div className="w-16 h-16 rounded-full bg-[#122229] flex items-center justify-center mx-auto mb-4 text-2xl">
          📊
        </div>
        <h3 className="font-display text-lg text-white font-medium mb-2">
          Category Breakdown
        </h3>
        <p className="text-[#527079] text-sm">
          Log your first activity to see your carbon breakdown by category.
        </p>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-lg text-white font-medium">
              Category Breakdown
            </h3>
            <p className="text-xs text-[#527079] mt-0.5">Tap a slice for details</p>
          </div>
          <div className="text-right">
            <span className="text-xl font-mono font-bold text-white">{totalKg.toFixed(1)}</span>
            <span className="text-xs text-[#527079] block">kg total</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Donut */}
          <div className="w-52 h-52 sm:w-60 sm:h-60 shrink-0">
            <ResponsiveContainer width="100%" height="100%" minHeight={0}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={3}
                  dataKey="value"
                  activeIndex={activeIndex}
                  activeShape={renderActiveShape}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(undefined)}
                  onClick={(_, index) => {
                    setSelectedCategory(categoryData[index].name);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-2.5 w-full">
            {categoryData.map((item) => {
              const pct = totalKg > 0 ? ((item.value / totalKg) * 100).toFixed(0) : "0";
              return (
                <button
                  key={item.name}
                  onClick={() => setSelectedCategory(item.name)}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-[#1b343e] bg-[#0d1c21] hover:border-[#2a4854] transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-[#c1d6dc] group-hover:text-white transition">
                      {item.icon} {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-semibold text-white">
                      {item.value.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-[#527079] font-mono w-8 text-right">{pct}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Bottom sheet */}
      <CategoryBottomSheet
        category={selectedCategory}
        totalKg={selectedTotalKg}
        transactions={selectedTransactions}
        onClose={() => setSelectedCategory(null)}
        onFilterByCategory={onFilterByCategory}
      />
    </>
  );
}
