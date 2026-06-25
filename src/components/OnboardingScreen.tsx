import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import ProgressSidebar from "./ProgressSidebar";
import OnboardingChat from "./OnboardingChat";
import TraditionalForm from "./TraditionalForm";

export default function OnboardingScreen() {
  const [isTraditionalForm, setIsTraditionalForm] = useState(false);
  const [extractedState, setExtractedState] = useState<
    Record<string, boolean>
  >({});

  const handleExtractedStateChange = useCallback(
    (state: Record<string, boolean>) => {
      setExtractedState(state);
    },
    []
  );

  return (
    <motion.div
      key="onboarding-screen"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.4 }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-h-[calc(100vh-140px)]"
    >
      {/* Left Column: Progress status indicator */}
      <ProgressSidebar
        extractedState={extractedState}
        isTraditionalForm={isTraditionalForm}
        onToggleMode={() => setIsTraditionalForm(!isTraditionalForm)}
      />

      {/* Right Column: Chat Box or Form Builder */}
      <div className="lg:col-span-8 flex flex-col justify-between h-[660px] bg-[#0a1418] border border-[#122229] rounded-2xl shadow-xl overflow-hidden relative">
        <AnimatePresence mode="wait">
          {!isTraditionalForm ? (
            <OnboardingChat
              onExtractedStateChange={handleExtractedStateChange}
            />
          ) : (
            <TraditionalForm />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
