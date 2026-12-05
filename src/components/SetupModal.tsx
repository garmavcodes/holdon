"use client";

import { useEffect, useState } from "react";
import type { SavedSetup } from "@/lib/types";

interface SetupModalProps {
  initialSetup: SavedSetup;
  onSave: (setup: SavedSetup) => void;
  onClear: () => void;
  onClose: () => void;
}

export function SetupModal({
  initialSetup,
  onSave,
  onClear,
  onClose,
}: SetupModalProps) {
  const [contactName, setContactName] = useState(initialSetup.contactName);
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSetup.whatsappNumber
  );
  const [safeWord, setSafeWord] = useState(initialSetup.safeWord);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const hasSavedValues = Boolean(
    initialSetup.contactName ||
      initialSetup.whatsappNumber ||
      initialSetup.safeWord
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({
      contactName: contactName.trim(),
      whatsappNumber: whatsappNumber.trim(),
      safeWord: safeWord.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-[#13203b] p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2
              id="setup-modal-title"
              className="text-2xl font-bold text-white"
            >
              Set up family safe word
            </h2>
            <p className="mt-1 text-[20px] text-slate-300">
              Saved only on this phone. Works even without setup.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close family safe word setup"
            className="min-h-16 min-w-16 rounded-2xl border border-slate-600 bg-slate-800 px-4 text-[20px] font-semibold text-slate-100 hover:bg-slate-700"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="trusted-contact-name"
              className="mb-1.5 block text-[20px] font-semibold text-amber-200"
            >
              Trusted contact name
            </label>
            <input
              id="trusted-contact-name"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g., Priya (Daughter)"
              className="min-h-16 w-full rounded-2xl border border-slate-600 bg-[#0b1426] px-4 py-3 text-[20px] text-white placeholder:text-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="trusted-whatsapp-number"
              className="mb-1.5 block text-[20px] font-semibold text-amber-200"
            >
              Trusted contact WhatsApp number
            </label>
            <input
              id="trusted-whatsapp-number"
              type="tel"
              inputMode="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="e.g., 9876543210"
              className="min-h-16 w-full rounded-2xl border border-slate-600 bg-[#0b1426] px-4 py-3 text-[20px] text-white placeholder:text-slate-400"
            />
          </div>

          <div>
            <label
              htmlFor="family-safe-word"
              className="mb-1.5 block text-[20px] font-semibold text-amber-200"
            >
              Family safe word
            </label>
            <input
              id="family-safe-word"
              type="text"
              value={safeWord}
              onChange={(e) => setSafeWord(e.target.value)}
              placeholder="e.g., Mango Tree"
              className="min-h-16 w-full rounded-2xl border border-slate-600 bg-[#0b1426] px-4 py-3 text-[20px] text-white placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <button
              type="submit"
              className="min-h-16 w-full rounded-2xl bg-amber-400 px-6 py-4 text-[20px] font-bold text-slate-950 hover:bg-amber-300 active:bg-amber-500"
            >
              Save on this phone
            </button>

            {hasSavedValues ? (
              <button
                type="button"
                onClick={onClear}
                className="min-h-16 w-full rounded-2xl border border-slate-600 bg-slate-800 px-6 py-4 text-[20px] font-semibold text-slate-200 hover:bg-slate-700"
              >
                Clear saved info
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
