import {
  MapPin,
  Users,
  Car,
  Lightbulb,
  Utensils,
  ShoppingBag,
  CheckCircle,
  Compass,
} from "lucide-react";

const CHECKLIST_ITEMS = [
  { label: "Location", key: "location", icon: MapPin },
  { label: "Household", key: "household", icon: Users },
  { label: "Transport", key: "transport", icon: Car },
  { label: "Home Energy", key: "energy", icon: Lightbulb },
  { label: "Diet Pattern", key: "diet", icon: Utensils },
  { label: "Shopping", key: "shopping", icon: ShoppingBag },
] as const;

interface ProgressSidebarProps {
  extractedState: Record<string, boolean>;
  isTraditionalForm: boolean;
  onToggleMode: () => void;
}

export default function ProgressSidebar({
  extractedState,
  isTraditionalForm,
  onToggleMode,
}: ProgressSidebarProps) {
  const completedCount = CHECKLIST_ITEMS.filter(
    (item) => extractedState[item.key as string] === true
  ).length;

  return (
    <div
      id="progress_card"
      className="lg:col-span-4 bg-[#0a1418] border border-[#122229] rounded-2xl p-6 shadow-xl space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
          <Compass className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="font-display font-semibold text-lg text-white">
            Green Account Setup
          </h2>
          <p className="text-xs text-[#96aeb5]">
            Estimate your initial budget
          </p>
        </div>
      </div>

      {/* Progress Circle & Text */}
      <div className="bg-[#070e10]/80 rounded-xl p-4 border border-[#111e22] flex items-center gap-4">
        <div className="relative w-14 h-14 flex items-center justify-center">
          {/* Ring background */}
          <svg className="absolute inset-0 w-full h-full transform -rotate-90">
            <circle
              cx="28"
              cy="28"
              r="23"
              stroke="#132329"
              strokeWidth="4"
              fill="transparent"
            />
            <circle
              cx="28"
              cy="28"
              r="23"
              stroke="#10b981"
              strokeWidth="4"
              fill="transparent"
              strokeDasharray={144.5}
              strokeDashoffset={
                144.5 -
                (144.5 * (isTraditionalForm ? 6 : completedCount)) / 6
              }
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <span className="font-mono text-sm font-semibold text-white">
            {isTraditionalForm ? "6" : Math.min(6, completedCount)}/6
          </span>
        </div>
        <div>
          <span className="text-xs text-[#96aeb5] block">
            Profile Completeness
          </span>
          <span className="text-sm font-semibold text-emerald-400">
            {isTraditionalForm
              ? "Form entries verified"
              : completedCount === 0
              ? "Starting conversation..."
              : completedCount >= 6
              ? "Interview complete!"
              : `Logging parameter ${completedCount + 1} of 6`}
          </span>
        </div>
      </div>

      {/* Checklist steps */}
      <div className="space-y-3.5 pt-2">
        <span className="text-xs font-mono uppercase tracking-wider text-emerald-500/65 block">
          Assessment Parameters
        </span>
        <div className="space-y-2.5">
          {CHECKLIST_ITEMS.map((item, idx) => {
            const IconComp = item.icon;
            const isCompleted = isTraditionalForm
              ? true
              : extractedState[item.key as string] === true;

            const firstUncompletedIndex = CHECKLIST_ITEMS.findIndex(
              (i) => !extractedState[i.key as string]
            );
            const isActive =
              !isTraditionalForm && idx === firstUncompletedIndex;

            return (
              <div
                key={item.label}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  isActive
                    ? "bg-[#102a24] border-emerald-500/30 text-white translate-x-1"
                    : isCompleted
                    ? "bg-[#0b181b]/60 border-[#112429] text-[#78969f]"
                    : "bg-[#081013]/20 border-transparent text-[#536d75]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-1.5 rounded-lg ${
                      isActive
                        ? "bg-emerald-500/20 text-emerald-300"
                        : isCompleted
                        ? "bg-[#11272d] text-emerald-400"
                        : "bg-[#0b1417] text-[#536d75]"
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
                <div>
                  {isCompleted ? (
                    <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                      <CheckCircle className="w-3.5 h-3.5 fill-emerald-500/5" />
                    </div>
                  ) : isActive ? (
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px] font-mono font-bold animate-pulse">
                      Active
                    </div>
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-[#1d3138]" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Traditional Form vs Chat trigger link */}
      <div className="pt-4 border-t border-[#122229] text-center">
        <button
          id="swap_mode_btn"
          onClick={onToggleMode}
          className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition underline decoration-emerald-500/30 underline-offset-4"
        >
          {isTraditionalForm
            ? "Prefer chatting with Greenie?"
            : "Rather skip with a quick form?"}
        </button>
      </div>
    </div>
  );
}
