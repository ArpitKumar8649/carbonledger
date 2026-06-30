import { AnimatePresence } from "motion/react";
import { AppProvider, useAppContext } from "./context/AppContext";
import { AuthProvider } from "./context/AuthContext";
import Header from "./components/Header";
import OnboardingScreen from "./components/OnboardingScreen";
import RevealScreen from "./components/RevealScreen";
import Dashboard from "./components/Dashboard";
import { ThemeProvider } from "./context/ThemeContext";
import LandingPage from "./components/LandingPage";
import LoadingRevealScreen from "./components/LoadingRevealScreen";
import AuthScreen from "./components/AuthScreen";

function ScreenRouter() {
  const { screen, isRevealing } = useAppContext();

  return (
    <AnimatePresence mode="wait">
      {screen === "landing" && !isRevealing && <LandingPage key="landing" />}
      {screen === "auth" && !isRevealing && <AuthScreen key="auth" />}
      {screen === "onboarding" && !isRevealing && <OnboardingScreen key="onboarding" />}
      {isRevealing && <LoadingRevealScreen key="loading" />}
      {screen === "reveal" && !isRevealing && <RevealScreen key="reveal" />}
      {screen === "dashboard" && <Dashboard key="dashboard" />}
    </AnimatePresence>
  );
}

function Footer() {
  const { screen } = useAppContext();
  if (screen !== "landing") return null;

  return (
    <footer
      id="app_footer"
      className="relative z-10 text-center py-10 border-t border-[#121f24] bg-[#050a0c] text-xs text-[#527079]"
    >
      <div className="flex flex-col items-center gap-2 max-w-sm mx-auto px-4">
        <p className="text-center text-sm text-gray-400">
          © 2026 CarbonLedger. Built for a sustainable future.
        </p>
        <div className="flex gap-4.5 pt-1">
          <a href="#" className="hover:text-emerald-400 transition">
            Security Rules
          </a>
          <span>•</span>
          <a href="#" className="hover:text-emerald-400 transition">
            Privacy Audit
          </a>
        </div>
      </div>
    </footer>
  );
}

function MainContent() {
  const { screen } = useAppContext();
  return (
    <div
      id="carbon_app_root"
      className="min-h-screen bg-[#070d10] text-[#e0e7e9] font-sans antialiased selection:bg-emerald-500 selection:text-[#070d10]"
    >
      {/* Background radial atmosphere */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-30%] left-[-20%] w-[80%] h-[80%] rounded-full bg-emerald-950/20 blur-[130px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] rounded-full bg-teal-950/15 blur-[120px]" />
      </div>

      <Header />

      <main
        id="main_container"
        className={`relative z-10 ${
          screen === "landing" 
            ? "w-full" 
            : "max-w-7xl mx-auto px-4 md:px-6 py-8"
        }`}
      >
        <ScreenRouter />
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppProvider>
          <MainContent />
        </AppProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
