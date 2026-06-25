import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import BalanceRing from "./BalanceRing";
import { SaveScanResultsResponse } from "../services/api";

interface ReceiptRewindModalProps {
  saveResults: SaveScanResultsResponse;
  onClose: () => void;
}

export default function ReceiptRewindModal({ saveResults, onClose }: ReceiptRewindModalProps) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md">
      <div className="min-h-screen px-4 py-8 flex items-center justify-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="w-full max-w-lg bg-[#0a1418] border border-[#1b343e] rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.15)] flex flex-col relative z-50"
        >
        <div className="p-4 flex justify-between items-center border-b border-[#1b343e]">
          <h3 className="text-white font-display font-medium text-lg flex items-center gap-2">
            <span className="text-emerald-400">⚡</span> Receipt Rewind
          </h3>
          <button onClick={onClose} className="p-2 text-[#527079] hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 pb-2">
          <BalanceRing />
        </div>

        <div className="p-6 pt-4 space-y-3">
          <div className="bg-[#122229] border border-[#1b343e] rounded-2xl p-4 flex items-center justify-between">
            <span className="text-[#a2bdc4] font-medium">Added to Ledger</span>
            <span className="text-emerald-400 font-mono text-xl font-bold">+{saveResults.total_kg.toFixed(1)} kg</span>
          </div>
          
          {(saveResults.smart_picks_count > 0 || saveResults.swaps_matched_count > 0) && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
              {saveResults.smart_picks_count > 0 && (
                <div className="flex items-center gap-2 text-emerald-300">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span><strong>{saveResults.smart_picks_count}</strong> Smart Picks found 🌱</span>
                </div>
              )}
              {saveResults.swaps_matched_count > 0 && (
                <div className="flex items-center gap-2 text-emerald-300">
                  <span className="text-lg">🎉</span>
                  <span><strong>{saveResults.swaps_matched_count}</strong> Smart Swap(s) matched — savings added to Bank!</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 pt-0 mt-4">
          <button 
            onClick={onClose}
            className="w-full bg-[#1b343e] hover:bg-[#254653] text-white font-bold py-3.5 rounded-xl transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </motion.div>
      </div>
    </div>
  );
}
