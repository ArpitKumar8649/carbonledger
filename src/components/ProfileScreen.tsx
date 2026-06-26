import { useState, useRef, useMemo, useEffect } from "react";
import { motion } from "motion/react";
import { User, Shield, Share2, Award, Calendar, Zap, CreditCard, ChevronRight, Settings, Download, Trash2, LogOut, CheckCircle2, Circle, Leaf } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { ARCHETYPES } from "../utils/carbonCalculator";
import { calculateCreditScore } from "../utils/creditScore";
import CarbonTwin from "./CarbonTwin";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import { getCarbonArchetypeData } from "../utils/archetypes";
import { API_URL } from "../services/api";
import { deleteCarbonAccount } from "../services/api";

export interface ProfileScreenProps {
  onNavigate?: (tab: string) => void;
}

// Semicircle Gauge Component
function ScoreGauge({ score, tier, color }: { score: number, tier: string, color: string }) {
  const min = 300;
  const max = 850;
  const normalized = Math.max(0, Math.min(1, (score - min) / (max - min)));
  
  const radius = 80;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (normalized * circumference);

  // Rotation for the needle
  const rotation = -90 + (normalized * 180);

  return (
    <div className="relative flex flex-col items-center">
      <svg className="w-48 h-28" viewBox="0 0 200 110">
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        {/* Background Track */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#1b343d"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Progress Track */}
        <motion.path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
        {/* Needle */}
        <motion.g
          initial={{ rotate: -90 }}
          animate={{ rotate: rotation }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          style={{ originX: "100px", originY: "100px" }}
        >
          <polygon points="96,100 104,100 100,25" fill="#e0e7e9" />
          <circle cx="100" cy="100" r="6" fill="#e0e7e9" />
        </motion.g>
      </svg>
      <div className="absolute bottom-0 flex flex-col items-center translate-y-4">
        <span className="text-4xl font-display font-bold text-white">{score}</span>
        <span className="text-xs font-mono font-bold tracking-wider uppercase" style={{ color }}>{tier}</span>
      </div>
    </div>
  );
}

// Sparkline Component
function Sparkline({ data, color }: { data: number[], color: string }) {
  const min = Math.min(...data) * 0.9;
  const max = Math.max(...data) * 1.1;
  const width = 120;
  const height = 30;

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((d - min) / (max - min)) * height;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      {data.map((d, i) => (
        <circle
          key={i}
          cx={(i / (data.length - 1)) * width}
          cy={height - ((d - min) / (max - min)) * height}
          r="2"
          fill="#0a1418"
          stroke={color}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export default function ProfileScreen({ onNavigate }: ProfileScreenProps = {}) {
  const { user, logout } = useAuth();
  const { footprintAnalysis, transactions, setScreen, handleReset } = useAppContext();
  const shareRef = useRef<HTMLDivElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [savingsLedger, setSavingsLedger] = useState<any[]>(footprintAnalysis?.savings_ledger || []);

  useEffect(() => {
    if (!user?.uid) return;
    fetch(`${API_URL}/api/getSavingsLedger?uid=${user.uid}`)
      .then(res => res.json())
      .then(data => {
        if (data.ledger) setSavingsLedger(data.ledger);
      })
      .catch(console.error);
  }, [user]);

  const scoreData = useMemo(() => {
    return calculateCreditScore(
      user?.uid || "user123",
      transactions,
      savingsLedger,
      footprintAnalysis?.monthly_budget_kg || 250
    );
  }, [user, transactions, savingsLedger, footprintAnalysis]);

  if (!footprintAnalysis) return null;

  const archData = ARCHETYPES[footprintAnalysis.archetype] || ARCHETYPES["Balanced Beginner"];

  const handleShareScore = async () => {
    if (!shareRef.current) return;
    try {
      const dataUrl = await toPng(shareRef.current, { cacheBust: true, pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `carbon-score-${scoreData.score}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Error generating image", err);
    }
  };

  const handleEditLifestyle = () => {
    setScreen("onboarding");
  };

  const handleDeleteAccount = async () => {
    if (!user?.uid) return;
    const confirmDelete = window.confirm("Are you sure you want to completely delete your CarbonLedger account? This action cannot be undone.");
    if (!confirmDelete) return;

    setIsDeleting(true);
    try {
      await deleteCarbonAccount(user.uid);
      await logout();
      setFootprintAnalysis(null);
      setTransactions([]);
      setScreen("landing");
    } catch (err) {
      console.error("Failed to delete account", err);
      alert("Failed to delete account. Please try again.");
      setIsDeleting(false);
    }
  };

  const milestones = [
    { id: "welcome", label: "Welcome Bonus", earned: true },
    { id: "7day", label: "7-Day Streak", earned: true },
    { id: "30day", label: "30-Day Streak", earned: false },
    { id: "scan", label: "First Scan", earned: transactions.some(t => t.input_method === "scan") },
    { id: "swap", label: "First Swap", earned: savingsLedger.length > 0 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto space-y-8 pb-16"
    >
      {/* 1. Identity Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className={`absolute inset-0 opacity-20 bg-gradient-to-br ${archData.bgGradient} pointer-events-none`} />
        
        <div className="w-24 h-24 rounded-full bg-[#1b343d] border-4 border-[#0a1418] shadow-xl overflow-hidden shrink-0 z-10 flex items-center justify-center">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <User className="w-10 h-10 text-[#96aeb5]" />
          )}
        </div>
        
        <div className="flex-1 text-center sm:text-left z-10 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <h1 className="text-3xl font-display font-medium text-white">{user?.displayName || "Carbon Pioneer"}</h1>
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="px-3 py-1 rounded-full bg-[#122229] border border-[#1b343d] text-xs font-mono text-[#96aeb5] flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-emerald-400" />
                Member since {new Date().toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
            <div className={`px-3 py-1.5 rounded-xl border border-[#2a454f] bg-[#0d1c21]/80 backdrop-blur-sm flex items-center gap-2 text-sm`}>
              <span>{archData.icon}</span>
              <span className="font-medium text-[#e0e7e9]">{archData.name}</span>
            </div>
            {/* Household Tag */}
            <button className="px-3 py-1.5 rounded-xl border border-[#1b343d] bg-[#0d1c21]/80 hover:bg-[#122830] transition flex items-center gap-2 text-sm text-[#96aeb5] group">
              <div className="flex -space-x-2">
                <div className="w-5 h-5 rounded-full bg-[#2a454f] border border-[#0d1c21] flex items-center justify-center text-[8px] font-bold">You</div>
              </div>
              <span>1 Member</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 transition" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2. Credit Score Gauge */}
        <div className="lg:col-span-5 bg-[#0a1418] border border-[#122229] rounded-3xl p-6 shadow-xl flex flex-col relative">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-display font-medium text-lg text-white">Carbon Credit Score</h3>
            <button 
              onClick={handleShareScore}
              className="p-2 rounded-full bg-[#0d1c21] border border-[#1b343d] text-[#96aeb5] hover:text-white hover:bg-[#122830] transition"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center pb-8 pt-4">
            <ScoreGauge score={scoreData.score} tier={scoreData.tier} color={scoreData.color} />
          </div>

          <div className="space-y-3 mt-4 px-4">
            <div className="flex items-center gap-3">
              <span className="w-16 text-[10px] font-mono text-[#527079] uppercase">Budget</span>
              <div className="flex-1 h-1.5 bg-[#122229] rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${scoreData.budget_score * 100}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-16 text-[10px] font-mono text-[#527079] uppercase">Actions</span>
              <div className="flex-1 h-1.5 bg-[#122229] rounded-full overflow-hidden">
                <div className="h-full bg-teal-400 rounded-full" style={{ width: `${scoreData.green_actions_score * 100}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-16 text-[10px] font-mono text-[#527079] uppercase">Trend</span>
              <div className="flex-1 h-1.5 bg-[#122229] rounded-full overflow-hidden">
                <div className="h-full bg-blue-400 rounded-full" style={{ width: `${scoreData.trend_score * 100}%` }} />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#122229] flex flex-col items-center">
            <span className="text-xs text-[#527079] mb-3">6-Month Trajectory</span>
            <Sparkline data={scoreData.sparkline} color={scoreData.color} />
          </div>
        </div>

        {/* Carbon Journey (Twin) */}
        <div className="lg:col-span-7 bg-[#0a1418] border border-[#122229] rounded-3xl p-6 shadow-xl flex flex-col">
          <h3 className="font-display font-medium text-lg text-white mb-6">Your Journey</h3>
          <div className="flex-1">
            {/* The existing CarbonTwin component contains both the ladder progress and the SVG illustration */}
            <CarbonTwin />
          </div>
        </div>
      </div>

      {/* 3. Gamification Grid */}
      <div className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl">
        <h3 className="font-display font-medium text-lg text-white mb-6">Stats & Milestones</h3>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          <div className="p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
            <span className="text-xs text-[#7ea0aa] block mb-1">Lifetime CO2 Logged</span>
            <span className="text-xl font-mono text-white">{transactions.reduce((acc, t) => acc + t.co2_kg, 0).toFixed(1)} <span className="text-sm text-[#527079]">kg</span></span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
            <span className="text-xs text-[#7ea0aa] block mb-1">Lifetime CO2 Saved</span>
            <span className="text-xl font-mono text-emerald-400">{savingsLedger.reduce((acc, s) => acc + s.amount, 0).toFixed(1)} <span className="text-sm text-[#527079]">kg</span></span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
            <span className="text-xs text-[#7ea0aa] block mb-1">Total Transactions</span>
            <span className="text-xl font-mono text-white">{transactions.length}</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
            <span className="text-xs text-[#7ea0aa] block mb-1">Current Streak</span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-mono text-white">4 <span className="text-sm text-[#527079]">days</span></span>
              <span className="text-[10px] text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">Best: 12</span>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
            <span className="text-xs text-[#7ea0aa] block mb-1">Smart Picks</span>
            <span className="text-xl font-mono text-teal-400">14</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
            <span className="text-xs text-[#7ea0aa] block mb-1">Swaps Matched</span>
            <span className="text-xl font-mono text-emerald-400">{savingsLedger.length}</span>
          </div>
        </div>

        <div className="pt-6 border-t border-[#122229]">
          <span className="text-xs text-[#527079] uppercase tracking-wider font-mono mb-4 block">Badges</span>
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {milestones.map(m => (
              <div 
                key={m.id} 
                className={`flex-shrink-0 flex flex-col items-center gap-2 p-3 rounded-2xl border ${
                  m.earned 
                    ? "bg-[#0d1c21] border-emerald-500/30" 
                    : "bg-[#070d10] border-[#16272e] opacity-50 grayscale"
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  m.earned ? "bg-gradient-to-br from-emerald-400/20 to-teal-500/20" : "bg-[#122229]"
                }`}>
                  <Award className={`w-6 h-6 ${m.earned ? "text-emerald-400" : "text-[#527079]"}`} />
                </div>
                <span className={`text-[10px] font-mono ${m.earned ? "text-white" : "text-[#527079]"}`}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Quick Links & Account Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl">
          <h3 className="font-display font-medium text-lg text-white mb-4">Quick Links</h3>
          <div className="space-y-2">
            <button onClick={() => onNavigate?.("bank")} className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d] hover:bg-[#122830] transition text-left group">
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <span className="text-sm font-medium text-white">Savings Bank</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#527079] group-hover:text-emerald-400 transition" />
            </button>
            <button onClick={() => onNavigate?.("statements")} className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d] hover:bg-[#122830] transition text-left group">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-teal-400" />
                <span className="text-sm font-medium text-white">Past Statements</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#527079] group-hover:text-teal-400 transition" />
            </button>
            <button onClick={handleEditLifestyle} className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d] hover:bg-[#122830] transition text-left group">
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5 text-blue-400" />
                <span className="text-sm font-medium text-white">Edit Lifestyle Profile</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#527079] group-hover:text-blue-400 transition" />
            </button>
          </div>
        </div>

        <div className="bg-[#0a1418] border border-[#122229] rounded-3xl p-6 sm:p-8 shadow-xl">
          <h3 className="font-display font-medium text-lg text-white mb-4">Account Settings</h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d]">
              <span className="text-sm text-[#e0e7e9]">Push Notifications</span>
              <div className="w-10 h-6 bg-emerald-500 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
              </div>
            </div>
            <button className="w-full flex items-center gap-3 p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d] hover:bg-[#122830] transition text-left text-sm text-[#e0e7e9]">
              <Download className="w-4 h-4 text-[#7ea0aa]" />
              Download my data as JSON
            </button>
            <button 
              onClick={async () => { 
                await logout(); 
                setFootprintAnalysis(null);
                setTransactions([]);
                setScreen("landing"); 
              }}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-[#0d1c21] border border-[#1b343d] hover:bg-[#122830] transition text-left text-sm text-[#e0e7e9]"
            >
              <LogOut className="w-4 h-4 text-[#7ea0aa]" />
              Sign Out
            </button>
            <button 
              onClick={handleDeleteAccount}
              disabled={isDeleting}
              className="w-full flex items-center gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition text-left text-sm text-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              {isDeleting ? "Deleting..." : "Delete my account"}
            </button>
          </div>
        </div>
      </div>

      {/* Off-screen Share Card Render Target */}
      <div className="absolute top-0 left-[-9999px] pointer-events-none">
        <div 
          ref={shareRef}
          className="w-[1080px] h-[1080px] bg-[#070d10] flex flex-col relative overflow-hidden"
          style={{ fontFamily: "Inter, sans-serif" }}
        >
          {/* Background Elements */}
          <div className="absolute inset-0 opacity-20 bg-[linear-gradient(to_right,#1b343d_1px,transparent_1px),linear-gradient(to_bottom,#1b343d_1px,transparent_1px)] bg-[size:64px_64px]" />
          <div className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] rounded-full bg-emerald-900/30 blur-[200px]" />
          
          <div className="p-16 flex justify-between items-center z-10">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-[3px] shadow-2xl flex items-center justify-center">
                <div className="w-full h-full bg-[#070d10] rounded-xl flex items-center justify-center">
                  <Leaf className="w-8 h-8 text-emerald-400" />
                </div>
              </div>
              <span className="text-4xl font-bold text-white tracking-tight">Carbon<span className="text-emerald-400">Ledger</span></span>
            </div>
            <span className="text-2xl text-[#7ea0aa] font-mono uppercase tracking-widest">Verified Score</span>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center z-10 space-y-12">
            <div className="relative">
              <ScoreGauge score={scoreData.score} tier={scoreData.tier} color={scoreData.color} />
            </div>
            
            <div className="text-center space-y-4">
              <h2 className="text-4xl text-white font-medium">
                I'm a <span className="text-emerald-400">{archData.name}</span>
              </h2>
              <p className="text-2xl text-[#7ea0aa]">Building a sustainable future, one action at a time.</p>
            </div>

            <div className="bg-[#0a1418] border border-[#1b343d] rounded-3xl p-8 flex flex-col items-center">
              <span className="text-lg text-[#527079] mb-6 uppercase tracking-widest font-mono">My Trajectory</span>
              <div className="scale-150 transform origin-top">
                <Sparkline data={scoreData.sparkline} color={scoreData.color} />
              </div>
            </div>
          </div>

          <div className="p-16 flex justify-between items-end z-10">
            <div className="space-y-2">
              <p className="text-3xl text-white font-medium">Want to know your score?</p>
              <p className="text-xl text-[#7ea0aa]">Scan to join the movement.</p>
            </div>
            <div className="bg-white p-4 rounded-3xl shadow-2xl">
              <QRCodeSVG value="https://carbonledger.app" size={160} fgColor="#070d10" />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
