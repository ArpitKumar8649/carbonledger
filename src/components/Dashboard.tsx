import { API_URL } from "../services/api";
import { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Sparkles, Sprout, TrendingDown, Send, Mic, X, Loader2, AlertCircle, Camera, MessageSquare, BarChart3, List, FileText, PiggyBank, LogOut, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import BankersNote, { StatementData } from "./BankersNote";
import { Transaction } from "../types";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { logActivity, scanImageApi, ScanImageResponse, SaveScanResultsResponse } from "../services/api";
import CarbonTwin from "./CarbonTwin";
import BalanceRing from "./BalanceRing";
import CategoryDonut from "./CategoryDonut";
import TransactionEditor from "./TransactionEditor";
import TrendChart from "./TrendChart";
import TransactionLedger from "./TransactionLedger";
import ScanInvoiceModal from "./ScanInvoiceModal";
import ReceiptRewindModal from "./ReceiptRewindModal";
import PastStatements from "./PastStatements";
import SavingsLedgerScreen from "./SavingsLedgerScreen";
import ProfileScreen from "./ProfileScreen";

export default function Dashboard() {
  const {
    transactions,
    setTransactions,
    loggingStreak,
    setLoggingStreak,
    handleReset
  } = useAppContext();
  
  const { uid, logout } = useAuth();

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [isLoggingActivity, setIsLoggingActivity] = useState(false);
  const [dashboardHistory, setDashboardHistory] = useState<
    Array<{ type: "user" | "ai"; text?: string; image?: string; id: string }>
  >([
    {
      id: "initial",
      type: "ai",
      text: "Welcome to your Carbon Dashboard! I'm here to track your daily footprint. Tell me about your day.",
    },
  ]);

  // Mobile Drawer State (Removed in favor of Sidebar Tabs)
  const [activeSidebarTab, setActiveSidebarTab] = useState<"chat" | "trends" | "activities" | "statements" | "bank" | "profile">("chat");

  const [statement, setStatement] = useState<StatementData | null>(null);
  const [isLoadingStatement, setIsLoadingStatement] = useState(false);

  // Filter State
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  // Voice recording state
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Scroll ref
  const scrollRefDesktop = useRef<HTMLDivElement>(null);
  const scrollRefMobile = useRef<HTMLDivElement>(null);
  
  const scrollToBottom = (ref: React.RefObject<HTMLDivElement>) => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom(scrollRefDesktop);
    scrollToBottom(scrollRefMobile);
  }, [dashboardHistory, isLoggingActivity, activeSidebarTab]);

  useEffect(() => {
    const fetchStatement = async () => {
      setIsLoadingStatement(true);
      try {
        const response = await fetch(`${API_URL}/api/getTransactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid })
        });
        if (!response.ok) throw new Error("Failed to fetch statement");
        const data = await response.json();
        setStatement(data);
      } catch (e) {
        console.error("Failed to load statement", e);
      } finally {
        setIsLoadingStatement(false);
      }
    };
    fetchStatement();
  }, [uid]);

  const [editingTransaction, setEditingTransaction] = useState<{
    transIdx: number;
    transaction: Transaction;
  } | null>(null);

  // Smart Scanner State
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanImageResponse | null>(null);
  const [scanThumbnail, setScanThumbnail] = useState<string | null>(null);
  const [saveResults, setSaveResults] = useState<SaveScanResultsResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setIsLoggingActivity(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 800;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;

        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Compress to JPEG with 0.7 quality to guarantee it's small enough for Firestore
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
        setScanThumbnail(compressedBase64);

        const newHistory = [
          ...dashboardHistory,
          { id: crypto.randomUUID(), type: "user" as const, image: compressedBase64 },
        ];
        setDashboardHistory(newHistory);

        try {
          const result = await scanImageApi(uid!, compressedBase64);
          setScanResult(result);
          setDashboardHistory(prev => [
            ...prev,
            { id: crypto.randomUUID(), type: "ai", text: `I found ${result.items.length} items from your scan! Review them to add to your ledger.` }
          ]);
        } catch (err) {
          console.error(err);
          setDashboardHistory(prev => [
            ...prev,
            { id: crypto.randomUUID(), type: "ai", text: "I had trouble scanning that image. Please try again." }
          ]);
        } finally {
          setIsScanning(false);
          setIsLoggingActivity(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleScanSaveComplete = (results: SaveScanResultsResponse) => {
    setScanResult(null);
    setSaveResults(results);
    setDashboardHistory(prev => [
      ...prev,
      { id: crypto.randomUUID(), type: "ai", text: `Awesome! I've added those items to your ledger. You used ${results.total_kg.toFixed(1)} kg CO2.` }
    ]);
    if (results.saved_transactions && results.saved_transactions.length > 0) {
      setTransactions(prev => [...results.saved_transactions, ...prev]);
    }
  };

  // Web Speech API Initialization
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;

        recognitionRef.current.onresult = (event: any) => {
          let finalTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            }
          }
          if (finalTranscript) {
             setChatInput((prev) => (prev ? prev + " " + finalTranscript : finalTranscript));
          }
        };

        recognitionRef.current.onerror = (event: any) => {
          setIsListening(false);
          if (event.error === 'not-allowed') {
            setVoiceError("Microphone access denied.");
          } else {
            setVoiceError(`Audio error: ${event.error}`);
          }
          setTimeout(() => setVoiceError(null), 3000);
        };

        recognitionRef.current.onend = () => setIsListening(false);
      } catch (err) {
        console.error("Speech init error", err);
      }
    }
  }, []);

  const toggleListen = () => {
    if (!recognitionRef.current) {
      setVoiceError("Speech recognition not supported in this browser.");
      setTimeout(() => setVoiceError(null), 3000);
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setVoiceError(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        // Handle cases where it's already started
        setIsListening(false);
      }
    }
  };

  const handleLogActivity = async () => {
    if (!chatInput.trim()) return;
    
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    const userInput = chatInput;
    setChatInput("");
    setIsLoggingActivity(true);

    const newHistory = [
      ...dashboardHistory,
      { id: crypto.randomUUID(), type: "user" as const, text: userInput },
    ];
    setDashboardHistory(newHistory);

    try {
      const data = await logActivity(uid!, newHistory, "text");

      if (data.streak !== undefined) {
        setLoggingStreak(data.streak);
      }

      setDashboardHistory((prev) => [
        ...prev,
        { id: crypto.randomUUID(), type: "ai", text: data.text },
      ]);

      if (data.logged && data.logged.length > 0) {
        setTransactions((prev) => [...data.logged, ...prev]);
      }
    } catch (error) {
      setDashboardHistory((prev) => [
        ...prev,
        { id: crypto.randomUUID(), type: "ai", text: "I'm having trouble connecting to my servers right now. Please try again later." },
      ]);
    } finally {
      setIsLoggingActivity(false);
    }
  };

  const handleSaveTransaction = (updated: { transIdx: number; transaction: Transaction; }) => {
    const updatedT = { ...updated.transaction };
    const oldQty = transactions[updated.transIdx].quantity;
    if (oldQty > 0) {
      updatedT.co2_kg = (updatedT.co2_kg / oldQty) * updatedT.quantity;
    }

    setTransactions((prev) => {
      const newGlobal = [...prev];
      newGlobal[updated.transIdx] = updatedT;
      return newGlobal;
    });

    setEditingTransaction(null);
  };

  const renderChatInterface = (scrollTarget: React.RefObject<HTMLDivElement>) => (
    <>
      <div className="p-6 border-b border-[#122229] flex justify-between items-center bg-[#070d10]/50 backdrop-blur shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xl">🍃</div>
          <div>
            <h2 className="font-display text-xl text-white font-medium leading-none">Greenie</h2>
            <p className="text-[#527079] text-xs mt-1">Your Carbon Banker</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {loggingStreak > 0 && (
            <div className="px-3 py-1.5 bg-[#1a0f0a] border border-[#3e1b0c] text-orange-400 rounded-full flex items-center gap-1.5 text-sm">
              <span>🔥</span>
              <span className="font-bold">{loggingStreak}</span>
            </div>
          )}
        </div>
      </div>

      <div ref={scrollTarget} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 scroll-smooth custom-scrollbar">
        {dashboardHistory.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}
          >
            <div 
              className={`max-w-[90%] sm:max-w-[85%] px-4 sm:px-5 py-3 sm:py-3.5 rounded-2xl text-[14px] sm:text-[15px] leading-relaxed shadow-sm ${
                msg.type === "user" 
                  ? "bg-[#1b343e] text-white rounded-tr-sm" 
                  : "bg-[#0c181c] text-[#e0e7e9] rounded-tl-sm"
              }`}
            >
              {msg.image ? (
                <img src={msg.image} alt="Uploaded" className="max-w-full max-h-48 rounded-xl object-contain" />
              ) : (
                <div className="space-y-2">
                  <ReactMarkdown 
                    components={{
                      strong: ({node, ...props}) => <span className="font-bold text-emerald-400" {...props} />,
                      ul: ({node, ...props}) => <ul className="list-disc ml-4 space-y-1 my-2" {...props} />,
                      p: ({node, ...props}) => <p className="leading-relaxed" {...props} />
                    }}
                  >
                    {msg.text || ""}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </motion.div>
        ))}

        {isLoggingActivity && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="bg-[#0c181c] border border-emerald-500/20 rounded-2xl rounded-tl-sm px-5 py-4 flex items-center gap-2">
              {isScanning ? (
                <>
                  <div className="relative w-8 h-8 rounded bg-[#122229] border border-[#1b343e] overflow-hidden shrink-0">
                    {scanThumbnail && <img src={scanThumbnail} alt="scanning" className="w-full h-full object-cover opacity-50" />}
                    <motion.div 
                      animate={{ top: ["0%", "100%", "0%"] }} 
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute left-0 right-0 h-0.5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                    />
                  </div>
                  <span className="text-emerald-400/80 text-sm font-medium">Let me take a look at this... 🔍</span>
                </>
              ) : (
                <>
                  <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                  <span className="text-emerald-400/80 text-sm font-medium">Greenie is analyzing...</span>
                </>
              )}
            </div>
          </motion.div>
        )}
      </div>

      <div className="p-4 bg-[#0a1418] border-t border-[#122229] shrink-0">
        <AnimatePresence>
          {voiceError && (
             <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-10 left-1/2 -translate-x-1/2 bg-red-500/90 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg backdrop-blur">
               <AlertCircle className="w-3 h-3" /> {voiceError}
             </motion.div>
          )}
        </AnimatePresence>
        <div className={`relative flex items-end gap-2 bg-[#0d1c21] border rounded-2xl p-2 transition ${isListening ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]' : 'border-[#1b343e] focus-within:border-emerald-500/50'}`}>
          <textarea
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={isListening ? "Listening..." : "Log your activities..."}
            disabled={isLoggingActivity}
            className="w-full bg-transparent text-white placeholder-[#527079] focus:outline-none resize-none px-3 py-2 max-h-32 min-h-[44px]"
            rows={Math.min(4, chatInput.split('\n').length || 1)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleLogActivity();
              }
            }}
          />
          
          <div className="flex items-center gap-1.5 pb-1 pr-1 shrink-0">
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoggingActivity}
              className="p-2.5 rounded-full transition-all bg-[#162a32] text-[#7ea0aa] hover:bg-[#1b343e] hover:text-white"
              title="Scan receipt or item"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              onClick={toggleListen}
              disabled={isLoggingActivity}
              className={`p-2.5 rounded-full transition-all ${
                isListening 
                  ? "bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse" 
                  : "bg-[#162a32] text-[#7ea0aa] hover:bg-[#1b343e] hover:text-white"
              }`}
              title="Speak to dictate"
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogActivity}
              disabled={isLoggingActivity || !chatInput.trim()}
              className="bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-400 text-[#070d10] p-2.5 rounded-full transition shadow-lg shadow-emerald-500/20"
            >
              <Send className="w-4 h-4 -ml-0.5 mt-0.5" />
            </button>
          </div>
        </div>
      </div>
      
      <AnimatePresence>
        {scanResult && scanThumbnail && (
          <ScanInvoiceModal
            scanResult={scanResult}
            thumbnailUrl={scanThumbnail}
            onClose={() => setScanResult(null)}
            onSaveComplete={handleScanSaveComplete}
          />
        )}
        {saveResults && (
          <ReceiptRewindModal
            saveResults={saveResults}
            onClose={() => setSaveResults(null)}
          />
        )}
      </AnimatePresence>
    </>
  );

  return (
    <motion.div
      key="dashboard-screen"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="max-w-7xl mx-auto h-[calc(100vh-8rem)] lg:h-[calc(100vh-6rem)] flex flex-col lg:flex-row gap-6 pb-16 lg:pb-8"
    >
      {/* Sidebar (Desktop) */}
      <div className="hidden lg:flex flex-col w-20 shrink-0 gap-4 bg-[#0c181c]/60 backdrop-blur-xl border border-white/10 rounded-[2rem] shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] p-4 items-center">
        <button 
          onClick={() => setActiveSidebarTab("chat")}
          className={`p-3 rounded-xl transition-all ${activeSidebarTab === "chat" ? "bg-emerald-500/20 text-emerald-400" : "text-[#718b93] hover:text-emerald-400 hover:bg-[#122229]"}`}
          title="Chat"
        >
          <MessageSquare className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveSidebarTab("trends")}
          className={`p-3 rounded-xl transition-all ${activeSidebarTab === "trends" ? "bg-emerald-500/20 text-emerald-400" : "text-[#718b93] hover:text-emerald-400 hover:bg-[#122229]"}`}
          title="Balance & Trends"
        >
          <BarChart3 className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveSidebarTab("activities")}
          className={`p-3 rounded-xl transition-all ${activeSidebarTab === "activities" ? "bg-emerald-500/20 text-emerald-400" : "text-[#718b93] hover:text-emerald-400 hover:bg-[#122229]"}`}
          title="Activities"
        >
          <List className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveSidebarTab("statements")}
          className={`p-3 rounded-xl transition-all ${activeSidebarTab === "statements" ? "bg-emerald-500/20 text-emerald-400" : "text-[#718b93] hover:text-emerald-400 hover:bg-[#122229]"}`}
          title="Weekly Statements"
        >
          <FileText className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveSidebarTab("bank")}
          className={`p-3 rounded-xl transition-all ${activeSidebarTab === "bank" ? "bg-emerald-500/20 text-emerald-400" : "text-[#718b93] hover:text-emerald-400 hover:bg-[#122229]"}`}
          title="Savings Bank"
        >
          <PiggyBank className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveSidebarTab("profile")}
          className={`p-3 rounded-xl transition-all ${activeSidebarTab === "profile" ? "bg-emerald-500/20 text-emerald-400" : "text-[#718b93] hover:text-emerald-400 hover:bg-[#122229]"}`}
          title="Profile"
        >
          <User className="w-6 h-6" />
        </button>
        <div className="flex-1" />
        <button 
          onClick={async () => {
            await logout();
            handleReset();
          }}
          className="p-3 rounded-xl text-[#718b93] hover:text-red-400 hover:bg-red-950/30 transition-all mt-auto"
          title="Log Out"
        >
          <LogOut className="w-6 h-6" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 w-full h-full overflow-hidden relative">
        {activeSidebarTab === "chat" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_450px] xl:grid-cols-[1fr_500px] gap-6 h-full">
            {/* Chat Interface (Full height on mobile, left column on desktop) */}
            <div className="flex bg-[#0c181c]/60 backdrop-blur-xl lg:border border-white/10 lg:rounded-[2rem] lg:shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] flex-col h-full overflow-hidden relative rounded-xl">
              {renderChatInterface(scrollRefDesktop)}
            </div>

            {/* Summary Panel (Hidden on mobile in chat tab, displayed on desktop) */}
            <div className="hidden lg:flex flex-col gap-6 overflow-y-auto pr-1 lg:pr-2 custom-scrollbar pb-24 lg:pb-0">
              <CarbonTwin />
              <div className="cursor-pointer transition-transform hover:scale-[1.02]" onClick={() => setActiveSidebarTab("trends")}>
                <BalanceRing />
              </div>
              <div className="cursor-pointer transition-transform hover:scale-[1.02]" onClick={() => setActiveSidebarTab("activities")}>
                <TransactionLedger 
                  transactions={transactions}
                  activeFilter={activeFilter}
                  onFilterChange={setActiveFilter}
                  onEdit={(idx, t) => setEditingTransaction({ transIdx: idx, transaction: t })}
                />
              </div>
            </div>
          </div>
        )}

        {activeSidebarTab === "trends" && (
          <div className="flex flex-col gap-6 overflow-y-auto h-full pr-1 lg:pr-2 custom-scrollbar pb-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <BalanceRing />
              <TrendChart />
            </div>
            <CategoryDonut onFilterByCategory={setActiveFilter} />
          </div>
        )}

        {activeSidebarTab === "activities" && (
          <div className="flex flex-col h-full overflow-hidden pr-1 lg:pr-2">
            <TransactionLedger 
              transactions={transactions}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onEdit={(idx, t) => setEditingTransaction({ transIdx: idx, transaction: t })}
            />
          </div>
        )}

        {activeSidebarTab === "statements" && (
          <div className="flex flex-col gap-6 overflow-y-auto h-full pr-1 lg:pr-2 custom-scrollbar pb-6">
            <div className="w-full max-w-4xl mx-auto">
              <BankersNote statement={statement} isLoading={isLoadingStatement} />
            </div>
            <div className="w-full max-w-4xl mx-auto">
              <PastStatements />
            </div>
          </div>
        )}

        {activeSidebarTab === "bank" && (
          <div className="flex flex-col h-full overflow-hidden pr-1 lg:pr-2">
            <SavingsLedgerScreen />
          </div>
        )}

        {activeSidebarTab === "profile" && (
          <div className="flex flex-col h-full overflow-y-auto pr-1 lg:pr-2 custom-scrollbar pb-6">
            <ProfileScreen onNavigate={(tab) => setActiveSidebarTab(tab as any)} />
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#0c181c]/80 backdrop-blur-xl border-t border-white/10 z-50 flex justify-around items-center p-2 pb-safe shadow-[0_-8px_32px_0_rgba(0,0,0,0.5)]">
        <button 
          onClick={() => setActiveSidebarTab("chat")}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeSidebarTab === "chat" ? "text-emerald-400" : "text-[#718b93]"}`}
        >
          <MessageSquare className="w-5 h-5" />
          <span className="text-[10px] font-medium">Chat</span>
        </button>
        <button 
          onClick={() => setActiveSidebarTab("trends")}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeSidebarTab === "trends" ? "text-emerald-400" : "text-[#718b93]"}`}
        >
          <BarChart3 className="w-5 h-5" />
          <span className="text-[10px] font-medium">Trends</span>
        </button>
        <button 
          onClick={() => setActiveSidebarTab("activities")}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeSidebarTab === "activities" ? "text-emerald-400" : "text-[#718b93]"}`}
        >
          <List className="w-5 h-5" />
          <span className="text-[10px] font-medium">Activity</span>
        </button>
        <button 
          onClick={() => setActiveSidebarTab("statements")}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeSidebarTab === "statements" ? "text-emerald-400" : "text-[#718b93]"}`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-[10px] font-medium">Notes</span>
        </button>
        <button 
          onClick={() => setActiveSidebarTab("bank")}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeSidebarTab === "bank" ? "text-emerald-400" : "text-[#718b93]"}`}
        >
          <PiggyBank className="w-5 h-5" />
          <span className="text-[10px] font-medium">Bank</span>
        </button>
        <button 
          onClick={() => setActiveSidebarTab("profile")}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${activeSidebarTab === "profile" ? "text-emerald-400" : "text-[#718b93]"}`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium">Profile</span>
        </button>
        <button 
          onClick={async () => {
            await logout();
            handleReset();
          }}
          className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all text-[#718b93] hover:text-red-400"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px] font-medium">Out</span>
        </button>
      </div>

      <TransactionEditor
        editingTransaction={editingTransaction}
        onSave={handleSaveTransaction}
        onClose={() => setEditingTransaction(null)}
        onChange={(v) => setEditingTransaction(v as any)}
      />
    </motion.div>
  );
}
