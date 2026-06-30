import { useState, Suspense, lazy } from "react";
const Spline = lazy(() => import('@splinetool/react-spline'));
import { motion, AnimatePresence } from "motion/react";
import { Leaf, LogIn, Mail, Lock, UserPlus, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAppContext } from "../context/AppContext";
import { getCarbonAccount } from "../services/api";

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { signInWithGoogle, loginWithEmail, signupWithEmail } = useAuth();
  const { setScreen, setFootprintAnalysis } = useAppContext();

  const handlePostLogin = async (userRecord: any) => {
    try {
      if (!userRecord?.user?.uid) {
        setScreen("onboarding");
        return;
      }
      const data = await getCarbonAccount(userRecord.user.uid);
      setFootprintAnalysis(data);
      setScreen("dashboard");
    } catch (err) {
      // If the account doesn't exist, they are a new user
      setScreen("onboarding");
    }
  };

  const handleGoogle = async () => {
    try {
      setError("");
      setLoading(true);
      const userRecord = await signInWithGoogle();
      await handlePostLogin(userRecord);
    } catch (err: any) {
      setError(err.message || "Failed to sign in with Google");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }
    try {
      setError("");
      setLoading(true);
      let userRecord;
      if (isLogin) {
        userRecord = await loginWithEmail(email, password);
      } else {
        userRecord = await signupWithEmail(email, password);
      }
      await handlePostLogin(userRecord);
    } catch (err: any) {
      setError(err.message || "Authentication failed");
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-900/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-teal-900/20 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-md w-full space-y-8 relative z-10">
        <div className="flex flex-col items-center">
          <h2 className="text-center text-3xl font-extrabold text-white tracking-tight">
            {isLogin ? "Welcome Back" : "Join CarbonLedger"}
          </h2>
          <p className="mt-2 text-center text-sm text-[#718b93]">
            {isLogin ? "Sign in to access your dashboard" : "Start your green journey today"}
          </p>

          <div className="w-full h-[250px] relative mt-4 mb-[-20px] flex items-center justify-center pointer-events-none">
            <Suspense fallback={
              <div className="absolute inset-0 flex items-center justify-center text-emerald-500/50">
                <div className="w-6 h-6 border-2 border-emerald-500/50 border-t-emerald-400 rounded-full animate-spin"></div>
              </div>
            }>
              <div className="w-full h-full overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-[calc(100%+70px)] flex items-center justify-center">
                  <Spline scene="https://prod.spline.design/6DRRQTXKtht338bI/scene.splinecode" />
                </div>
              </div>
            </Suspense>
          </div>
        </div>

        <div className="bg-[#0a1418]/80 backdrop-blur-xl border border-[#1a2e35] shadow-2xl shadow-emerald-900/5 rounded-3xl p-8">
          {error && (
            <div className="mb-6 bg-red-950/50 border border-red-900/50 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-200">{error}</p>
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#8ab4f8] mb-1.5 ml-1">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-[#4a6b75]" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-11 pr-4 py-3 border border-[#1a2e35] rounded-xl bg-[#0d1c21] text-white placeholder-[#4a6b75] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all sm:text-sm"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-[#8ab4f8] mb-1.5 ml-1">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-[#4a6b75]" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-11 pr-4 py-3 border border-[#1a2e35] rounded-xl bg-[#0d1c21] text-white placeholder-[#4a6b75] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all sm:text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-bold rounded-xl text-[#0a1418] bg-emerald-400 hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(52,211,153,0.3)]"
            >
              <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                {isLogin ? (
                  <LogIn className="h-5 w-5 text-emerald-800 group-hover:text-emerald-900 transition-colors" />
                ) : (
                  <UserPlus className="h-5 w-5 text-emerald-800 group-hover:text-emerald-900 transition-colors" />
                )}
              </span>
              {loading ? "Processing..." : (isLogin ? "Sign In" : "Create Account")}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#1a2e35]" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-[#0a1418] text-[#718b93]">Or continue with</span>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={handleGoogle}
                type="button"
                className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-[#2a454f] rounded-xl shadow-sm bg-[#122229] text-sm font-medium text-white hover:bg-[#1b343e] transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2a454f]"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  <path d="M1 1h22v22H1z" fill="none" />
                </svg>
                Google
              </button>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-[#718b93]">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            {isLogin ? "Sign up now" : "Log in"}
          </button>
        </p>
      </div>
    </motion.div>
  );
}
