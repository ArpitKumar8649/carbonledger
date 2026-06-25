import { useEffect, useState, useMemo } from "react";
import { motion } from "motion/react";
import { Leaf } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { getDailyBriefing } from "../services/api";

type TwinStage = "seed" | "sprout" | "sapling" | "youngTree" | "flourishing";
type HealthStatus = "thriving" | "steady" | "wilting";

const STAGE_CONFIG: Record<TwinStage, { label: string; icon: string; description: string }> = {
  seed:        { label: "Seed",             icon: "🌰", description: "Just planted — every journey starts here" },
  sprout:      { label: "Sprout",           icon: "🌱", description: "First green shoots emerging" },
  sapling:     { label: "Sapling",          icon: "🌿", description: "Growing stronger every day" },
  youngTree:   { label: "Young Tree",       icon: "🌳", description: "A thriving presence taking shape" },
  flourishing: { label: "Flourishing Tree", icon: "🌸", description: "In full bloom — remarkable progress" },
};

function getStage(progress: number): TwinStage {
  if (progress < 0.10) return "seed";
  if (progress < 0.35) return "sprout";
  if (progress < 0.65) return "sapling";
  if (progress < 0.90) return "youngTree";
  return "flourishing";
}

function getHealth(totalUsed: number, budget: number): HealthStatus {
  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const idealPaceToday = budget * (dayOfMonth / daysInMonth);

  if (totalUsed <= idealPaceToday) return "thriving";
  if (totalUsed <= idealPaceToday * 1.15) return "steady";
  return "wilting";
}

// SVG Colors by health
const HEALTH_COLORS: Record<HealthStatus, { leaf: string; trunk: string; glow: string; ground: string }> = {
  thriving: { leaf: "#34d399", trunk: "#6b4c2a", glow: "rgba(52,211,153,0.3)", ground: "#065f46" },
  steady:   { leaf: "#86efac", trunk: "#7c5e3a", glow: "rgba(134,239,172,0.15)", ground: "#14532d" },
  wilting:  { leaf: "#fcd34d", trunk: "#92775a", glow: "rgba(252,211,77,0.15)", ground: "#713f12" },
};

function TreeSVG({ stage, health }: { stage: TwinStage; health: HealthStatus }) {
  const colors = HEALTH_COLORS[health];

  return (
    <svg viewBox="0 0 200 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      {/* Glow */}
      <defs>
        <radialGradient id="twinGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={colors.glow} />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <filter id="twinBlur">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Ground line */}
      <ellipse cx="100" cy="170" rx="60" ry="8" fill={colors.ground} opacity="0.4" />

      {stage === "seed" && (
        <>
          {/* Bare soil with small seed */}
          <ellipse cx="100" cy="168" rx="30" ry="5" fill="#3b2f1e" opacity="0.6" />
          <circle cx="100" cy="158" r="6" fill="#92775a" stroke="#6b4c2a" strokeWidth="1.5" />
          <path d="M100 152 Q102 146 106 148" fill={colors.leaf} opacity="0.6" />
        </>
      )}

      {stage === "sprout" && (
        <>
          {/* Small stem with 2 leaves */}
          <line x1="100" y1="168" x2="100" y2="138" stroke={colors.trunk} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="92" cy="142" rx="10" ry="5" fill={colors.leaf} transform="rotate(-30 92 142)" />
          <ellipse cx="108" cy="138" rx="10" ry="5" fill={colors.leaf} transform="rotate(25 108 138)" opacity="0.9" />
          {/* Soil */}
          <ellipse cx="100" cy="168" rx="20" ry="4" fill="#3b2f1e" opacity="0.5" />
        </>
      )}

      {stage === "sapling" && (
        <>
          {/* Thin trunk with 6 leaves */}
          <line x1="100" y1="168" x2="100" y2="105" stroke={colors.trunk} strokeWidth="5" strokeLinecap="round" />
          <line x1="100" y1="130" x2="82" y2="118" stroke={colors.trunk} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="100" y1="120" x2="118" y2="108" stroke={colors.trunk} strokeWidth="2.5" strokeLinecap="round" />
          {/* Leaves */}
          {[
            { cx: 78, cy: 112, r: 12 }, { cx: 122, cy: 102, r: 12 },
            { cx: 92, cy: 98, r: 13 }, { cx: 108, cy: 95, r: 13 },
            { cx: 100, cy: 88, r: 14 }, { cx: 86, cy: 105, r: 10 },
          ].map((l, i) => (
            <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={colors.leaf} opacity={0.75 + i * 0.04} />
          ))}
          <ellipse cx="100" cy="168" rx="18" ry="4" fill="#3b2f1e" opacity="0.5" />
        </>
      )}

      {stage === "youngTree" && (
        <>
          {/* Fuller trunk with canopy */}
          <path d="M96 168 Q94 140 92 120 L96 100 L100 95 L104 100 L108 120 Q106 140 104 168 Z" fill={colors.trunk} />
          <line x1="94" y1="135" x2="75" y2="120" stroke={colors.trunk} strokeWidth="3" strokeLinecap="round" />
          <line x1="106" y1="130" x2="125" y2="115" stroke={colors.trunk} strokeWidth="3" strokeLinecap="round" />
          {/* Full canopy */}
          <circle cx="100" cy="75" r="30" fill={colors.leaf} opacity="0.85" filter="url(#twinBlur)" />
          {[
            { cx: 78, cy: 85, r: 16 }, { cx: 122, cy: 82, r: 16 },
            { cx: 70, cy: 95, r: 13 }, { cx: 130, cy: 92, r: 13 },
            { cx: 88, cy: 68, r: 15 }, { cx: 112, cy: 66, r: 15 },
            { cx: 100, cy: 58, r: 18 }, { cx: 76, cy: 72, r: 12 },
            { cx: 124, cy: 72, r: 12 },
          ].map((l, i) => (
            <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={colors.leaf} opacity={0.65 + i * 0.03} />
          ))}
          <ellipse cx="100" cy="168" rx="22" ry="5" fill="#3b2f1e" opacity="0.5" />
        </>
      )}

      {stage === "flourishing" && (
        <>
          {/* Full tree with blossoms */}
          <path d="M94 168 Q90 140 88 115 L94 95 L100 88 L106 95 L112 115 Q110 140 106 168 Z" fill={colors.trunk} />
          <line x1="92" y1="130" x2="70" y2="110" stroke={colors.trunk} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="108" y1="125" x2="130" y2="105" stroke={colors.trunk} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="95" y1="115" x2="78" y2="98" stroke={colors.trunk} strokeWidth="2.5" strokeLinecap="round" />
          {/* Massive canopy */}
          <circle cx="100" cy="68" r="38" fill={colors.leaf} opacity="0.75" filter="url(#twinBlur)" />
          {[
            { cx: 72, cy: 80, r: 18 }, { cx: 128, cy: 78, r: 18 },
            { cx: 62, cy: 92, r: 14 }, { cx: 138, cy: 88, r: 14 },
            { cx: 82, cy: 58, r: 17 }, { cx: 118, cy: 56, r: 17 },
            { cx: 100, cy: 45, r: 22 }, { cx: 70, cy: 66, r: 14 },
            { cx: 130, cy: 64, r: 14 }, { cx: 90, cy: 48, r: 13 },
            { cx: 110, cy: 46, r: 13 },
          ].map((l, i) => (
            <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={colors.leaf} opacity={0.6 + i * 0.03} />
          ))}
          {/* Blossoms */}
          {[
            { cx: 80, cy: 60 }, { cx: 120, cy: 55 }, { cx: 95, cy: 42 },
            { cx: 110, cy: 68 }, { cx: 75, cy: 78 }, { cx: 125, cy: 72 },
            { cx: 100, cy: 35 }, { cx: 88, cy: 52 },
          ].map((b, i) => (
            <circle key={`b${i}`} cx={b.cx} cy={b.cy} r="3.5" fill="#f9a8d4" opacity={0.7 + i * 0.03}>
              <animate attributeName="opacity" values="0.5;0.9;0.5" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {/* Glow circle */}
          <circle cx="100" cy="68" r="50" fill="url(#twinGlow)" />
          <ellipse cx="100" cy="168" rx="25" ry="5" fill="#3b2f1e" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

export default function CarbonTwin() {
  const { footprintAnalysis, transactions } = useAppContext();
  const { uid } = useAuth();
  const [briefing, setBriefing] = useState<string>("");
  const [briefingLoading, setBriefingLoading] = useState(true);

  const totalUsed = useMemo(
    () => transactions.reduce((acc, t) => acc + t.co2_kg, 0),
    [transactions]
  );

  const rung1 = footprintAnalysis?.ladder.today || 400;
  const rung3 = footprintAnalysis?.ladder.month6 || 280;
  const budget = footprintAnalysis?.monthly_budget_kg || 250;
  const archetype = footprintAnalysis?.archetype || "Balanced Beginner";

  const twinProgress = useMemo(() => {
    if (rung1 === rung3) return 0;
    return Math.max(0, Math.min(1, (rung1 - totalUsed) / (rung1 - rung3)));
  }, [rung1, rung3, totalUsed]);

  const stage = getStage(twinProgress);
  const health = getHealth(totalUsed, budget);
  const stageConfig = STAGE_CONFIG[stage];

  // Fetch daily briefing on mount and when health changes
  useEffect(() => {
    if (!uid) return;
    setBriefingLoading(true);
    getDailyBriefing(uid, transactions, health, archetype)
      .then((data) => setBriefing(data.briefing))
      .catch(() => setBriefing("Welcome back! Log your activities to track your carbon journey."))
      .finally(() => setBriefingLoading(false));
  }, [uid, health, transactions.length, archetype]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden"
    >
      {/* Subtle background pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02] bg-[linear-gradient(to_right,#e0e7e9_1px,transparent_1px),linear-gradient(to_bottom,#e0e7e9_1px,transparent_1px)] bg-[size:20px_20px]" />

      <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        {/* Tree SVG */}
        <div className="w-36 h-36 sm:w-44 sm:h-44 shrink-0">
          <TreeSVG stage={stage} health={health} />
        </div>

        {/* Info column */}
        <div className="flex-1 text-center sm:text-left space-y-4">
          {/* Stage badge + health */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="text-2xl">{stageConfig.icon}</span>
            <h2 className="font-display text-xl sm:text-2xl text-white font-medium">
              {stageConfig.label}
            </h2>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
              health === "thriving"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : health === "steady"
                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                : "bg-red-500/15 text-red-400 border border-red-500/30"
            }`}>
              {health}
            </span>
          </div>

          <p className="text-[#7ea0aa] text-sm">{stageConfig.description}</p>

          {/* Progress bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] font-mono text-[#527079]">
              <span>Twin Progress</span>
              <span>{(twinProgress * 100).toFixed(0)}%</span>
            </div>
            <div className="h-2 bg-[#122229] rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${twinProgress * 100}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className={`h-full rounded-full ${
                  health === "thriving"
                    ? "bg-gradient-to-r from-emerald-600 to-emerald-400"
                    : health === "steady"
                    ? "bg-gradient-to-r from-amber-600 to-amber-400"
                    : "bg-gradient-to-r from-red-600 to-red-400"
                }`}
              />
            </div>
          </div>

          {/* Greenie speech bubble */}
          <div className="bg-[#0d1c21]/80 border border-[#1b343e] rounded-2xl rounded-tl-sm p-4 relative">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Leaf className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-mono text-emerald-500/70 uppercase tracking-wider block mb-1">
                  Greenie Daily
                </span>
                {briefingLoading ? (
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.3s]" />
                  </div>
                ) : (
                  <p className="text-[#c1d6dc] text-sm leading-relaxed">{briefing}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
