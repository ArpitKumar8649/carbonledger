import { API_URL } from "../services/api";
import { useState } from "react";
import { Calendar as CalendarIcon, Loader2, Target } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

export default function PlanOffsetForm({ onPlanned }: { onPlanned?: () => void }) {
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const { uid } = useAuth();

  const handlePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !targetDate) return;
    
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/planOffset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          activity_description: description,
          target_date: targetDate
        })
      });
      const data = await res.json();
      setResult(data);
      if (onPlanned) onPlanned();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setDescription("");
    setTargetDate("");
    setResult(null);
  };

  return (
    <div className="bg-[#0c181c]/50 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-[0_4px_16px_0_rgba(0,0,0,0.2)]">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
          <Target className="w-4 h-4 text-blue-400" />
        </div>
        <h3 className="text-white font-medium">Plan Ahead</h3>
      </div>

      {!result ? (
        <form onSubmit={handlePlan} className="space-y-4">
          <div>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="E.g., Flight to NY next month"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-[#45616b] focus:outline-none focus:border-blue-500 backdrop-blur-sm"
              required
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#45616b]" />
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-[#45616b] focus:outline-none focus:border-blue-500 [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer backdrop-blur-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || !description || !targetDate}
              className="px-6 py-2.5 sm:py-0 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:hover:bg-blue-500 flex items-center justify-center shrink-0 w-full sm:w-auto"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Calculate"}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="p-4 bg-white/5 rounded-xl border border-white/10 backdrop-blur-md shadow-inner">
            <p className="text-white mb-2">
              This activity ≈ <span className="font-bold text-rose-400">{result.estimated_kg} kg CO₂</span>
            </p>
            <p className="text-[#a2bdc4] text-sm">
              You have <span className="text-emerald-400 font-medium">{result.total_available} kg</span> available.
            </p>
            
            <div className="mt-4 mb-2 h-2 w-full bg-[#0a1418] rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 rounded-full" 
                style={{ width: `${result.coverage_pct}%` }} 
              />
            </div>
            
            <div className="flex justify-between text-xs text-[#718b93]">
              <span>Coverage</span>
              <span className="text-white font-medium">{result.coverage_pct}%</span>
            </div>

            {result.coverage_pct < 100 && (
              <div className="mt-4 pt-4 border-t border-[#1b343e]">
                <p className="text-sm text-[#a2bdc4]">
                  Earn <span className="text-white font-medium">{(result.estimated_kg - result.total_available).toFixed(1)} kg</span> more by {new Date(targetDate).toLocaleDateString()} to fully offset.
                </p>
              </div>
            )}
          </div>
          
          <button
            onClick={resetForm}
            className="w-full py-2.5 rounded-xl border border-[#1b343e] text-white hover:bg-[#122229] transition-colors font-medium"
          >
            Plan Another
          </button>
        </div>
      )}
    </div>
  );
}
