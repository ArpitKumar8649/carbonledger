import { motion } from "motion/react";
import { Leaf, ArrowRight, Footprints } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { ARCHETYPES } from "../utils/carbonCalculator";

export default function RevealScreen() {
  const { footprintAnalysis, setScreen } = useAppContext();

  if (!footprintAnalysis) return null;

  const archData =
    ARCHETYPES[footprintAnalysis.archetype] ||
    ARCHETYPES["Balanced Beginner"];

  const staggerVar = {
    hidden: { opacity: 0, y: 30 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.4,
        duration: 0.8,
        ease: "easeOut",
      },
    }),
  };

  return (
    <motion.div key="reveal-screen" className="w-full">
      <div className="max-w-3xl mx-auto space-y-8 pb-16 pt-8 px-4">
        {/* 1. Carbon Archetype Card */}
        <motion.div
          custom={0}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div
            className={`p-8 sm:p-10 rounded-[2rem] bg-gradient-to-br ${archData.bgGradient} border border-[#203c46] shadow-2xl flex flex-col items-center text-center space-y-5 relative overflow-hidden`}
          >
            <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(to_right,#e0e7e9_1px,transparent_1px),linear-gradient(to_bottom,#e0e7e9_1px,transparent_1px)] bg-[size:24px_24px]" />
            <span className="text-6xl drop-shadow-lg relative z-10">
              {archData.icon}
            </span>
            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl font-display font-medium text-white mb-2 tracking-tight">
                You're an{" "}
                <span className="font-semibold text-emerald-300">
                  {archData.name}
                </span>
              </h2>
              <p className="text-[#a2bdc4] text-sm sm:text-base font-medium">
                {archData.tagline}
              </p>
            </div>
          </div>
        </motion.div>

        {/* 2. Welcome Statement */}
        <motion.div
          custom={1}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div className="px-6 py-5 bg-[#0a1418] border-l-4 border-emerald-500 rounded-r-2xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <Leaf className="w-24 h-24" />
            </div>
            <p className="text-[#c1d6dc] text-sm sm:text-base leading-relaxed relative z-10 font-medium">
              {footprintAnalysis.welcome_statement}
            </p>
          </div>
        </motion.div>

        {/* 3. Horizontal Carbon Ladder + Compare */}
        <motion.div
          custom={2}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl space-y-8 relative overflow-hidden">
            <div className="text-center">
              <h4 className="font-display font-medium text-xl text-white">
                Your Carbon Ladder
              </h4>
              <p className="text-xs text-[#527079] mt-1">
                3-Rung Progress Trajectory
              </p>
            </div>

            <div className="relative pt-6 pb-2 px-4 sm:px-8">
              {/* Horizontal Footprints Track */}
              <div className="absolute top-1/2 left-0 w-full flex justify-between items-center -translate-y-1/2 px-4 sm:px-8 pointer-events-none">
                {Array.from({ length: 14 }).map((_, i) => (
                  <Footprints 
                    key={i} 
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${i <= 4 ? 'text-emerald-400 opacity-80 drop-shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'text-[#16272e] opacity-80'} ${i % 2 === 0 ? '-scale-x-100 rotate-[20deg] -translate-y-1.5' : 'rotate-[-20deg] translate-y-1.5'}`} 
                  />
                ))}
              </div>

              <div className="flex justify-between items-center relative z-10">
                {/* Today */}
                <div className="flex flex-col items-center gap-3 relative">
                  <div className="relative w-8 h-8 flex items-center justify-center mb-1">
                    <motion.div
                      animate={{ 
                        scale: [1, 1.15, 1],
                        rotate: [-8, 8, -8],
                        y: [0, -4, 0]
                      }}
                      transition={{ 
                        duration: 1.2, 
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                    >
                      <Footprints className="w-8 h-8 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
                    </motion.div>
                  </div>
                  <div className="text-center absolute top-8 w-24 -ml-12 left-1/2">
                    <span className="block text-xs font-semibold text-emerald-100">
                      Today
                    </span>
                    <span className="block text-[11px] font-mono text-[#a2bdc4] mt-0.5">
                      {footprintAnalysis.ladder.today} kg
                    </span>
                  </div>
                </div>
                {/* Month 1 */}
                <div className="flex flex-col items-center gap-3 relative">
                  <div className="w-4 h-4 rounded-full bg-[#1b343e] border-2 border-[#3d575f]" />
                  <div className="text-center absolute top-8 w-24 -ml-12 left-1/2">
                    <span className="block text-xs font-medium text-[#7ea0aa]">
                      Month 1 Budget
                    </span>
                    <span className="block text-[11px] font-mono text-emerald-400 mt-0.5">
                      {footprintAnalysis.ladder.month1} kg
                    </span>
                  </div>
                </div>
                {/* 6 Month Goal */}
                <div className="flex flex-col items-center gap-3 relative">
                  <div className="w-4 h-4 rounded-full bg-[#122229] border-2 border-[#2a454f]" />
                  <div className="text-center absolute top-8 w-24 -ml-12 left-1/2">
                    <span className="block text-xs font-medium text-[#527079]">
                      6-Month Goal
                    </span>
                    <span className="block text-[11px] font-mono text-teal-300 mt-0.5">
                      {footprintAnalysis.ladder.month6} kg
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* How You Compare Strip */}
            <div className="mt-12 pt-6 border-t border-[#122229] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
              <span className="text-[#527079] font-mono uppercase tracking-wider font-semibold">
                How You Compare
              </span>
              <div className="flex items-center gap-6">
                <span className="text-[#a2bdc4]">
                  National{" "}
                  <span className="text-white font-mono ml-1.5 bg-[#122229] px-2 py-1 rounded">
                    {footprintAnalysis.comparison.national_avg_monthly_kg}{" "}
                    kg
                  </span>
                </span>
                <span className="text-[#a2bdc4]">
                  Global{" "}
                  <span className="text-white font-mono ml-1.5 bg-[#122229] px-2 py-1 rounded">
                    {footprintAnalysis.comparison.global_avg_monthly_kg}{" "}
                    kg
                  </span>
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* 4. Account Opens With */}
        <motion.div
          custom={3}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div className="text-center space-y-3 py-6 bg-[#0a1418]/50 rounded-3xl border border-[#1b343e] max-w-sm mx-auto shadow-inner">
            <h3 className="font-display text-sm uppercase tracking-widest text-[#7ea0aa] font-medium">
              Your initial budget
            </h3>
            <div className="flex flex-col items-center justify-center">
              <span className="text-6xl font-mono text-white font-bold drop-shadow-[0_0_15px_rgba(255,255,255,0.1)] leading-none">
                {footprintAnalysis.monthly_budget_kg}
              </span>
              <span className="text-lg text-emerald-400 font-sans tracking-tight leading-tight mt-2">
                kg CO₂/month
              </span>
            </div>
          </div>
        </motion.div>

        {/* 5. Carbon Twin */}
        <motion.div
          custom={4}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div className="flex flex-col items-center justify-center py-8 bg-gradient-to-b from-[#0a1418]/50 to-transparent rounded-3xl mx-auto border border-[#1b343e] w-full max-w-sm">
            <div className="w-16 h-16 rounded-full bg-[#122b27] flex items-center justify-center mb-4 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-4 ring-[#0a1418]">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-emerald-400"
              >
                <path d="M12 22c0-4.5-3.5-8-8-8" />
                <path d="M12 22V10" />
                <path d="M12 22c0-4.5 3.5-8 8-8" />
                <path d="M12 10c0-4.5-3.5-8-8-8" />
              </svg>
            </div>
            <span className="text-xs font-mono text-emerald-500/80 uppercase tracking-widest text-center font-bold">
              Your Carbon Twin <br />
              <span className="text-white/40 tracking-widest mt-1 block font-normal">
                Day 1
              </span>
            </span>
          </div>
        </motion.div>

        {/* 6. Welcome Bonus Banner */}
        <motion.div
          custom={5}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-center gap-4 shadow-xl">
            <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center shrink-0">
              <span className="text-xl">🎉</span>
            </div>
            <div className="text-center sm:text-left">
              <span className="block text-emerald-100 font-medium text-sm sm:text-base">
                <strong className="text-emerald-400 font-semibold">
                  Welcome Bonus:
                </strong>{" "}
                +
                {footprintAnalysis.savings_ledger[0]?.co2_saved_kg || 5}{" "}
                kg added to your Savings Bank
              </span>
              <span className="text-[#7ea0aa] text-xs mt-0.5 block">
                A head start to offset your first week.
              </span>
            </div>
          </div>
        </motion.div>

        {/* 7. Starter Mission + Go to Dashboard */}
        <motion.div
          custom={6}
          initial="hidden"
          animate="visible"
          variants={staggerVar}
        >
          <div className="space-y-6 pt-6 pb-12 flex flex-col items-center">
            <div className="inline-flex bg-[#0a1418] border border-[#205146] text-emerald-300 rounded-full pl-2 pr-5 py-2 text-sm items-center gap-3 shadow-lg max-w-full">
              <span className="shrink-0 bg-emerald-500 text-[#0a1418] rounded-full w-7 h-7 flex items-center justify-center">
                <Leaf className="w-3.5 h-3.5" />
              </span>
              <span className="truncate font-medium">
                Start with: {footprintAnalysis.starter_mission}
              </span>
            </div>

            <button
              onClick={() => setScreen("dashboard")}
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-[#070d10] font-bold py-4 px-12 rounded-[1.25rem] text-base flex items-center justify-center gap-2 transition hover:-translate-y-0.5 shadow-[0_8px_20px_rgba(16,185,129,0.2)] disabled:opacity-50 cursor-pointer"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
