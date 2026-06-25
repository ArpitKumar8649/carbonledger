import { useRef, useState } from "react";
import { Mic } from "lucide-react";

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
  isProcessing: boolean;
}

export default function VoiceRecorder({
  onTranscript,
  isProcessing,
}: VoiceRecorderProps) {
  const [voiceRecording, setVoiceRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const voiceTranscriptRef = useRef<string>("");

  const startVoiceRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition is not supported in this browser.");
      return;
    }
    voiceTranscriptRef.current = "";
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let finalStr = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalStr += event.results[i][0].transcript;
        }
      }
      if (finalStr.trim()) {
        voiceTranscriptRef.current += " " + finalStr.trim();
      }
    };

    recognition.onend = () => {
      setVoiceRecording(false);
      const transcript = voiceTranscriptRef.current.trim();
      if (transcript) {
        onTranscript(transcript);
      }
    };

    recognition.start();
    recognitionRef.current = recognition;
    setVoiceRecording(true);
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  return (
    <div className="bg-[#0c181c] rounded-[2rem] border border-[#1b343e] p-8 shadow-2xl relative overflow-hidden flex flex-col items-center text-center">
      <div className="mb-4">
        <h3 className="text-white font-display text-xl font-medium">
          Evening Check-in
        </h3>
        <p className="text-[#7ea0aa] text-sm mt-1">
          Press and hold to narrate your entire day.
        </p>
      </div>

      <button
        onMouseDown={startVoiceRecording}
        onMouseUp={stopVoiceRecording}
        onMouseLeave={stopVoiceRecording}
        onTouchStart={startVoiceRecording}
        onTouchEnd={stopVoiceRecording}
        disabled={isProcessing}
        className={`w-28 h-28 rounded-full flex items-center justify-center transition-all ${
          voiceRecording
            ? "bg-emerald-500 scale-110 shadow-[0_0_30px_rgba(16,185,129,0.5)]"
            : "bg-[#122b27] hover:bg-[#163630] border border-emerald-500/30"
        }`}
      >
        {isProcessing ? (
          <svg
            className="w-10 h-10 text-white animate-spin"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        ) : (
          <Mic
            className={`w-10 h-10 ${
              voiceRecording ? "text-white" : "text-emerald-400"
            }`}
          />
        )}
      </button>
      <p className="text-emerald-500/60 text-xs font-mono uppercase mt-6 tracking-wider">
        {voiceRecording
          ? "Recording... Release to stop"
          : "Tell Greenie about your day"}
      </p>
      {isProcessing && !voiceRecording && (
        <p className="text-emerald-400 text-sm mt-4 animate-pulse">
          Greenie is thinking...
        </p>
      )}
    </div>
  );
}
