import { API_URL } from "../services/api";
import { useState, useEffect } from "react";
import { PiggyBank, Leaf, CheckCircle2, CircleDashed, ShieldCheck, Target, Loader2, RefreshCw } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import GreenActionLogger from "./GreenActionLogger";
import PlanOffsetForm from "./PlanOffsetForm";

export default function SavingsLedgerScreen() {
  const { uid } = useAuth();
  const [ledger, setLedger] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    if (!uid) return;
    try {
      const res = await fetch(`${API_URL}/api/getSavingsLedger?uid=${uid}`);
      const data = await res.json();
      setLedger(data.ledger || []);
      setPlans(data.plans || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [uid]);

  const availableTotal = ledger.filter(item => item.status === "available").reduce((acc, item) => acc + (item.co2_saved_kg || 0), 0);
  const reservedTotal = ledger.filter(item => item.status === "reserved").reduce((acc, item) => acc + (item.co2_saved_kg || 0), 0);
  const redeemedTotal = ledger.filter(item => item.status === "redeemed").reduce((acc, item) => acc + (item.co2_saved_kg || 0), 0);

  const handleLockIn = async (plan: any) => {
    setRefreshing(true);
    try {
      await fetch(`${API_URL}/api/lockInOffset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, plan_id: plan.id, estimated_kg: plan.estimated_kg })
      });
      fetchData();
    } catch (e) {
      console.error(e);
      setRefreshing(false);
    }
  };

  const handleSettle = async (plan: any, confirmed: boolean) => {
    setRefreshing(true);
    try {
      await fetch(`${API_URL}/api/settleOffset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, plan_id: plan.id, confirmed })
      });
      fetchData();
    } catch (e) {
      console.error(e);
      setRefreshing(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0c181c]/60 backdrop-blur-xl rounded-[2rem] border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] overflow-hidden">
      {/* Header */}
      <div className="px-8 py-6 border-b border-white/10 bg-black/20 flex items-center justify-between shrink-0 rounded-t-[2rem]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
            <PiggyBank className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-serif text-white font-semibold">Carbon Savings Bank</h1>
            <p className="text-sm text-[#718b93]">Bank your green actions to offset future footprint</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      ) : (
        <div className="p-8 overflow-y-auto custom-scrollbar flex-1 flex flex-col lg:flex-row gap-8">
          
          <div className="flex-1 space-y-8">
            {/* Bank Hero */}
            <div className="bg-[#0c181c]/50 backdrop-blur-md rounded-3xl border border-white/10 p-8 text-center relative overflow-hidden group shadow-[0_4px_24px_0_rgba(0,0,0,0.2)]">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-emerald-500/20 transition-all duration-700"></div>
              
              <p className="text-[#a2bdc4] uppercase tracking-wider text-sm font-medium mb-2">Available Balance</p>
              <div className="text-5xl font-serif text-white font-bold mb-4 flex items-center justify-center gap-2">
                {availableTotal.toFixed(1)} <span className="text-2xl text-emerald-400">kg CO₂</span>
              </div>
              
              <div className="flex justify-center gap-6 mt-6">
                <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/10 backdrop-blur-md">
                  <p className="text-xs text-[#718b93] uppercase tracking-wider mb-1">Reserved</p>
                  <p className="text-xl font-medium text-blue-400">{reservedTotal.toFixed(1)} kg</p>
                </div>
                <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/10 backdrop-blur-md">
                  <p className="text-xs text-[#718b93] uppercase tracking-wider mb-1">Redeemed</p>
                  <p className="text-xl font-medium text-emerald-600">{redeemedTotal.toFixed(1)} kg</p>
                </div>
              </div>
            </div>

            {/* Quick Logging & Planning */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <GreenActionLogger onLogged={fetchData} />
              <PlanOffsetForm onPlanned={fetchData} />
            </div>

            {/* Active Planned Offsets */}
            {plans.filter(p => p.status === "planning" || p.status === "reserved").length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-400" />
                  Planned Offsets
                </h3>
                {plans.filter(p => p.status === "planning" || p.status === "reserved").map((plan) => {
                  const isReady = new Date() >= new Date(plan.target_date);
                  const isReserved = plan.status === "reserved";
                  const reservedForThis = ledger.filter(l => l.reserved_for === plan.id).reduce((acc, l) => acc + (l.co2_saved_kg || 0), 0);
                  const coverage = isReserved ? (reservedForThis / plan.estimated_kg) * 100 : (availableTotal / plan.estimated_kg) * 100;
                  const cappedCoverage = Math.min(coverage, 100);

                  return (
                    <div key={plan.id} className="bg-[#0c181c]/50 backdrop-blur-md border border-white/10 rounded-2xl p-5 relative overflow-hidden shadow-[0_4px_16px_0_rgba(0,0,0,0.2)]">
                      <div className="flex justify-between items-start mb-4 relative z-10">
                        <div>
                          <h4 className="text-white font-medium text-lg">{plan.activity_description}</h4>
                          <p className="text-[#718b93] text-sm">Target: {new Date(plan.target_date).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-medium text-rose-400">{plan.estimated_kg} kg</p>
                        </div>
                      </div>

                      <div className="mb-4 h-2 w-full bg-[#0a1418] rounded-full overflow-hidden relative z-10">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${isReserved ? 'bg-blue-500' : 'bg-emerald-500'}`} 
                          style={{ width: `${cappedCoverage}%` }} 
                        />
                      </div>
                      <div className="flex justify-between text-sm mb-4 relative z-10">
                        <span className="text-[#718b93]">
                          {isReserved ? `Locked in: ${reservedForThis.toFixed(1)} kg` : `Available: ${availableTotal.toFixed(1)} kg`}
                        </span>
                        <span className="text-white font-medium">{cappedCoverage.toFixed(0)}% Covered</span>
                      </div>

                      {isReserved ? (
                        <div className="flex gap-2 relative z-10">
                          <button
                            onClick={() => handleSettle(plan, true)}
                            disabled={refreshing}
                            className="flex-1 py-2 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl font-medium transition-colors disabled:opacity-50"
                          >
                            Yes, offset this
                          </button>
                          <button
                            onClick={() => handleSettle(plan, false)}
                            disabled={refreshing}
                            className="flex-1 py-2 bg-[#0a1418] text-[#a2bdc4] hover:text-white border border-[#1b343e] rounded-xl font-medium transition-colors disabled:opacity-50"
                          >
                            Didn't happen
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleLockIn(plan)}
                          disabled={refreshing || availableTotal <= 0}
                          className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2 relative z-10"
                        >
                          {refreshing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Lock In Offset"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sidebar: Ledger History */}
          <div className="w-full lg:w-96 flex flex-col h-full bg-[#0c181c]/40 backdrop-blur-md border border-white/10 shadow-[0_4px_24px_0_rgba(0,0,0,0.3)] rounded-3xl p-6">
            <h3 className="text-lg font-medium text-white mb-6 flex items-center justify-between">
              Ledger History
              <button onClick={fetchData} className="p-1 hover:bg-[#122229] rounded text-[#718b93] hover:text-white transition-colors">
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </h3>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
              {ledger.length === 0 ? (
                <div className="text-center py-10 text-[#718b93]">
                  No savings logged yet.
                </div>
              ) : (
                ledger.map((entry) => {
                  let Icon = CircleDashed;
                  let colorClass = "text-[#a2bdc4]";
                  
                  if (entry.status === "available") {
                    Icon = Leaf;
                    colorClass = "text-emerald-400";
                  } else if (entry.status === "reserved") {
                    Icon = ShieldCheck;
                    colorClass = "text-blue-400";
                  } else if (entry.status === "redeemed") {
                    Icon = CheckCircle2;
                    colorClass = "text-emerald-600";
                  }

                  return (
                    <div key={entry.id} className="flex gap-4 items-start pb-4 border-b border-[#1b343e] last:border-0 last:pb-0">
                      <div className={`mt-1 ${colorClass}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-white text-sm font-medium">{entry.action_description}</p>
                        <p className="text-xs text-[#718b93] mt-1 capitalize">{entry.status}</p>
                      </div>
                      <div className={`text-sm font-medium ${colorClass}`}>
                        +{Number(entry.co2_saved_kg).toFixed(1)} kg
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
