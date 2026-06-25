import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Leaf, MessageSquare, Scan, PiggyBank, ArrowRight, Play, Footprints } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

const CommunityTicker = () => {
  const [offset, setOffset] = useState(1452830);
  useEffect(() => {
    const interval = setInterval(() => {
      setOffset(prev => prev + Math.floor(Math.random() * 5) + 1);
    }, 3000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="py-12 text-center border-t border-b border-[#1b343e] bg-emerald-950/20 my-24 shadow-[inset_0_0_50px_rgba(16,185,129,0.05)] w-full max-w-[100vw] relative left-[50%] right-[50%] -ml-[50vw] -mr-[50vw]"
    >
      <div className="max-w-4xl mx-auto px-4">
        <h3 className="text-sm font-mono text-emerald-500 uppercase tracking-widest mb-4 font-bold">Total CO₂ Offset by Community</h3>
        <div className="text-5xl md:text-7xl font-mono text-white tracking-tighter">
          {offset.toLocaleString()} <span className="text-2xl text-emerald-500">kg</span>
        </div>
      </div>
    </motion.div>
  );
};

const ArchetypePreview = () => {
  const previewArchetypes = [
    { name: "Urban Commuter", icon: "🚇", desc: "Master of public transit and low-carbon travel.", color: "from-blue-500/20 to-blue-900/20" },
    { name: "Foodie Footprint", icon: "🥗", desc: "Eating green, one plant-based bite at a time.", color: "from-emerald-500/20 to-emerald-900/20" },
    { name: "Power User", icon: "⚡", desc: "Optimizing the grid at home with smart energy use.", color: "from-yellow-500/20 to-yellow-900/20" },
  ];
  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="py-16 space-y-10"
    >
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-display text-white mb-3">Discover Your Carbon Archetype</h2>
        <p className="text-[#a2bdc4] text-lg">We analyze your lifestyle to assign you 1 of 5 unique archetypes.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {previewArchetypes.map((a, i) => (
          <div key={i} className={`p-8 rounded-3xl bg-gradient-to-br ${a.color} border border-[#1b343e] text-center shadow-lg hover:scale-105 transition-transform duration-300`}>
            <div className="text-5xl mb-4 drop-shadow-md">{a.icon}</div>
            <h4 className="text-xl font-medium text-white mb-2">{a.name}</h4>
            <p className="text-sm text-[#a2bdc4]">{a.desc}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const Testimonials = () => {
  const reviews = [
    { name: "Sarah J.", role: "Balanced Beginner", text: "Treating carbon like a bank account completely changed how I look at my emissions. It's actually fun to 'save' CO2 now!", img: "/portrait_woman_1.png" },
    { name: "David M.", role: "Urban Commuter", text: "Greenie makes logging my trips as easy as texting a friend. The UI is gorgeous and it actually holds me accountable.", img: "/portrait_man_1.png" },
    { name: "Elena R.", role: "Power User", text: "The Savings Bank concept is genius. I finally feel rewarded for using my smart thermostat instead of just seeing a lower bill.", img: "/portrait_woman_2.png" },
  ];
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="py-16 space-y-10"
    >
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-display text-white mb-3">Loved by the Planet</h2>
        <p className="text-[#a2bdc4] text-lg">See what our early adopters are saying.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
        {reviews.map((r, i) => (
          <div key={i} className="p-8 rounded-3xl bg-[#0a1418] border border-[#1b343e] relative shadow-xl">
            <div className="flex gap-1 mb-6 text-emerald-400">★★★★★</div>
            <p className="text-[#c1d6dc] italic text-base leading-relaxed mb-8">"{r.text}"</p>
            <div className="flex items-center gap-4 mt-auto">
              <img src={r.img} alt={r.name} className="w-12 h-12 rounded-full border-2 border-emerald-500/50 object-cover shadow-md" />
              <div>
                <div className="text-white text-sm font-bold">{r.name}</div>
                <div className="text-emerald-500/80 text-xs font-mono uppercase tracking-wider">{r.role}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const HowItWorks = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="py-20 space-y-16"
    >
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-display text-white mb-3">How It Works</h2>
        <p className="text-[#a2bdc4] text-lg">A simple 3-step process to reach Net Zero.</p>
      </div>
      <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative max-w-5xl mx-auto">
        <div className="absolute top-[40%] left-0 w-full h-0.5 bg-gradient-to-r from-emerald-500/10 via-emerald-500/50 to-emerald-500/10 hidden md:block" />
        {[
          { step: "01", title: "Chat to Log", desc: "Text Greenie your daily activities to deduct from your budget." },
          { step: "02", title: "Earn Points", desc: "Get rewarded with bankable CO₂ points for low-carbon choices." },
          { step: "03", title: "Offset Sins", desc: "Spend your points to offset heavy days and keep your account green." },
        ].map((s, i) => (
          <div key={i} className="bg-[#0c181c] border border-[#1b343e] rounded-[2rem] p-8 relative z-10 w-full text-center shadow-xl hover:-translate-y-2 transition-transform duration-300">
            <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 font-mono text-xl font-bold rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]">{s.step}</div>
            <h4 className="text-white text-xl font-medium mb-2">{s.title}</h4>
            <p className="text-[#7ea0aa] text-base leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

const FallingLeaves = () => {
  const leaves = Array.from({ length: 8 });
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden overflow-y-clip">
      {leaves.map((_, i) => (
        <motion.div
          key={i}
          className="absolute -top-10 text-emerald-500/10"
          initial={{ y: -50, x: Math.random() * 1000 - 500, rotate: 0 }}
          animate={{
            y: "110vh",
            x: `calc(${Math.random() * 100 - 50}vw)`,
            rotate: 360,
          }}
          transition={{
            duration: Math.random() * 10 + 10,
            repeat: Infinity,
            delay: Math.random() * 5,
            ease: "linear",
          }}
          style={{ left: `${Math.random() * 100}%` }}
        >
          <Leaf className="w-8 h-8 md:w-12 md:h-12" />
        </motion.div>
      ))}
    </div>
  );
};

const AnimatedFootprints = () => {
  // Left side: top to bottom, curly path
  const leftSteps = [
    { x: 10, y: 0, rotate: 15, delay: 0 },
    { x: -20, y: 50, rotate: -10, delay: 0.6 },
    { x: -5, y: 110, rotate: 20, delay: 1.2 },
    { x: -40, y: 160, rotate: -25, delay: 1.8 },
    { x: -20, y: 220, rotate: 5, delay: 2.4 },
    { x: -60, y: 280, rotate: -15, delay: 3.0 },
    { x: -30, y: 340, rotate: 10, delay: 3.6 },
    { x: -70, y: 400, rotate: -20, delay: 4.2 },
  ];

  // Right side: bottom to top, curly path
  const rightSteps = [
    { x: 0, y: 400, rotate: -10, delay: 0 },
    { x: 30, y: 340, rotate: 20, delay: 0.6 },
    { x: 10, y: 280, rotate: -5, delay: 1.2 },
    { x: 50, y: 220, rotate: 25, delay: 1.8 },
    { x: 20, y: 160, rotate: -15, delay: 2.4 },
    { x: 60, y: 110, rotate: 10, delay: 3.0 },
    { x: 30, y: 50, rotate: -20, delay: 3.6 },
    { x: 70, y: -10, rotate: 15, delay: 4.2 },
  ];

  return (
    <>
      {/* Left Footprints */}
      <div className="absolute left-[5%] top-[10%] opacity-20 pointer-events-none hidden lg:block">
        {leftSteps.map((step, i) => (
          <motion.div
            key={`left-${i}`}
            initial={{ opacity: 0, scale: 0.8, x: step.x, y: step.y, rotate: step.rotate }}
            animate={{ opacity: [0, 0.4, 0] }}
            transition={{
              duration: 2.5,
              delay: step.delay,
              repeat: Infinity,
              repeatDelay: 2,
              ease: "easeInOut"
            }}
            className="absolute"
          >
            <Footprints className="w-10 h-10 text-emerald-500" />
          </motion.div>
        ))}
      </div>

      {/* Right Footprints */}
      <div className="absolute right-[10%] top-[10%] opacity-20 pointer-events-none hidden lg:block">
        {rightSteps.map((step, i) => (
          <motion.div
            key={`right-${i}`}
            initial={{ opacity: 0, scale: 0.8, x: step.x, y: step.y, rotate: step.rotate }}
            animate={{ opacity: [0, 0.4, 0] }}
            transition={{
              duration: 2.5,
              delay: step.delay,
              repeat: Infinity,
              repeatDelay: 2,
              ease: "easeInOut"
            }}
            className="absolute"
          >
            <Footprints className="w-10 h-10 text-teal-500" />
          </motion.div>
        ))}
      </div>
    </>
  );
};

export default function LandingPage() {
  const { setScreen } = useAppContext();
  const { loginAsDemo } = useAuth();

  return (
    <motion.div
      key="landing-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.6 }}
      className="relative min-h-[calc(100vh-140px)] flex flex-col items-center justify-center py-12 px-4"
    >
      <FallingLeaves />
      <AnimatedFootprints />

      <div className="max-w-4xl w-full mx-auto text-center space-y-12 relative z-10">
        
        {/* Hero Avatar */}
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
          className="flex flex-col items-center justify-center gap-4"
        >
          <div className="relative group cursor-pointer">
            <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-xl group-hover:bg-emerald-500/30 transition-all duration-500" />
            <div className="w-24 h-24 rounded-full bg-[#0a1418] border border-emerald-500/30 flex items-center justify-center shadow-2xl relative z-10">
              <Leaf className="w-12 h-12 text-emerald-400 group-hover:scale-110 transition-transform duration-500" />
            </div>
            <motion.div 
              animate={{ y: [0, -5, 0] }} 
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="absolute -right-8 -top-4 bg-emerald-900 border border-emerald-500 text-emerald-100 text-xs px-3 py-1.5 rounded-2xl rounded-bl-none font-medium shadow-lg whitespace-nowrap"
            >
              Hi, I'm Greenie! 👋
            </motion.div>
          </div>
        </motion.div>

        {/* Hero Text */}
        <div className="space-y-6">
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-5xl md:text-7xl font-display font-medium text-white tracking-tight leading-tight"
          >
            Your Carbon Footprint, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
              Run Like a Bank Account.
            </span>
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-lg md:text-xl text-[#a2bdc4] max-w-2xl mx-auto font-medium"
          >
            Track your emissions, stick to a monthly budget, and earn points in your Savings Bank for every green choice you make.
          </motion.p>
        </div>

        {/* CTAs */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
        >
          <button 
            onClick={() => setScreen("auth")}
            className="w-full sm:w-auto bg-white hover:bg-gray-100 text-[#0a1418] font-bold py-4 px-8 rounded-2xl text-base flex items-center justify-center gap-2 transition hover:-translate-y-0.5 shadow-[0_8px_20px_rgba(255,255,255,0.1)]"
          >
            <span>Open Your Account</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          
          <button 
            onClick={() => {
              loginAsDemo();
              setScreen("onboarding");
            }}
            className="w-full sm:w-auto bg-[#122229] hover:bg-[#1b343e] border border-[#2a454f] text-emerald-400 font-bold py-4 px-8 rounded-2xl text-base flex items-center justify-center gap-2 transition hover:-translate-y-0.5 shadow-lg"
          >
            <Play className="w-4 h-4 fill-emerald-400" />
            <span>Try the Demo</span>
          </button>
        </motion.div>

        {/* Features */}
        <motion.div 
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12"
        >
          {[
            {
              icon: <MessageSquare className="w-6 h-6 text-emerald-400" />,
              title: "AI Chat Logging",
              desc: "Just tell Greenie what you did today. No complex forms or calculators required."
            },
            {
              icon: <Scan className="w-6 h-6 text-teal-400" />,
              title: "Receipt Scanner",
              desc: "Snap a picture of your grocery receipt to instantly log the exact emissions."
            },
            {
              icon: <PiggyBank className="w-6 h-6 text-emerald-400" />,
              title: "Savings Bank",
              desc: "Offset your sins. Earn bankable points for good habits and smart choices."
            }
          ].map((feature, idx) => (
            <div key={idx} className="bg-[#0a1418]/50 border border-[#122229] p-6 rounded-3xl text-left hover:bg-[#0a1418] hover:border-[#1b343e] transition-colors">
              <div className="w-12 h-12 bg-[#122229] rounded-2xl flex items-center justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="text-white font-medium text-lg mb-2">{feature.title}</h3>
              <p className="text-[#7ea0aa] text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </motion.div>

        <CommunityTicker />
        <HowItWorks />
        <ArchetypePreview />
        <Testimonials />

      </div>
    </motion.div>
  );
}
