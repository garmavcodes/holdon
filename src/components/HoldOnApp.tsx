"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ActionScreen,
  VERIFIED_MESSAGE,
} from "@/components/ActionScreen";
import {
  CHECK_INTRO_TEXT,
  CHECK_QUESTIONS,
  CheckScreen,
} from "@/components/CheckScreen";
import { SetupModal } from "@/components/SetupModal";
import { getFallbackGuide } from "@/lib/fallback";
import {
  clearSetup,
  getServerSetupSnapshot,
  loadSetup,
  saveSetup,
  subscribeSetup,
} from "@/lib/storage";
import { isSpeechSupported, speakText, stopSpeech } from "@/lib/speech";
import type {
  Answers,
  GuideResponse,
  SavedSetup,
  Screen,
} from "@/lib/types";

const INITIAL_ANSWERS: Answers = { q1: false, q2: false, q3: false };
const noopSubscribe = () => () => {};

function isValidGuideResponse(data: unknown): data is GuideResponse {
  if (!data || typeof data !== "object") return false;
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.spoken_message === "string" &&
    candidate.spoken_message.trim().length > 0 &&
    Array.isArray(candidate.reasons) &&
    candidate.reasons.every((r) => typeof r === "string") &&
    (candidate.risk === "high" || candidate.risk === "medium")
  );
}

export function HoldOnApp() {
  const [screen, setScreen] = useState<Screen>("home");
  const [showSetup, setShowSetup] = useState(false);
  const [setupNotice, setSetupNotice] = useState<string | null>(null);

  const setup = useSyncExternalStore(
    subscribeSetup,
    loadSetup,
    getServerSetupSnapshot
  );
  const speechSupported = useSyncExternalStore(
    noopSubscribe,
    isSpeechSupported,
    () => false
  );

  const [step, setStep] = useState<number>(0);
  const [answers, setAnswers] = useState<Answers>(INITIAL_ANSWERS);
  const [isChecking, setIsChecking] = useState(false);

  const [guide, setGuide] = useState<GuideResponse>(() =>
    getFallbackGuide(INITIAL_ANSWERS)
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [verified, setVerified] = useState(false);
  const [muted, setMuted] = useState(false);

  // Incremented on "Start over" so in-flight requests cannot overwrite reset state
  const sessionRef = useRef(0);

  // Ensure speech stops cleanly if the component unmounts
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  // 60-second Quick verify countdown on the Action screen
  useEffect(() => {
    if (screen !== "action" || verified || secondsLeft <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [screen, verified, secondsLeft]);

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) {
      stopSpeech();
    }
  };

  const handleStartCheck = () => {
    sessionRef.current += 1;
    setSetupNotice(null);
    setAnswers(INITIAL_ANSWERS);
    setStep(0);
    setIsChecking(false);
    setVerified(false);
    setSecondsLeft(60);
    setScreen("check");

    speakText(`${CHECK_INTRO_TEXT} Question 1: ${CHECK_QUESTIONS[0]}`, {
      muted,
    });
  };

  const handleTryDemo = () => {
    sessionRef.current += 1;
    const demoAnswers: Answers = { q1: true, q2: true, q3: true };
    const demoGuide = getFallbackGuide(demoAnswers);

    setSetupNotice(null);
    setAnswers(demoAnswers);
    setGuide(demoGuide);
    setIsChecking(false);
    setVerified(false);
    setSecondsLeft(60);
    setScreen("action");

    speakText(demoGuide.spoken_message, { muted });
  };

  const fetchGuideWithFallback = async (
    nextAnswers: Answers,
    activeSession: number
  ) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    let resolvedGuide = getFallbackGuide(nextAnswers);

    try {
      const response = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextAnswers),
        signal: controller.signal,
      });

      if (response.ok) {
        const data: unknown = await response.json();
        if (isValidGuideResponse(data)) {
          resolvedGuide = data;
        }
      }
    } catch {
      // Fall back silently to deterministic local guidance
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (sessionRef.current !== activeSession) {
      return;
    }

    setGuide(resolvedGuide);
    setIsChecking(false);
    setVerified(false);
    setSecondsLeft(60);
    setScreen("action");

    speakText(resolvedGuide.spoken_message, { muted });
  };

  const handleAnswer = (answer: boolean) => {
    const updatedAnswers: Answers = {
      ...answers,
      ...(step === 0 ? { q1: answer } : {}),
      ...(step === 1 ? { q2: answer } : {}),
      ...(step === 2 ? { q3: answer } : {}),
    };
    setAnswers(updatedAnswers);

    if (step < 2) {
      const nextStep = step + 1;
      setStep(nextStep);
      speakText(`Question ${nextStep + 1}: ${CHECK_QUESTIONS[nextStep]}`, {
        muted,
      });
      return;
    }

    setIsChecking(true);
    speakText("Checking calmly. Do not send money yet.", { muted });
    void fetchGuideWithFallback(updatedAnswers, sessionRef.current);
  };

  const handleReplayCheck = () => {
    if (isChecking) {
      speakText("Checking calmly. Do not send money yet.", { muted: false });
      return;
    }
    const q = CHECK_QUESTIONS[step] ?? CHECK_QUESTIONS[0];
    speakText(`${CHECK_INTRO_TEXT} Question ${step + 1}: ${q}`, {
      muted: false,
    });
  };

  const handleReplayActionMessage = (text: string) => {
    if (muted) {
      setMuted(false);
    }
    speakText(text, { muted: false });
  };

  const handleSpeakActionNote = (text: string) => {
    speakText(text, { muted });
  };

  const handleVerify = () => {
    setVerified(true);
    stopSpeech();
    speakText(VERIFIED_MESSAGE, { muted });
  };

  const handleStartOver = () => {
    sessionRef.current += 1;
    stopSpeech();
    setShowSetup(false);
    setStep(0);
    setAnswers(INITIAL_ANSWERS);
    setIsChecking(false);
    setVerified(false);
    setSecondsLeft(60);
    setScreen("home");
  };

  const handleSaveSetup = (nextSetup: SavedSetup) => {
    const ok = saveSetup(nextSetup);
    setShowSetup(false);
    setSetupNotice(
      ok
        ? "Saved on this phone."
        : "Browser storage is blocked. The app still works without setup."
    );
  };

  const handleClearSetup = () => {
    clearSetup();
    setShowSetup(false);
    setSetupNotice("Saved info cleared.");
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6 sm:px-6 sm:py-8">
      {screen === "home" ? (
        <section
          aria-label="Hold On home"
          className="flex flex-1 flex-col justify-between gap-6"
        >
          {/* App Title Header */}
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="text-3xl">
                  🛡️
                </span>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Hold On
                </h1>
              </div>
              <p className="mt-1 text-[22px] font-semibold text-amber-300">
                Hold on. Verify. Then act.
              </p>
            </div>

            {speechSupported ? (
              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={muted}
                aria-label={
                  muted ? "Unmute voice guidance" : "Mute voice guidance"
                }
                className="min-h-16 rounded-2xl border border-slate-600 bg-[#13203b] px-4 text-[20px] font-semibold text-slate-100 hover:bg-slate-800"
              >
                {muted ? "🔇 Muted" : "🔈 Voice"}
              </button>
            ) : null}
          </header>

          {/* Main Emergency Button */}
          <div className="flex flex-col items-center gap-6">
            <button
              type="button"
              onClick={handleStartCheck}
              className="flex min-h-[172px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-red-300/70 bg-red-600 px-6 py-8 text-center text-white shadow-2xl shadow-red-950/60 transition hover:bg-red-500 active:scale-[0.99] active:bg-red-700"
            >
              <span aria-hidden="true" className="text-4xl">
                ✋
              </span>
              <span className="text-2xl font-extrabold leading-snug sm:text-3xl">
                Someone who sounds like my family is asking for money
              </span>
            </button>

            {setupNotice ? (
              <p
                role="status"
                className="rounded-2xl border border-amber-400/50 bg-[#13203b] px-4 py-2 text-center text-[20px] font-medium text-amber-200"
              >
                {setupNotice}
              </p>
            ) : null}

            {/* Two small links below */}
            <div className="flex w-full flex-col items-center gap-2 sm:flex-row sm:justify-center sm:gap-6">
              <button
                type="button"
                onClick={() => {
                  setSetupNotice(null);
                  setShowSetup(true);
                }}
                className="min-h-16 rounded-2xl px-4 py-2 text-[20px] font-semibold text-amber-200 underline decoration-amber-400/70 underline-offset-4 hover:text-amber-100"
              >
                Set up family safe word (1 min)
              </button>

              <button
                type="button"
                onClick={handleTryDemo}
                className="min-h-16 rounded-2xl px-4 py-2 text-[20px] font-semibold text-slate-200 underline decoration-slate-400/70 underline-offset-4 hover:text-white"
              >
                Try a demo
              </button>
            </div>

            {setup.safeWord || setup.contactName ? (
              <p className="text-center text-[20px] text-slate-300">
                Safe word ready
                {setup.contactName ? ` • Contact: ${setup.contactName}` : ""}
              </p>
            ) : null}
          </div>

          {/* Footer Disclaimer */}
          <footer className="border-t border-slate-800 pt-4 text-center text-[20px] leading-snug text-slate-300">
            Guidance, not a guarantee. When in doubt, call 1930. Nothing is
            stored on any server.
          </footer>
        </section>
      ) : null}

      {screen === "check" ? (
        <CheckScreen
          step={step}
          isChecking={isChecking}
          muted={muted}
          speechSupported={speechSupported}
          onToggleMute={handleToggleMute}
          onReplayPrompt={handleReplayCheck}
          onAnswer={handleAnswer}
          onStartOver={handleStartOver}
        />
      ) : null}

      {screen === "action" ? (
        <ActionScreen
          guide={guide}
          setup={setup}
          secondsLeft={secondsLeft}
          verified={verified}
          muted={muted}
          speechSupported={speechSupported}
          onToggleMute={handleToggleMute}
          onReplayMessage={handleReplayActionMessage}
          onSpeakText={handleSpeakActionNote}
          onVerify={handleVerify}
          onStartOver={handleStartOver}
        />
      ) : null}

      {showSetup ? (
        <SetupModal
          initialSetup={setup}
          onSave={handleSaveSetup}
          onClear={handleClearSetup}
          onClose={() => setShowSetup(false)}
        />
      ) : null}
    </main>
  );
}
