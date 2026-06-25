import { API_URL } from "../services/api";
import { useState, useMemo } from "react";
import { motion } from "motion/react";
import { Check, Edit2, Zap, ArrowRight, X } from "lucide-react";
import { ScannedItem, ScanImageResponse, saveScanResultsApi } from "../services/api";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

interface ScanInvoiceModalProps {
  scanResult: ScanImageResponse;
  thumbnailUrl: string;
  onClose: () => void;
  onSaveComplete: (results: any) => void;
}

export default function ScanInvoiceModal({ scanResult, thumbnailUrl, onClose, onSaveComplete }: ScanInvoiceModalProps) {
  const { transactions, setTransactions, setLoggingStreak } = useAppContext();
  const { uid } = useAuth();
  
  // Track editable items and checked state
  const [items, setItems] = useState<Array<ScannedItem & { checked: boolean }>>(
    scanResult.items.map(item => ({ ...item, checked: true }))
  );
  
  const [isSaving, setIsSaving] = useState(false);
  
  // Try Next Time logic
  const [swaps, setSwaps] = useState(scanResult.swap_suggestions.map(s => ({ ...s, pending: false })));

  const handleToggle = (index: number) => {
    const newItems = [...items];
    newItems[index].checked = !newItems[index].checked;
    setItems(newItems);
  };

  const handleCo2Change = (index: number, val: string) => {
    const newItems = [...items];
    const num = parseFloat(val);
    if (!isNaN(num)) {
      newItems[index].estimated_kg_co2 = num;
      setItems(newItems);
    }
  };

  const totalCo2 = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.checked ? item.estimated_kg_co2 : 0), 0);
  }, [items]);

  const handleSaveSwap = async (index: number) => {
    // Optimistic UI update
    const newSwaps = [...swaps];
    newSwaps[index].pending = true;
    setSwaps(newSwaps);
    
    try {
      await fetch(`${API_URL}/api/saveTryNextTime`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, swap: newSwaps[index] })
      });
    } catch (e) {
      console.error(e);
      // Revert if error
      newSwaps[index].pending = false;
      setSwaps(newSwaps);
    }
  };

  const handleAddToLedger = async () => {
    setIsSaving(true);
    try {
      const itemsToSave = items.filter(i => i.checked);
      const data = await saveScanResultsApi(uid!, itemsToSave, thumbnailUrl);
      
      // Update global state immediately before animation
      // The animation modal will be shown by parent using onSaveComplete
      onSaveComplete(data);
    } catch (e) {
      console.error("Save error", e);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        className="w-full max-w-lg bg-[#0a1418] border border-[#1b343e] sm:rounded-3xl rounded-t-3xl rounded-b-none overflow-hidden max-h-[90vh] flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#1b343e] flex items-center justify-between bg-[#0c181c] shrink-0">
          <div className="flex items-center gap-4">
            <img src={thumbnailUrl} alt="Scan thumbnail" className="w-12 h-12 rounded-xl object-cover border border-[#2a454f]" />
            <div>
              <h3 className="text-white font-medium text-lg capitalize">{scanResult.scan_type.replace("_", " ")}</h3>
              <p className="text-[#527079] text-sm">{items.length} items detected</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-[#527079] hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Total Banner */}
        <div className="bg-emerald-900/20 border-b border-emerald-500/20 py-3 px-6 shrink-0 flex justify-between items-center">
          <span className="text-emerald-100/70 text-sm font-medium">Adding to Ledger:</span>
          <span className="text-emerald-400 font-mono text-xl font-bold">{totalCo2.toFixed(1)} kg</span>
        </div>

        {/* Checklist */}
        <div className="p-2 sm:p-4 overflow-y-auto flex-1 custom-scrollbar">
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div 
                key={idx} 
                className={`p-4 rounded-2xl border transition-colors flex items-center gap-4 ${item.checked ? 'bg-[#122229] border-[#1b343e]' : 'bg-[#0a1418] border-[#122229] opacity-50'}`}
              >
                <button 
                  onClick={() => handleToggle(idx)}
                  className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${item.checked ? 'bg-emerald-500 border-emerald-500 text-black' : 'border-[#527079] text-transparent'}`}
                >
                  <Check className="w-4 h-4" />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium truncate">{item.item_name}</span>
                    {item.is_smart_pick && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold tracking-wider uppercase border border-emerald-500/20 flex items-center gap-1">
                        🌱 Smart Pick
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#527079] mt-0.5">{item.category} • {item.subcategory}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input 
                    type="number"
                    value={item.estimated_kg_co2}
                    onChange={(e) => handleCo2Change(idx, e.target.value)}
                    disabled={!item.checked}
                    className="w-16 bg-[#0a1418] border border-[#2a454f] rounded-lg px-2 py-1 text-right text-emerald-400 font-mono text-sm focus:outline-none focus:border-emerald-500"
                    step="0.1"
                  />
                  <span className="text-[#527079] text-sm">kg</span>
                </div>
              </div>
            ))}
          </div>

          {/* Try Next Time Cards */}
          {swaps.length > 0 && (
            <div className="mt-8 space-y-4 px-2">
              <h4 className="text-[#a2bdc4] text-sm font-medium uppercase tracking-wider">💡 Smart Swap Ideas</h4>
              {swaps.map((swap, idx) => (
                <div key={idx} className="bg-blue-900/10 border border-blue-500/20 rounded-2xl p-4">
                  <p className="text-blue-100 text-sm leading-relaxed mb-3">
                    Next time, try <span className="font-bold text-blue-300">{swap.alternative}</span> instead of {swap.original_item} — save ~<span className="font-mono text-emerald-400">{swap.estimated_savings_kg} kg</span>!
                  </p>
                  <button 
                    onClick={() => handleSaveSwap(idx)}
                    disabled={swap.pending}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {swap.pending ? "Saved for next scan ✓" : "Remind me next time"}
                  </button>
                </div>
              ))}
            </div>
          )}
          
          {scanResult.celebratory_note && (
             <div className="mt-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4">
               <p className="text-emerald-400 text-sm font-medium">{scanResult.celebratory_note}</p>
             </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1b343e] bg-[#0c181c] shrink-0">
          <button 
            onClick={handleAddToLedger}
            disabled={isSaving || totalCo2 === 0}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3.5 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSaving ? "Saving..." : "Add to Ledger"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
