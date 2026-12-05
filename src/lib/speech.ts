export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function stopSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Silently ignore speech synthesis errors
  }
}

function selectEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) {
    return null;
  }

  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      return null;
    }

    const enInVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith("en-in")
    );
    if (enInVoice) {
      return enInVoice;
    }

    const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
    return enVoice ?? null;
  } catch {
    return null;
  }
}

export interface SpeakOptions {
  muted?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

/**
 * Speaks text aloud using browser speechSynthesis.
 * Call only from user tap handlers (or directly chained to one) so iOS/Safari allows audio.
 * Silently falls back to text-only if muted or unsupported.
 */
export function speakText(text: string, options: SpeakOptions = {}): boolean {
  const { muted = false, onStart, onEnd } = options;

  if (muted || !text.trim() || !isSpeechSupported()) {
    onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = selectEnglishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = "en-IN";
    }

    utterance.rate = 0.9;
    utterance.pitch = 1;

    utterance.onstart = () => {
      onStart?.();
    };
    utterance.onend = () => {
      onEnd?.();
    };
    utterance.onerror = () => {
      onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}
