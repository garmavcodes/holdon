"use client";

import { useState } from "react";
import type { GuideResponse, SavedSetup } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const VERIFIED_MESSAGE =
  "Good. Before sending, confirm the payment details with them on their saved number. Never pay to a new account or number given during the call.";

const CALLBACK_INSTRUCTIONS =
  "1. Hang up this call right now. 2. Open your phone Contacts. 3. Call their saved number yourself.";

interface ActionScreenProps {
  guide: GuideResponse;
  setup: SavedSetup;
  secondsLeft: number;
  verified: boolean;
  muted: boolean;
  speechSupported: boolean;
  onToggleMute: () => void;
  onReplayMessage: (text: string) => void;
  onSpeakText: (text: string) => void;
  onVerify: () => void;
  onStartOver: () => void;
}

type ExpandedCard = "safeword" | "callback" | null;

export function ActionScreen({
  guide,
  setup,
  secondsLeft,
  verified,
  muted,
  speechSupported,
  onToggleMute,
  onReplayMessage,
  onSpeakText,
  onVerify,
  onStartOver,
}: ActionScreenProps) {
  const [expanded, setExpanded] = useState<ExpandedCard>(null);

  const safeWordInstruction = setup.safeWord
    ? `Ask them: What is our family safe word? Your saved safe word is ${setup.safeWord}.`
    : "Ask a private question only the real person would know.";

  const whatsappUrl = buildWhatsAppUrl(setup.whatsappNumber);
  const timerDone = secondsLeft <= 0;

  const handleToggleSafeWord = () => {
    const next = expanded === "safeword" ? null : "safeword";
    setExpanded(next);
    if (next === "safeword") {
      onSpeakText(safeWordInstruction);
    }
  };

  const handleToggleCallback = () => {
    const next = expanded === "callback" ? null : "callback";
    setExpanded(next);
    if (next === "callback") {
      onSpeakText(CALLBACK_INSTRUCTIONS);
    }
  };

  if (verified) {
    return (
      <section
        aria-label="Verified family member guidance"
        className="flex flex-1 flex-col justify-between gap-6"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full border border-emerald-400/60 bg-emerald-950/60 px-4 py-1.5 text-[20px] font-semibold text-emerald-200">
            Hold On — Verified
          </span>
          {speechSupported ? (
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={
                muted ? "Unmute voice guidance" : "Mute voice guidance"
              }
              className="min-h-16 rounded-2xl border border-slate-600 bg-[#13203b] px-4 text-[20px] font-semibold text-slate-100 hover:bg-slate-800"
            >
              {muted ? "🔇 Muted" : "🔈 Sound on"}
            </button>
          ) : null}
        </div>

        <div className="rounded-3xl border-2 border-emerald-400/70 bg-[#13203b] p-6 shadow-xl">
          <h2 className="text-2xl font-bold text-emerald-200 sm:text-3xl">
            Verified
          </h2>
          <p className="mt-4 text-2xl font-medium leading-relaxed text-white">
            {VERIFIED_MESSAGE}
          </p>

          {speechSupported ? (
            <button
              type="button"
              onClick={() => onReplayMessage(VERIFIED_MESSAGE)}
              className="mt-6 min-h-16 w-full rounded-2xl border border-emerald-400/50 bg-[#0b1426] px-5 py-3 text-[20px] font-bold text-emerald-200 hover:bg-slate-900"
            >
              🔊 Replay guidance
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onStartOver}
          className="min-h-16 w-full rounded-3xl border border-slate-500 bg-[#18294b] px-6 py-4 text-2xl font-bold text-white hover:bg-slate-700"
        >
          Start over
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Action guidance"
      className="flex flex-1 flex-col gap-5 pb-4"
    >
      {/* Top status & sound controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full border border-amber-400/60 bg-amber-950/50 px-4 py-1.5 text-[20px] font-bold text-amber-200">
          {guide.risk === "high"
            ? "High caution — Verify first"
            : "Verify before paying"}
        </span>

        {speechSupported ? (
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={muted}
            aria-label={muted ? "Unmute voice guidance" : "Mute voice guidance"}
            className="min-h-16 rounded-2xl border border-slate-600 bg-[#13203b] px-4 text-[20px] font-semibold text-slate-100 hover:bg-slate-800"
          >
            {muted ? "🔇 Muted" : "🔈 Sound on"}
          </button>
        ) : null}
      </div>

      {/* Spoken message card */}
      <div className="rounded-3xl border-2 border-amber-400/80 bg-[#13203b] p-5 shadow-lg">
        <p className="text-2xl font-bold leading-snug text-white">
          {guide.spoken_message}
        </p>

        {speechSupported ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onReplayMessage(guide.spoken_message)}
              className="min-h-16 flex-1 rounded-2xl bg-amber-400 px-5 py-3 text-[20px] font-bold text-slate-950 hover:bg-amber-300 active:bg-amber-500"
            >
              🔊 Replay message
            </button>
          </div>
        ) : null}
      </div>

      {/* Why this looks risky */}
      <div className="rounded-3xl border border-slate-700 bg-[#13203b] p-5">
        <h2 className="text-[22px] font-bold text-amber-200">
          Why this looks risky
        </h2>
        <ul className="mt-3 space-y-2.5 text-[20px] text-slate-100">
          {guide.reasons.slice(0, 3).map((reason, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400"
              />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 60-second Quick verify countdown */}
      <div
        role="region"
        aria-label="Quick verify countdown"
        className="rounded-3xl border border-amber-400/50 bg-[#101c34] p-5"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[22px] font-bold text-white">Quick verify</h2>
          <span
            aria-live="polite"
            className="rounded-2xl bg-amber-400/20 px-4 py-1.5 text-2xl font-extrabold tabular-nums text-amber-300"
          >
            {timerDone ? "0s" : `${secondsLeft}s`}
          </span>
        </div>

        <p className="mt-2 text-[20px] text-slate-200">
          {timerDone
            ? "You can decide now"
            : "If it's really them, this takes under a minute. Do not send money until you have verified."}
        </p>

        <div
          aria-hidden="true"
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-amber-400 transition-[width] duration-1000 ease-linear"
            style={{ width: `${Math.max(0, (secondsLeft / 60) * 100)}%` }}
          />
        </div>
      </div>

      {/* 6 Big Action Buttons (minimum 64px tall) */}
      <div className="flex flex-col gap-3.5">
        {/* 1. Ask the family safe word */}
        <button
          type="button"
          onClick={handleToggleSafeWord}
          aria-expanded={expanded === "safeword"}
          className="min-h-[68px] w-full rounded-3xl border-2 border-amber-400/70 bg-[#18294b] px-6 py-4 text-left text-[22px] font-bold text-white hover:bg-slate-700"
        >
          1. Ask the family safe word
        </button>

        {expanded === "safeword" ? (
          <div className="rounded-2xl border border-amber-400/60 bg-[#0b1426] p-5 text-[20px] text-slate-100">
            {setup.safeWord ? (
              <div>
                <p className="font-semibold text-amber-200">
                  Ask them: &ldquo;What is our family safe word?&rdquo;
                </p>
                <p className="mt-3 rounded-2xl bg-amber-400/20 px-4 py-3 text-2xl font-extrabold text-amber-300">
                  Safe word: {setup.safeWord}
                </p>
              </div>
            ) : (
              <p className="font-semibold text-amber-100">
                Ask a private question only the real person would know.
              </p>
            )}
          </div>
        ) : null}

        {/* 2. Hang up and call them back */}
        <button
          type="button"
          onClick={handleToggleCallback}
          aria-expanded={expanded === "callback"}
          className="min-h-[68px] w-full rounded-3xl border-2 border-slate-500 bg-[#18294b] px-6 py-4 text-left text-[22px] font-bold text-white hover:bg-slate-700"
        >
          2. Hang up and call them back on their saved number
        </button>

        {expanded === "callback" ? (
          <div className="rounded-2xl border border-slate-600 bg-[#0b1426] p-5 text-[20px] text-slate-100">
            <ol className="list-inside list-decimal space-y-2 font-medium">
              <li>Hang up this call right now.</li>
              <li>Open your phone Contacts.</li>
              <li>Call their saved number yourself.</li>
            </ol>
          </div>
        ) : null}

        {/* 3. Alert my family via WhatsApp */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[68px] w-full flex-col justify-center rounded-3xl border-2 border-slate-500 bg-[#18294b] px-6 py-4 text-left text-[22px] font-bold text-white hover:bg-slate-700"
        >
          <span>3. Alert my family</span>
          <span className="mt-0.5 text-[20px] font-normal text-amber-200">
            {setup.contactName
              ? `Opens WhatsApp for ${setup.contactName}`
              : "Opens WhatsApp so you can choose a contact"}
          </span>
        </a>

        {/* 4. Call 1930 + cybercrime.gov.in */}
        <div className="flex flex-col gap-2">
          <a
            href="tel:1930"
            className="flex min-h-[68px] w-full items-center justify-between rounded-3xl bg-amber-400 px-6 py-4 text-[22px] font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <span>4. Call 1930 (cyber crime helpline)</span>
            <span aria-hidden="true">📞</span>
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-16 w-full items-center justify-center rounded-2xl border border-slate-600 bg-[#13203b] px-5 py-3 text-[20px] font-semibold text-amber-200 underline underline-offset-4 hover:bg-slate-800"
          >
            Report online at cybercrime.gov.in
          </a>
        </div>

        {/* 5. I verified, it's really them */}
        <button
          type="button"
          onClick={onVerify}
          className="min-h-[68px] w-full rounded-3xl border-2 border-emerald-400/70 bg-emerald-950/60 px-6 py-4 text-left text-[22px] font-bold text-emerald-100 hover:bg-emerald-900/70"
        >
          5. I verified, it&apos;s really them
        </button>

        {/* 6. Start over */}
        <button
          type="button"
          onClick={onStartOver}
          className="min-h-[68px] w-full rounded-3xl border border-slate-600 bg-[#0f1b33] px-6 py-4 text-center text-[22px] font-bold text-slate-200 hover:bg-slate-800"
        >
          6. Start over
        </button>
      </div>
    </section>
  );
}
