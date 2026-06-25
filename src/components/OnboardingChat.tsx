import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Send, Sparkles, Mic, Leaf } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { ChatMessage, UserCarbonProfile } from "../types";
import { useAppContext } from "../context/AppContext";
import { onboardingChat } from "../services/api";

interface OnboardingChatProps {
  onExtractedStateChange: (state: Record<string, boolean>) => void;
}

export default function OnboardingChat({
  onExtractedStateChange,
}: OnboardingChatProps) {
  const { processOnboardingCompletion } = useAppContext();

  // Chat-specific state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isGreenieTyping, setIsGreenieTyping] = useState(false);
  const [initLoaded, setInitLoaded] = useState(false);
  const [isModelFallback, setIsModelFallback] = useState(false);
  const [extractedState, setExtractedState] = useState<
    Record<string, boolean>
  >({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested quick-answers based on the checklist steps
  const getSuggestedChips = () => {
    const userAnswersCount = chatHistory.filter(
      (m) => m.role === "user"
    ).length;
    switch (userAnswersCount) {
      case 0:
        return ["London, UK", "New York, USA", "Mumbai, India", "Berlin, Germany"];
      case 1:
        return [
          "Just me (1)",
          "Shared house (2)",
          "Family of 3-4",
          "Huge co-living (5+)",
        ];
      case 2:
        return [
          "I drive a gas car",
          "I drive an electric EV",
          "Bikes & walking",
          "Mainly public trains & buses",
        ];
      case 3:
        return [
          "Full solar/renewables",
          "Standard electrical grid",
          "Natural gas heating & stove",
          "Standard utilities + high AC usage",
        ];
      case 4:
        return [
          "Green Veg/Vegan",
          "Vegetarian",
          "Balanced meat & plants",
          "Heavy meat consumer",
        ];
      case 5:
        return [
          "Weekly online deliveries",
          "Monthly packages",
          "Rare shopper (minimum waste)",
          "Major shopping (clothes, electronics)",
        ];
      default:
        return [
          "Skip to calculations",
          "Finished!",
          "Show my Carbon Archetype",
        ];
    }
  };

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isGreenieTyping]);

  // Initial call to server to fetch Greenie's introduction
  useEffect(() => {
    if (!initLoaded) {
      triggerGreenieFirstMessage();
    }
  }, [initLoaded]);

  // Propagate extracted state up to parent
  useEffect(() => {
    onExtractedStateChange(extractedState);
  }, [extractedState, onExtractedStateChange]);

  const triggerGreenieFirstMessage = async () => {
    setIsGreenieTyping(true);
    try {
      const data = await onboardingChat([]);

      if (data.isFallback) {
        setIsModelFallback(true);
      } else {
        setIsModelFallback(false);
      }

      const greeting: ChatMessage = {
        id: crypto.randomUUID(),
        role: "model",
        content: data.text,
        timestamp: new Date(),
      };
      setChatHistory([greeting]);
      setInitLoaded(true);
    } catch (err) {
      console.warn("Soft fallback loaded on greeting:", err);
      setIsModelFallback(true);
      // Hard fallback
      const fallbackGreeting: ChatMessage = {
        id: crypto.randomUUID(),
        role: "model",
        content:
          "Hey there! I'm Greenie, your friendly AI carbon banker. 🍃 Let's open your Green Account with CarbonLedger! Tell me: What city and country do you live in?",
        timestamp: new Date(),
      };
      setChatHistory([fallbackGreeting]);
      setInitLoaded(true);
    } finally {
      setIsGreenieTyping(false);
    }
  };

  // Send message to backend
  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const newUserMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };

    const updatedHistory = [...chatHistory, newUserMsg];
    setChatHistory(updatedHistory);
    setInputValue("");
    setIsGreenieTyping(true);

    try {
      const serverHistory = updatedHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const data = await onboardingChat(serverHistory);

      if (data.isFallback) {
        setIsModelFallback(true);
      } else {
        setIsModelFallback(false);
      }

      if (data.extracted_state) {
        setExtractedState(data.extracted_state);
      }

      const modelText = data.text;

      // Handle the new structure if complete
      if (data.is_complete && data.final_profile) {
        processOnboardingCompletion(
          data.final_profile as UserCarbonProfile
        );
        return;
      }

      // Check if Greenie announces conclusion in fallback mode
      if (modelText.includes("ONBOARDING_COMPLETE:")) {
        const parts = modelText.split("ONBOARDING_COMPLETE:");
        let jsonStr = parts[1].trim();

        // Remove markdown blocks if present
        const jsonMatch = jsonStr.match(
          /```(?:json)?\s*([\s\S]*?)\s*```/i
        );
        if (jsonMatch) {
          jsonStr = jsonMatch[1];
        }

        try {
          let parsedProfile = JSON.parse(jsonStr);

          // Map properties if the model nested them in `user_profile`
          if (parsedProfile.user_profile) {
            const up = parsedProfile.user_profile;
            parsedProfile = {
              city: up.city || up.location || "Unknown",
              householdSize: up.household_size || up.householdSize || 1,
              transport:
                typeof up.transport === "object"
                  ? JSON.stringify(up.transport)
                  : up.transport || "",
              homeEnergy:
                typeof up.home_energy === "object"
                  ? JSON.stringify(up.home_energy)
                  : up.homeEnergy || up.home_energy || "",
              diet: up.diet_pattern || up.diet || "",
              shopping:
                typeof up.shopping_habits === "object"
                  ? JSON.stringify(up.shopping_habits)
                  : up.shopping || up.shopping_habits || "",
            };
          } else {
            parsedProfile = {
              city: String(parsedProfile.city || ""),
              householdSize:
                parsedProfile.householdSize ||
                parsedProfile.household_size ||
                1,
              transport:
                typeof parsedProfile.transport === "object"
                  ? JSON.stringify(parsedProfile.transport)
                  : String(parsedProfile.transport || ""),
              homeEnergy:
                typeof parsedProfile.homeEnergy === "object"
                  ? JSON.stringify(parsedProfile.homeEnergy)
                  : String(
                      parsedProfile.homeEnergy ||
                        parsedProfile.home_energy ||
                        ""
                    ),
              diet: String(
                parsedProfile.diet || parsedProfile.diet_pattern || ""
              ),
              shopping:
                typeof parsedProfile.shopping === "object"
                  ? JSON.stringify(parsedProfile.shopping)
                  : String(
                      parsedProfile.shopping ||
                        parsedProfile.shopping_habits ||
                        ""
                    ),
            };
          }

          processOnboardingCompletion(
            parsedProfile as UserCarbonProfile
          );
          return;
        } catch (jsonErr) {
          console.warn(
            "JSON parsing completed profile failed, fallback parsing:",
            jsonErr
          );
          const fallbackProfile = parseFuzzyProfile(updatedHistory);
          processOnboardingCompletion(fallbackProfile);
          return;
        }
      }

      // Append Greenie's response
      const newGreenieMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "model",
        content: modelText,
        timestamp: new Date(),
      };
      setChatHistory([...updatedHistory, newGreenieMsg]);
    } catch (err) {
      console.warn("Chat message error fallback:", err);
      setIsModelFallback(true);
      simulateFallbackTurn(updatedHistory);
    } finally {
      setIsGreenieTyping(false);
    }
  };

  const simulateFallbackTurn = (currentHistory: ChatMessage[]) => {
    const userMsgs = currentHistory.filter((m) => m.role === "user");
    const repliesCount = userMsgs.length;

    let replyText = "";
    if (repliesCount === 1) {
      replyText =
        "Ah, fantastic! 🌍 Now, how many people live in your household? (Just you, or is it a cozy family hub?)";
    } else if (repliesCount === 2) {
      replyText =
        "Fact: Did you know that larger households share thermal loads, which dramatically lowers the per-person carbon cost of heating? \n\nNext, let's talk transport. 🚗 How do you mostly get around (car, train, bike, bus), and roughly how many km do you travel weekly?";
    } else if (repliesCount === 3) {
      replyText =
        "Got it! ⚡ How is your home energy setup? Do you use gas or electricity for heating/cooking, and how often do you run AC?";
    } else if (repliesCount === 4) {
      replyText =
        "Fact: Switching just one meal a week from beef to lentils can save about 350kg of greenhouse gases a year — equivalent to driving 1,400 km! \n\nDiet time: are you vegan, vegetarian, meat-lover, or a mix?";
    } else if (repliesCount === 5) {
      replyText =
        "Superb. Last question: 🛍️ What are your shopping habits? How often do you buy online or make major purchases (e.g. tech, clothes)?";
    } else {
      // Completed!
      const finalProfile = parseFuzzyProfile(currentHistory);
      processOnboardingCompletion(finalProfile);
      return;
    }

    const newGreenieMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "model",
      content: replyText,
      timestamp: new Date(),
    };
    setChatHistory([...currentHistory, newGreenieMsg]);
  };

  const parseFuzzyProfile = (
    history: ChatMessage[]
  ): UserCarbonProfile => {
    const userMessages = history
      .filter((m) => m.role === "user")
      .map((m) => m.content);
    return {
      city: userMessages[0] || "London, UK",
      householdSize: userMessages[1] || "2",
      transport: userMessages[2] || "Car & Train",
      homeEnergy: userMessages[3] || "Renewable electrical power",
      diet: userMessages[4] || "Flexitarian",
      shopping: userMessages[5] || "Regular packages",
    };
  };

  return (
    <motion.div
      key="chat-mode-form"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex flex-col justify-between"
    >
      {/* Active greenie teller header */}
      <div className="px-6 py-4 border-b border-[#122229] bg-[#0c181c]/70 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
              <Leaf className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0a1418]" />
          </div>
          <div>
            <span className="text-sm font-semibold text-white block">
              Greenie
            </span>
            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
              <span>AI Banker</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="text-[9px] text-[#718b93]">
                -{" "}
                {isModelFallback
                  ? "Local Intellect Mode"
                  : "Gemini 1.5 Flash"}
              </span>
            </span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase font-mono tracking-wider text-[#96aeb5] block">
            Interview Session
          </span>
          <span className="text-xs text-white">
            Active Balance Account
          </span>
        </div>
      </div>

      {/* Chat messages canvas */}
      <div
        id="chat_scrollable_container"
        className="flex-1 overflow-y-auto px-6 py-4 space-y-4 font-sans text-sm scrollbar-thin scrollbar-thumb-emerald-950"
      >
        {chatHistory.map((message) => {
          const isGreenie = message.role === "model";
          const hasFact = message.content.includes("Fact:");
          let mainText = message.content;
          let factText = "";

          if (hasFact) {
            const split = message.content.split("Fact:");
            mainText = split[0].trim();
            factText = "Fact: " + split[1].trim();
          }

          return (
            <div
              key={message.id}
              className={`flex w-full items-start ${
                isGreenie ? "justify-start" : "justify-end"
              }`}
            >
              <div
                className={`flex gap-3 max-w-[85%] ${
                  isGreenie ? "flex-row" : "flex-row-reverse"
                }`}
              >
                {/* Avatar */}
                {isGreenie ? (
                  <div className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 shadow mt-0.5 font-display text-sm">
                    🟢
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#1b343d] flex items-center justify-center text-xs shrink-0 font-medium text-emerald-300">
                    ME
                  </div>
                )}

                {/* Content Bubble */}
                <div className="space-y-1.5">
                  <div
                    className={`px-4 py-3 rounded-2xl border space-y-2 ${
                      isGreenie
                        ? "bg-[#0d1c21]/90 border-[#1a343e] text-slate-200"
                        : "bg-emerald-600 border-emerald-500 text-white"
                    }`}
                  >
                    <ReactMarkdown
                      components={{
                        strong: ({node, ...props}) => <span className="font-bold text-emerald-400" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc ml-4 space-y-1 my-2" {...props} />,
                        p: ({node, ...props}) => <p className="leading-relaxed" {...props} />
                      }}
                    >
                      {mainText}
                    </ReactMarkdown>
                  </div>

                  {/* Sub-Interesting Fact Highlight */}
                  {isGreenie && factText && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-3 bg-gradient-to-r from-teal-950/40 to-[#0e2127]/80 border border-teal-500/20 rounded-xl flex items-start gap-2 max-w-sm"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-[#a2bdc4] leading-relaxed italic">
                        {factText}
                      </p>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Dot indicator when waiting for response */}
        {isGreenieTyping && (
          <div className="flex w-full items-start justify-start">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shadow mt-0.5 text-xs animate-pulse">
                🍃
              </div>
              <div className="px-4 py-3.5 bg-[#0d1c21]/60 border border-[#1a343e] rounded-2xl">
                <span className="flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:300ms]" />
                  </span>
                  <span className="text-xs text-[#a2bdc4] ml-2 italic">Greenie is thinking...</span>
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested dynamic input chips */}
      <div className="px-6 py-2 border-t border-[#122229]/60 flex flex-wrap gap-2 bg-[#080f12]/30 overflow-x-auto select-none max-h-24">
        {getSuggestedChips().map((chip) => (
          <button
            key={chip}
            onClick={() => {
              if (isGreenieTyping) return;
              handleSendMessage(chip);
            }}
            className="px-3 py-1.5 rounded-full text-xs font-medium border border-[#19323c] bg-[#0c1a1f] hover:border-emerald-500/50 hover:bg-[#122830] transition text-[#9dc0cb]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Chat textbox dock */}
      <div className="p-4 bg-[#0a1418] border-t border-[#122229]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputValue);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              isGreenieTyping
                ? "Greenie is speaking..."
                : "Type your answer..."
            }
            disabled={isGreenieTyping}
            className="flex-1 px-4.5 py-3 rounded-xl border border-[#1d333c] bg-[#0d1b20] focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-[#e0e7e9] placeholder-[#516b73] transition text-sm"
          />
          <button
            type="submit"
            disabled={isGreenieTyping || !inputValue.trim()}
            className="bg-emerald-500 text-[#070d10] hover:bg-emerald-400 disabled:bg-[#0f2127] disabled:text-[#38515a] transition px-4 h-11 rounded-xl font-semibold flex items-center justify-center shrink-0 cursor-pointer shadow-lg shadow-emerald-500/10"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </motion.div>
  );
}
