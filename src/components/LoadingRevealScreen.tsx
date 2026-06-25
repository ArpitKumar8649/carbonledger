import { motion } from "motion/react";
import { Leaf, Cpu, Database, CloudRain } from "lucide-react";
import { useState, useEffect } from "react";

export default function LoadingRevealScreen() {
  const [loadingText, setLoadingText] = useState("Analyzing your responses...");

  useEffect(() => {
    const messages = [
      "Calculating carbon baseline...",
      "Assigning Carbon Archetype...",
      "Generating starter mission...",
      "Allocating initial Savings Bank...",
      "Finalizing Greenie setup...",
    ];
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % messages.length;
      setLoadingText(messages[i]);
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      key="loading-reveal"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
      className="flex flex-col items-center justify-center min-h-[60vh] w-full text-center space-y-8"
    >
      <div className="relative">
        <div className="w-24 h-24 rounded-full bg-[#0a1418] border border-[#1b343e] flex items-center justify-center shadow-2xl relative z-10">
          <Leaf className="w-10 h-10 text-emerald-500 animate-pulse" />
        </div>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
          className="absolute inset-[-15px] border-2 border-dashed border-emerald-500/30 rounded-full"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
          className="absolute inset-[-30px] border border-teal-500/10 rounded-full"
        />
      </div>

      <div className="space-y-4 max-w-sm w-full">
        <h3 className="text-xl font-display text-white font-medium">Crunching the numbers</h3>
        
        <div className="h-12 flex items-center justify-center text-sm font-mono text-emerald-400 bg-[#0a1418] rounded-xl border border-[#122229]">
          <motion.span
            key={loadingText}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="block"
          >
            {loadingText}
          </motion.span>
        </div>

        <div className="w-full h-1.5 bg-[#0a1418] rounded-full overflow-hidden">
          <motion.div
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 5, ease: "easeInOut" }}
            className="h-full bg-gradient-to-r from-emerald-600 to-teal-400"
          />
        </div>
      </div>

      <div className="flex gap-6 mt-8 opacity-40">
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity, delay: 0 }}>
          <Cpu className="w-5 h-5 text-emerald-200" />
        </motion.div>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}>
          <Database className="w-5 h-5 text-teal-200" />
        </motion.div>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity, delay: 1.2 }}>
          <CloudRain className="w-5 h-5 text-cyan-200" />
        </motion.div>
      </div>
    </motion.div>
  );
}
