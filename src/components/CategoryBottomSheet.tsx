import { motion, AnimatePresence } from "motion/react";
import { X, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { Transaction } from "../types";
import { getLargestEquivalence } from "../utils/carbonCalculator";

const CATEGORY_ICONS: Record<string, string> = {
  Transport: "🚕",
  Food: "🥗",
  Energy: "⚡",
  Shopping: "📦",
  Waste: "🗑️",
};

interface CategoryBottomSheetProps {
  category: string | null;
  totalKg: number;
  transactions: Transaction[];
  onClose: () => void;
  onFilterByCategory: (category: string) => void;
}

export default function CategoryBottomSheet({
  category,
  totalKg,
  transactions,
  onClose,
  onFilterByCategory,
}: CategoryBottomSheetProps) {
  if (!category) return null;

  const icon = CATEGORY_ICONS[category] || "📋";
  const equivalence = getLargestEquivalence(totalKg);

  // Top 2 transactions by co2_kg
  const topTransactions = [...transactions]
    .sort((a, b) => b.co2_kg - a.co2_kg)
    .slice(0, 2);

  return (
    <AnimatePresence>
      {category && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0a1418] border border-[#1b343e] rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl relative"
          >
            {/* Drag handle (mobile) */}
            <div className="w-12 h-1.5 bg-[#1b343e] rounded-full mx-auto mb-5 sm:hidden" />

            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-[#122229] transition text-[#527079]"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#122229] flex items-center justify-center text-2xl">
                {icon}
              </div>
              <div>
                <h3 className="text-xl font-display text-white font-medium">
                  {category}
                </h3>
                <span className="text-xs text-[#527079] font-mono">This month's breakdown</span>
              </div>
            </div>

            {/* Total + Equivalence */}
            <div className="bg-[#0d1c21] border border-[#1b343e] rounded-2xl p-4 mb-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#7ea0aa]">Total this month</span>
                <span className="text-2xl font-mono font-bold text-white">
                  {totalKg.toFixed(1)} <span className="text-sm text-[#527079]">kg</span>
                </span>
              </div>
              <div className="text-xs text-[#527079] italic">{equivalence}</div>
            </div>

            {/* Month comparison */}
            <div className="bg-[#0d1c21] border border-[#1b343e] rounded-2xl p-4 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#7ea0aa]">vs. Last Month</span>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    First month!
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-[#527079] mt-2">
                This is your first month tracking — keep logging to see trends next month.
              </p>
            </div>

            {/* Top transactions */}
            {topTransactions.length > 0 && (
              <div className="space-y-2 mb-5">
                <span className="text-[10px] font-mono uppercase text-[#527079] tracking-wider font-semibold">
                  Biggest {category} Items
                </span>
                {topTransactions.map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-[#0d1c21] border border-[#1b343e] rounded-xl p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#162a32] flex items-center justify-center text-sm">
                        {icon}
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium">{t.subcategory}</p>
                        <p className="text-[#527079] text-xs">
                          {t.quantity} {t.unit}
                        </p>
                      </div>
                    </div>
                    <span className="text-orange-400 font-mono text-sm font-semibold">
                      {t.co2_kg.toFixed(1)} kg
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Filter button */}
            <button
              onClick={() => {
                onFilterByCategory(category);
                onClose();
              }}
              className="w-full bg-[#122229] hover:bg-[#1b343e] border border-[#1b343e] text-white py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition font-medium text-sm"
            >
              <span>Show only {category}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
