"use client";

import { Mic, Square } from "lucide-react";
import { useRef, useState } from "react";

type VoiceRecorderProps = {
  onTranscript: (transcript: string) => void;
  onError: (message: string) => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognition;

type SpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

export default function VoiceRecorder({ onTranscript, onError }: VoiceRecorderProps) {
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [recording, setRecording] = useState(false);

  function getRecognition() {
    const win = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition;
  }

  function toggleRecording() {
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const SpeechRecognitionApi = getRecognition();
    if (!SpeechRecognitionApi) {
      onError("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript)
        .filter(Boolean)
        .join(" ");
      onTranscript(transcript);
    };
    recognition.onerror = () => {
      setRecording(false);
      onError("Voice input failed. Please try again.");
    };
    recognition.onend = () => setRecording(false);
    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
  }

  return (
    <button
      type="button"
      onClick={toggleRecording}
      aria-label={recording ? "Stop recording" : "Start voice input"}
      title={recording ? "Stop recording" : "Start voice input"}
      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 data-[recording=true]:border-red-300 data-[recording=true]:bg-red-50 data-[recording=true]:text-red-600 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15 dark:data-[recording=true]:bg-red-500/15"
      data-recording={recording}
    >
      {recording ? <Square size={18} /> : <Mic size={19} />}
    </button>
  );
}
