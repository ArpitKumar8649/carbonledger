import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Archive, Calendar, Loader2, X } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import BankersNote, { StatementData } from "./BankersNote";

export default function PastStatements() {
  const [statements, setStatements] = useState<StatementData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedStatement, setSelectedStatement] = useState<StatementData | null>(null);

  const fetchStatements = async (lastDocId?: string) => {
    try {
      const url = new URL("/api/getPastStatements", window.location.origin);
      if (lastDocId) {
        url.searchParams.append("lastDocId", lastDocId);
      }
      const res = await fetch(url.toString());
      const data = await res.json();
      
      if (data.length < 10) {
        setHasMore(false);
      }

      if (lastDocId) {
        setStatements(prev => [...prev, ...data]);
      } else {
        setStatements(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchStatements();
  }, []);

  const loadMore = () => {
    if (statements.length > 0) {
      setIsLoadingMore(true);
      const lastDocId = statements[statements.length - 1].week_start_date;
      fetchStatements(lastDocId);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0a1418] rounded-[2rem] border border-[#1b343e] overflow-hidden">
      {/* Header */}
      <div className="px-8 py-6 border-b border-[#1b343e] bg-[#0c181c] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
            <Archive className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-serif text-white font-semibold">Statement Archive</h1>
            <p className="text-sm text-[#718b93]">Past weekly banker's notes</p>
          </div>
        </div>
      </div>
      
      <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
          </div>
        ) : statements.length === 0 ? (
          <div className="text-center py-12 bg-[#0c181c] rounded-2xl border border-[#1b343e]">
            <p className="text-[#a2bdc4]">No past statements found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {statements.map((stmt, idx) => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                key={stmt.week_start_date}
                onClick={() => setSelectedStatement(stmt)}
                className="bg-[#0c181c] border border-[#1b343e] rounded-xl p-5 flex items-center justify-between cursor-pointer hover:border-emerald-500/50 hover:bg-[#0f1d23] transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#122229] flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium">{stmt.date_range}</h3>
                    <p className="text-[#a2bdc4] text-sm mt-1 max-w-lg truncate">
                      {stmt.narrative}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 hidden sm:block">
                  <p className="text-sm font-medium text-white capitalize">
                    Biggest Mover: {stmt.biggest_mover.category}
                  </p>
                  <p className={`text-xs ${stmt.biggest_mover.delta_kg > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {stmt.biggest_mover.delta_kg > 0 ? '+' : ''}{stmt.biggest_mover.delta_pct}%
                  </p>
                </div>
              </motion.div>
            ))}
            
            {hasMore && (
              <div className="flex justify-center pt-6">
                <button
                  onClick={loadMore}
                  disabled={isLoadingMore}
                  className="px-6 py-2.5 rounded-full bg-[#1b343e] text-white hover:bg-[#2a454f] transition-colors disabled:opacity-50"
                >
                  {isLoadingMore ? "Loading..." : "Load More"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedStatement && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar bg-[#fdfbf7] rounded-3xl"
            >
              <button
                onClick={() => setSelectedStatement(null)}
                className="absolute top-4 right-4 p-2 bg-[#e6e2d6] rounded-full hover:bg-[#d8d3c5] transition-colors z-10"
              >
                <X className="w-5 h-5 text-[#8b867c]" />
              </button>
              <div className="p-6 pt-12">
                <BankersNote statement={selectedStatement} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
