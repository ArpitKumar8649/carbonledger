import { API_URL } from "../services/api";
import { useState } from "react";
import { Leaf, Loader2, Check } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

const PRESET_ACTIONS = [
  { label: "No car today", kg: 5.0 },
  { label: "Plant-based meal", kg: 2.0 },
  { label: "Air-dried laundry", kg: 1.0 },
  { label: "Cold wash", kg: 0.5 },
  { label: "Reusable bag", kg: 0.1 },
];

export default function GreenActionLogger({ onLogged }: { onLogged?: () => void }) {
  const [isOther, setIsOther] = useState(false);
  const [otherText, setOtherText] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const { uid } = useAuth();

  const logAction = async (action_description: string, is_custom: boolean, estimated_savings_kg?: number) => {
    setLoading(true);
    setSuccessMsg("");
    try {
      const res = await fetch(`${API_URL}/api/logGreenAction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          action_description,
          is_custom,
          estimated_savings_kg
        })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`+${data.estimated_savings_kg} kg added to your Savings Bank 🎉`);
        setOtherText("");
        setIsOther(false);
        if (onLogged) onLogged();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setTimeout(() => setSuccessMsg(""), 3000);
    }
  };

  return (
    <div className="bg-[#0c181c]/50 backdrop-blur-md border border-white/10 rounded-2xl p-5 relative overflow-hidden shadow-[0_4px_16px_0_rgba(0,0,0,0.2)]">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
          <Leaf className="w-4 h-4 text-emerald-400" />
        </div>
        <h3 className="text-white font-medium">Quick Log Green Action</h3>
      </div>
      
      <div className="flex flex-wrap gap-2">
        {PRESET_ACTIONS.map(action => (
          <button
            key={action.label}
            disabled={loading}
            onClick={() => logAction(action.label, false, action.kg)}
            className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm text-sm text-[#a2bdc4] hover:bg-white/10 hover:text-white transition-colors disabled:opacity-50 flex items-center gap-1 shadow-sm"
          >
            {action.label}
            <span className="text-emerald-500/50 text-xs">+{action.kg}kg</span>
          </button>
        ))}
        <button
          disabled={loading}
          onClick={() => setIsOther(!isOther)}
          className={`px-3 py-1.5 rounded-full border text-sm transition-colors disabled:opacity-50 backdrop-blur-sm shadow-sm ${isOther ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 'bg-white/5 border-white/10 text-[#a2bdc4] hover:bg-white/10 hover:text-white'}`}
        >
          Other...
        </button>
      </div>

      {isOther && (
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            placeholder="What did you do? (e.g. Bicycled to work)"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder-[#45616b] focus:outline-none focus:border-emerald-500 backdrop-blur-sm"
          />
          <button
            disabled={loading || !otherText.trim()}
            onClick={() => logAction(otherText, true)}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:hover:bg-emerald-500 flex items-center justify-center min-w-[80px]"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Save"}
          </button>
        </div>
      )}

      {/* Success Toast Overlay */}
      <div className={`absolute inset-0 bg-[#0c181c]/90 backdrop-blur-sm flex items-center justify-center transition-all duration-300 ${successMsg ? 'opacity-100 z-10' : 'opacity-0 -z-10 pointer-events-none'}`}>
        <div className="flex items-center gap-2 text-emerald-400 font-medium bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20">
          <Check className="w-5 h-5" />
          {successMsg}
        </div>
      </div>
    </div>
  );
}
