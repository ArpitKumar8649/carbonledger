import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Calendar, TrendingUp, TrendingDown, Lightbulb, FileText, Clock } from "lucide-react";
import { useAppContext } from "../context/AppContext";

export interface StatementData {
  narrative: string;
  swap_suggestion: {
    description: string;
    based_on: string;
    estimated_savings_kg: number;
  };
  projection_note: string;
  biggest_mover: {
    category: string;
    this_week_kg: number;
    last_week_kg: number;
    delta_kg: number;
    delta_pct: number;
  };
  projection: {
    month_to_date_kg: number;
    projected_month_end_kg: number;
    monthly_budget_kg: number;
    on_track: boolean;
  };
  week_start_date: string;
  date_range: string;
  generated_at?: any;
}

interface BankersNoteProps {
  statement: StatementData | null;
  isLoading: boolean;
  onRefresh?: () => void;
}

export default function BankersNote({ statement, isLoading, onRefresh }: BankersNoteProps) {
  const { setScreen } = useAppContext();
  const [timeLeft, setTimeLeft] = useState<{ d: number, h: number, m: number, s: number } | null>(null);

  useEffect(() => {
    if (!statement || !statement.generated_at) return;

    // Determine target time (7 days after generated_at)
    // Firestore timestamp or ISO string handling
    const generatedDate = statement.generated_at?.seconds 
      ? new Date(statement.generated_at.seconds * 1000) 
      : new Date(statement.generated_at);
      
    if (isNaN(generatedDate.getTime())) {
       return;
    }

    const targetDate = new Date(generatedDate.getTime() + 7 * 24 * 60 * 60 * 1000);

    const interval = setInterval(() => {
      const now = new Date();
      const diff = targetDate.getTime() - now.getTime();

      if (diff <= 0) {
        clearInterval(interval);
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 });
        if (onRefresh) onRefresh();
      } else {
        setTimeLeft({
          d: Math.floor(diff / (1000 * 60 * 60 * 24)),
          h: Math.floor((diff / (1000 * 60 * 60)) % 24),
          m: Math.floor((diff / 1000 / 60) % 60),
          s: Math.floor((diff / 1000) % 60)
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [statement, onRefresh]);

  if (isLoading) {
    return (
      <div className="bg-[#fdfbf7] p-6 rounded-2xl border border-[#e5e1d8] flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-3 text-[#8b867c]">
          <FileText className="w-8 h-8 animate-pulse" />
          <p className="font-serif text-sm">Greenie is drafting your statement...</p>
        </div>
      </div>
    );
  }

  if (statement && (statement as any).error) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-[#fcfaf5] rounded-2xl border border-rose-200 p-6 flex flex-col items-center justify-center text-rose-600 gap-3 min-h-[300px]">
        <p className="font-medium text-sm">Failed to generate weekly insight.</p>
        <p className="text-xs text-rose-500/80">{(statement as any).error}</p>
      </div>
    );
  }

  if (!statement || !statement.biggest_mover) return null;

  const isUp = statement.biggest_mover.delta_kg > 0;
  const progressPct = Math.min((statement.projection.projected_month_end_kg / statement.projection.monthly_budget_kg) * 100, 100);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Statement Card Styled like a physical letter */}
      <div className="bg-[#fcfaf5] rounded-t-2xl rounded-b-md border border-[#e6e2d6] shadow-[0_4px_12px_rgba(0,0,0,0.1)] relative overflow-hidden text-[#2c3e45]">
        
        {/* Letterhead */}
        <div className="border-b border-[#e6e2d6] p-6 flex justify-between items-start bg-white/50 backdrop-blur-sm">
          <div>
            <h3 className="font-serif text-2xl font-bold text-[#1a2e35]">Weekly Statement</h3>
            <div className="flex items-center gap-2 text-[#687e85] mt-1 text-sm">
              <Calendar className="w-4 h-4" />
              <span>{statement.date_range}</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-800 flex items-center justify-center font-serif text-xl shadow-sm">
            G
          </div>
        </div>

        {/* Narrative */}
        <div className="p-6 md:px-8 space-y-6">
          <p className="font-serif text-lg leading-relaxed text-[#3a5259]">
            {statement.narrative}
          </p>

          {/* Biggest Mover */}
          <div className="bg-white border border-[#e6e2d6] rounded-xl p-4 flex items-center gap-4 shadow-sm">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isUp ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
              {isUp ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold tracking-wider text-[#8b9ba0] uppercase">Biggest Mover</p>
              <p className="font-medium text-[#1a2e35] capitalize">{statement.biggest_mover.category}</p>
            </div>
            <div className="text-right">
              <p className={`font-mono text-lg font-bold ${isUp ? 'text-rose-600' : 'text-emerald-600'}`}>
                {isUp ? '+' : ''}{statement.biggest_mover.delta_pct}%
              </p>
              <p className="text-xs text-[#687e85]">vs last week</p>
            </div>
          </div>

          {/* Swap Suggestion Tip Box */}
          <div className="bg-emerald-50/50 border border-emerald-200/50 rounded-xl p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-100/50 rounded-full blur-2xl -mr-10 -mt-10" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-emerald-800 mb-2 font-medium">
                <Lightbulb className="w-5 h-5" />
                <span>Smart Swap Suggestion</span>
              </div>
              <p className="text-[#3a5259] leading-relaxed mb-3">
                {statement.swap_suggestion.description}
              </p>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-sm font-medium border border-emerald-200">
                <span>≈ Save {statement.swap_suggestion.estimated_savings_kg} kg CO₂</span>
              </div>
            </div>
          </div>

          {/* Projection Line */}
          <div className="space-y-3 pt-2">
            <p className="text-sm font-medium text-[#687e85]">{statement.projection_note}</p>
            <div className="relative h-2 bg-[#e6e2d6] rounded-full overflow-hidden">
              <div 
                className={`absolute left-0 top-0 bottom-0 rounded-full ${statement.projection.on_track ? 'bg-emerald-500' : 'bg-rose-400'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs font-mono text-[#8b9ba0]">
              <span>Current: {statement.projection.month_to_date_kg}kg</span>
              <span>Budget: {statement.projection.monthly_budget_kg}kg</span>
            </div>
          </div>
        </div>

        {/* Sign-off */}
        <div className="p-6 md:px-8 border-t border-[#e6e2d6]/50 bg-[#faf8f2]">
          <p className="font-serif italic text-[#687e85]">
            — Greenie, your Carbon Banker 🌱
          </p>
        </div>
      </div>

      {/* Footer controls: Timer */}
      <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        {timeLeft ? (
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#122229] border border-[#1b343e]">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-[#a2bdc4]">Next statement in:</span>
            <div className="flex gap-1 font-mono text-emerald-400 text-sm font-medium tracking-tight">
              <span>{timeLeft.d}d</span>:<span>{timeLeft.h.toString().padStart(2, '0')}h</span>:<span>{timeLeft.m.toString().padStart(2, '0')}m</span>:<span>{timeLeft.s.toString().padStart(2, '0')}s</span>
            </div>
          </div>
        ) : (
          <div /> // spacer
        )}
      </div>
    </div>
  );
}
