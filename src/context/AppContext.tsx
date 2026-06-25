import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { AccountReveal, Transaction, UserCarbonProfile } from "../types";
import { createCarbonAccount, getCarbonAccount } from "../services/api";
import { useAuth } from "./AuthContext";

export type ScreenType = "landing" | "auth" | "onboarding" | "reveal" | "dashboard";

interface AppContextValue {
  // Navigation
  screen: ScreenType;
  setScreen: (screen: ScreenType) => void;

  // Footprint analysis (set after onboarding, read by reveal + dashboard)
  footprintAnalysis: AccountReveal | null;
  setFootprintAnalysis: React.Dispatch<React.SetStateAction<AccountReveal | null>>;

  // Transactions (written by dashboard, read by dashboard)
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;

  // Streak
  loggingStreak: number;
  setLoggingStreak: (streak: number) => void;

  // Bridge function: called when onboarding completes (from chat or form)
  processOnboardingCompletion: (profile: UserCarbonProfile) => Promise<void>;
  isRevealing: boolean;

  // Reset everything
  handleReset: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used within <AppProvider>");
  }
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<ScreenType>("landing");
  const [footprintAnalysis, setFootprintAnalysis] = useState<AccountReveal | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loggingStreak, setLoggingStreak] = useState(0);
  const [isRevealing, setIsRevealing] = useState(false);
  const { uid, isLoading } = useAuth();

  useEffect(() => {
    async function checkExistingUser() {
      if (uid && (screen === "landing" || screen === "auth")) {
        try {
          const data = await getCarbonAccount(uid);
          setFootprintAnalysis(data);
          setScreen("dashboard");
        } catch (err) {
          // No account found or error, stay on landing/auth or move to onboarding
          if (screen === "auth") setScreen("onboarding");
        }
      }
    }
    if (!isLoading) {
      checkExistingUser();
    }
  }, [uid, isLoading]);

  const processOnboardingCompletion = useCallback(
    async (profile: UserCarbonProfile) => {
      if (!uid) return;
      setIsRevealing(true);
      try {
        const data = await createCarbonAccount(profile, uid);
        setFootprintAnalysis(data);
        setScreen("reveal");
      } catch (err) {
        console.error("Account creation failed:", err);
      } finally {
        setIsRevealing(false);
      }
    },
    [uid]
  );

  const handleReset = useCallback(() => {
    setFootprintAnalysis(null);
    setTransactions([]);
    setLoggingStreak(0);
    setScreen("onboarding");
  }, []);

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        footprintAnalysis,
        setFootprintAnalysis,
        transactions,
        setTransactions,
        loggingStreak,
        setLoggingStreak,
        processOnboardingCompletion,
        isRevealing,
        handleReset,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
