import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { motion, AnimatePresence } from "motion/react";
import { Play, MessageSquare, Leaf } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

gsap.registerPlugin(ScrollTrigger);

const FRAME_COUNT = 240;

export default function ScrollSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const { setScreen } = useAppContext();
  const { loginAsDemo } = useAuth();

  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const frameCount = FRAME_COUNT;
    const currentFrame = (index: number) => 
      `/frames/frame_${index.toString().padStart(5, '0')}.jpg`;

    const images: HTMLImageElement[] = [];
    const animationState = {
      frame: 0
    };

    // 1. Preload images into memory while tracking real load progress
    let loadedCount = 0;
    const handleFrameSettled = () => {
      loadedCount += 1;
      setProgress(Math.round((loadedCount / frameCount) * 100));
      if (loadedCount === frameCount) {
        // Small delay so the bar visibly reaches 100% before revealing
        setTimeout(() => setIsReady(true), 250);
      }
    };

    for (let i = 0; i < frameCount; i++) {
      const img = new Image();
      img.onload = handleFrameSettled;
      // Count errored frames too so a single failure never blocks the reveal
      img.onerror = handleFrameSettled;
      img.src = currentFrame(i);
      images.push(img);
    }

    // 2. High-performance canvas drawing (Vanilla JS)
    const render = () => {
      const frameIndex = Math.round(animationState.frame);
      const img = images[frameIndex];
      if (img && img.complete) {
        // Calculate "object-fit: cover" sizing for canvas
        const hRatio = canvas.width / img.width;
        const vRatio = canvas.height / img.height;
        const ratio = Math.max(hRatio, vRatio);
        const centerShift_x = (canvas.width - img.width * ratio) / 2;
        const centerShift_y = (canvas.height - img.height * ratio) / 2;
        
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0, img.width, img.height,
          centerShift_x, centerShift_y, img.width * ratio, img.height * ratio);
      }
    };

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      render();
    };

    // Draw the first frame as soon as it is available (without clobbering the
    // progress counter attached above)
    if (images[0].complete) {
      resizeCanvas();
    } else {
      images[0].addEventListener("load", resizeCanvas);
    }
    window.addEventListener("resize", resizeCanvas);

    // 3. GSAP Context (CRITICAL for React Strict Mode Cleanup)
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "bottom bottom", 
          scrub: 0.5,
          // Removed pin: true because we are using CSS position: sticky
        }
      });

      // Animate the frame property linearly over the full scroll track (duration: 1 = 100% of timeline)
      tl.to(animationState, {
        frame: frameCount - 1,
        ease: "none",
        duration: 1, 
        onUpdate: render
      }, 0);

      // Fade out the hero text during the first 15% of the scroll track
      if (textRef.current) {
        tl.to(textRef.current, {
          opacity: 0,
          y: -100,
          duration: 0.15, 
          ease: "power2.inOut"
        }, 0);
      }
    });

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      ctx.revert(); // Completely cleans up GSAP instances when unmounting
    };
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-[500vh] bg-black">
      {/* Full-screen frame preloader — blacks out everything until every frame is ready */}
      <AnimatePresence>
        {!isReady && (
          <motion.div
            key="frame-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black px-8"
          >
            <div className="flex flex-col items-center gap-8 w-full max-w-md">
              <motion.div
                animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30"
              >
                <Leaf className="w-8 h-8 text-emerald-400" />
              </motion.div>

              <div className="text-center space-y-2">
                <p className="text-emerald-400 font-mono text-sm uppercase tracking-[0.3em]">
                  Initializing Greenie
                </p>
                <p className="text-[#527079] text-xs font-mono">
                  Loading experience &middot; {progress}%
                </p>
              </div>

              {/* Real-time progress bar */}
              <div className="w-full space-y-3">
                <div className="h-2 w-full rounded-full bg-[#0e1a1f] overflow-hidden border border-[#132228]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.6)]"
                    animate={{ width: `${progress}%` }}
                    transition={{ ease: "linear", duration: 0.2 }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[10px] text-[#3f5a62] uppercase tracking-widest">
                  <span>Rendering frames</span>
                  <span>
                    {Math.round((progress / 100) * FRAME_COUNT)}/{FRAME_COUNT}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sticky top-0 w-full h-screen overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
        
        {/* Overlay Typography that fades out on scroll */}
        <div ref={textRef} className="absolute inset-0 flex flex-col items-center justify-center p-4 z-10">
          <div className="max-w-4xl w-full mx-auto text-center space-y-12 relative">
            
            <div className="space-y-6 mt-16">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1b343e]/50 border border-emerald-500/30 text-emerald-400 text-sm font-mono tracking-widest backdrop-blur-sm"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                PHASE 1: LIVE
              </motion.div>

              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-5xl md:text-7xl lg:text-8xl font-display text-white tracking-tight drop-shadow-2xl"
              >
                Balance your <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">
                  carbon budget.
                </span>
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-[#a2bdc4] text-lg md:text-2xl max-w-2xl mx-auto leading-relaxed drop-shadow-lg"
              >
                Treat your emissions like a bank account. Track your daily footprint, earn savings, and reach Net Zero effortlessly.
              </motion.p>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8"
            >
              <button 
                onClick={() => setScreen("onboarding")}
                className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 rounded-full font-medium transition-all transform hover:scale-105 hover:shadow-[0_0_30px_rgba(16,185,129,0.3)] w-full sm:w-auto flex items-center justify-center gap-2 backdrop-blur-md"
              >
                <MessageSquare className="w-5 h-5" />
                Setup Account
              </button>
              
              <button 
                onClick={loginAsDemo}
                className="px-8 py-4 bg-black/40 hover:bg-black/60 text-white rounded-full font-medium transition-all transform hover:scale-105 border border-white/20 w-full sm:w-auto flex items-center justify-center gap-2 group backdrop-blur-md"
              >
                <Play className="w-5 h-5 group-hover:text-emerald-400 transition-colors" />
                Try Demo
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
