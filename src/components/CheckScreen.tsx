"use client";

export const CHECK_INTRO_TEXT =
  "Stop. Do not send money yet. AI can copy anyone's voice. If it is really them, checking takes under a minute.";

export const CHECK_QUESTIONS = [
  "Are they asking for money urgently?",
  "Did they say not to tell anyone?",
  "Is it an unknown number, or do they say their phone is lost or broken?",
] as const;

interface CheckScreenProps {
  step: number;
  isChecking: boolean;
  muted: boolean;
  speechSupported: boolean;
  onToggleMute: () => void;
  onReplayPrompt: () => void;
  onAnswer: (answer: boolean) => void;
  onStartOver: () => void;
}

export function CheckScreen({
  step,
  isChecking,
  muted,
  speechSupported,
  onToggleMute,
  onReplayPrompt,
  onAnswer,
  onStartOver,
}: CheckScreenProps) {
  const currentQuestion = CHECK_QUESTIONS[step] ?? CHECK_QUESTIONS[0];

  return (
    <section
      aria-label="Quick safety check"
      className="flex flex-1 flex-col justify-between gap-6"
    >
      {/* Top navigation & voice controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onStartOver}
          className="min-h-16 rounded-2xl border border-slate-700 bg-[#13203b] px-5 text-[20px] font-semibold text-slate-200 hover:bg-slate-800"
        >
          ← Start over
        </button>

        {speechSupported ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReplayPrompt}
              aria-label="Speak this screen aloud"
              className="min-h-16 rounded-2xl border border-amber-400/50 bg-[#13203b] px-4 text-[20px] font-semibold text-amber-200 hover:bg-slate-800"
            >
              🔊 Hear
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={muted ? "Unmute voice guidance" : "Mute voice guidance"}
              className="min-h-16 rounded-2xl border border-slate-600 bg-[#13203b] px-4 text-[20px] font-semibold text-slate-100 hover:bg-slate-800"
            >
              {muted ? "🔇 Muted" : "🔈 Sound on"}
            </button>
          </div>
        ) : null}
      </div>

      {/* Calm stop banner */}
      <div className="rounded-3xl border-2 border-amber-400/70 bg-[#13203b] p-5 shadow-lg">
        <p className="text-[22px] font-bold leading-snug text-amber-200">
          {CHECK_INTRO_TEXT}
        </p>
      </div>

      {isChecking ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-slate-700 bg-[#13203b] p-8 text-center"
        >
          <div
            aria-hidden="true"
            className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-amber-400 border-t-transparent"
          />
          <p className="text-2xl font-bold text-white">Checking calmly...</p>
          <p className="mt-2 text-[20px] text-slate-300">
            Do not send money yet.
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-6">
          {/* Progress dots */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="flex items-center gap-3"
              aria-label={`Question ${step + 1} of ${CHECK_QUESTIONS.length}`}
            >
              {CHECK_QUESTIONS.map((_, index) => {
                const isActive = index === step;
                const isDone = index < step;
                return (
                  <span
                    key={index}
                    className={`h-4 rounded-full transition-all ${
                      isActive
                        ? "w-10 bg-amber-400"
                        : isDone
                          ? "w-4 bg-amber-200"
                          : "w-4 bg-slate-600"
                    }`}
                  />
                );
              })}
            </div>
            <p className="text-[20px] font-medium text-slate-300">
              Question {step + 1} of {CHECK_QUESTIONS.length}
            </p>
          </div>

          {/* Current question */}
          <div className="rounded-3xl border border-slate-700 bg-[#13203b] p-6 text-center shadow-lg">
            <h2 className="text-2xl font-bold leading-snug text-white sm:text-3xl">
              {currentQuestion}
            </h2>
          </div>

          {/* Giant Yes / No buttons */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onAnswer(true)}
              className="min-h-24 w-full rounded-3xl bg-amber-400 px-6 py-5 text-3xl font-extrabold text-slate-950 shadow-lg hover:bg-amber-300 active:bg-amber-500"
            >
              YES
            </button>
            <button
              type="button"
              onClick={() => onAnswer(false)}
              className="min-h-24 w-full rounded-3xl border-2 border-slate-400 bg-[#18294b] px-6 py-5 text-3xl font-extrabold text-white shadow-lg hover:bg-slate-700 active:bg-slate-800"
            >
              NO
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
