import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mic, MessageSquare, Keyboard, Camera } from "lucide-react";
import { Transaction } from "../types";
import { getLargestEquivalence } from "../utils/carbonCalculator";

const CATEGORIES = ["All", "Transport", "Food", "Energy", "Shopping", "Waste"];

interface TransactionLedgerProps {
  transactions: Transaction[];
  activeFilter: string | null;
  onFilterChange: (filter: string | null) => void;
  onEdit: (idx: number, transaction: Transaction) => void;
}

export default function TransactionLedger({
  transactions,
  activeFilter,
  onFilterChange,
  onEdit,
}: TransactionLedgerProps) {
  const [expandedReceipts, setExpandedReceipts] = useState<Record<string, boolean>>({});

  const toggleReceipt = (id: string) => {
    setExpandedReceipts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const groupedData = useMemo(() => {
    // Filter first
    const filtered = transactions.filter(
      (t) => !activeFilter || t.category === activeFilter
    );

    // Sort by date descending
    const sorted = [...filtered].reverse();
    
    sorted.sort((a, b) => {
       const dateA = a.date ? new Date(a.date).getTime() : 0;
       const dateB = b.date ? new Date(b.date).getTime() : 0;
       return dateB - dateA;
    });

    type GroupedItem = {
      type: "single" | "receipt";
      receipt_id?: string;
      thumbnail?: string;
      total_co2: number;
      items: { trx: Transaction; originalIdx: number }[];
    };

    const groups: Record<string, { total: number; groupedItems: GroupedItem[] }> = {};
    
    // Original indices are needed for editing
    sorted.forEach((trx) => {
      const originalIdx = transactions.indexOf(trx);
      
      let dateKey = "Unknown Date";
      if (trx.date) {
        const d = new Date(trx.date);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (d.toDateString() === today.toDateString()) {
          dateKey = "Today";
        } else if (d.toDateString() === yesterday.toDateString()) {
          dateKey = "Yesterday";
        } else {
          dateKey = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        }
      }

      if (!groups[dateKey]) {
        groups[dateKey] = { total: 0, groupedItems: [] };
      }
      
      if (trx.receipt_id) {
        let rg = groups[dateKey].groupedItems.find(g => g.type === "receipt" && g.receipt_id === trx.receipt_id);
        if (!rg) {
          rg = { type: "receipt", receipt_id: trx.receipt_id, thumbnail: trx.receipt_thumbnail_url, total_co2: 0, items: [] };
          groups[dateKey].groupedItems.push(rg);
        }
        rg.items.push({ trx, originalIdx });
        rg.total_co2 += trx.co2_kg;
      } else {
        groups[dateKey].groupedItems.push({ type: "single", total_co2: trx.co2_kg, items: [{ trx, originalIdx }] });
      }
      groups[dateKey].total += trx.co2_kg;
    });

    return groups;
  }, [transactions, activeFilter]);

  const getMethodIcon = (method?: string) => {
    switch (method) {
      case "voice": return <Mic className="w-3 h-3" />;
      case "photo": return <Camera className="w-3 h-3" />;
      case "text": return <MessageSquare className="w-3 h-3" />;
      default: return <Keyboard className="w-3 h-3" />;
    }
  };

  return (
    <div className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl mt-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h3 className="font-display text-lg text-white font-medium">Statement</h3>
          <p className="text-xs text-[#527079] mt-0.5">Your logged carbon activities</p>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-4 mb-2 custom-scrollbar no-scrollbar-arrows">
        {CATEGORIES.map((cat) => {
          const isActive = (cat === "All" && !activeFilter) || cat === activeFilter;
          return (
            <button
              key={cat}
              onClick={() => onFilterChange(cat === "All" ? null : cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
                isActive
                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                  : "bg-[#0d1c21] text-[#7ea0aa] border-[#1b343e] hover:border-[#2a4854]"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grouped List */}
      <div className="space-y-6">
        <AnimatePresence>
          {Object.keys(groupedData).length === 0 ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center text-sm text-[#527079] py-6"
            >
              No activities found.
            </motion.p>
          ) : (
            Object.entries(groupedData).map(([dateKey, group]) => (
              <motion.div
                key={dateKey}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#1b343e] pb-2 px-1">
                  <h4 className="text-sm font-semibold text-[#c1d6dc]">{dateKey}</h4>
                  <span className="text-xs font-mono text-[#527079]">
                    Total: {group.total.toFixed(1)} kg
                  </span>
                </div>

                {/* Rows */}
                <div className="space-y-2">
                  {group.groupedItems.map((gItem, idx) => {
                    if (gItem.type === "receipt" && gItem.receipt_id) {
                      const isExpanded = expandedReceipts[gItem.receipt_id];
                      return (
                        <div key={`receipt-${gItem.receipt_id}`} className="bg-[#0d1c21] border border-[#1b343e] rounded-2xl overflow-hidden shadow-sm">
                          {/* Receipt Header Row */}
                          <div 
                            onClick={() => toggleReceipt(gItem.receipt_id!)}
                            className="p-3 sm:p-4 hover:border-emerald-500/40 cursor-pointer flex justify-between items-center group transition"
                          >
                            <div className="flex items-center gap-3 sm:gap-4">
                              <div className="w-10 h-10 rounded-xl bg-[#162a32] overflow-hidden shrink-0 border border-[#2a4854] group-hover:border-emerald-500/30 transition">
                                {gItem.thumbnail ? (
                                  <img src={gItem.thumbnail} alt="receipt" className="w-full h-full object-cover opacity-80" />
                                ) : (
                                  <Camera className="w-5 h-5 text-[#527079] m-auto mt-2.5" />
                                )}
                              </div>
                              <div>
                                <h4 className="text-white font-medium text-sm sm:text-[15px]">
                                  Scanned Receipt · {gItem.items.length} items
                                </h4>
                                <p className="text-[#527079] text-[10px] sm:text-xs mt-0.5">
                                  {isExpanded ? "Tap to collapse" : "Tap to expand items"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-orange-400 font-mono font-semibold text-sm sm:text-[15px]">
                                −{gItem.total_co2.toFixed(1)} <span className="text-[10px] sm:text-xs">kg</span>
                              </span>
                            </div>
                          </div>

                          {/* Expanded Items */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div 
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="border-t border-[#1b343e] bg-[#081014]"
                              >
                                {gItem.items.map(({ trx, originalIdx }) => (
                                  <div
                                    key={`child-${originalIdx}`}
                                    onClick={() => onEdit(originalIdx, trx)}
                                    className="p-3 sm:p-4 border-b border-[#1b343e] last:border-b-0 cursor-pointer hover:bg-[#0c181c] flex justify-between items-center transition"
                                  >
                                    <div className="flex items-center gap-3 pl-2 sm:pl-4">
                                      <div className="text-lg opacity-80">
                                        {trx.category === "Transport" ? "🚕" : trx.category === "Food" ? "🥗" : trx.category === "Energy" ? "⚡" : "📦"}
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <h4 className="text-gray-300 text-sm">
                                            {trx.subcategory}
                                          </h4>
                                          {trx.is_smart_pick && (
                                            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                              🌱
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[#527079] text-[10px] mt-0.5">
                                          {trx.quantity} {trx.unit}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <span className="text-orange-400/80 font-mono text-sm">
                                        −{trx.co2_kg.toFixed(1)} kg
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    } else {
                      const { trx, originalIdx } = gItem.items[0];
                      return (
                        <div
                          key={`single-${originalIdx}-${idx}`}
                          onClick={() => onEdit(originalIdx, trx)}
                          className="bg-[#0d1c21] border border-[#1b343e] cursor-pointer rounded-2xl p-3 sm:p-4 shadow-sm hover:border-emerald-500/40 transition active:scale-[0.98] flex justify-between items-center group"
                        >
                          <div className="flex items-center gap-3 sm:gap-4">
                            <div className="w-10 h-10 rounded-full bg-[#162a32] flex items-center justify-center text-lg shrink-0 border border-[#2a4854] group-hover:border-emerald-500/30 transition">
                              {trx.category === "Transport" ? "🚕" : trx.category === "Food" ? "🥗" : trx.category === "Energy" ? "⚡" : "📦"}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-white font-medium text-sm sm:text-[15px]">
                                  {trx.subcategory}
                                </h4>
                                <div className="text-[#527079] bg-[#0a1418] p-1 rounded-md border border-[#1b343e]" title={`Logged via ${trx.input_method || 'manual'}`}>
                                    {getMethodIcon(trx.input_method)}
                                </div>
                              </div>
                              <p className="text-[#527079] text-[10px] sm:text-xs mt-0.5">
                                {trx.quantity} {trx.unit} · {getLargestEquivalence(trx.co2_kg)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-orange-400 font-mono font-semibold text-sm sm:text-[15px]">
                              −{trx.co2_kg.toFixed(1)} <span className="text-[10px] sm:text-xs">kg</span>
                            </span>
                          </div>
                        </div>
                      );
                    }
                  })}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
