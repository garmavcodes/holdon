import type { Answers, GuideResponse, RiskLevel } from "./types";

/**
 * Deterministic rules-first risk classification.
 * High risk if 2 or more warning signs are present; otherwise medium.
 */
export function calculateRisk(answers: Answers): RiskLevel {
  const yesCount = [answers.q1, answers.q2, answers.q3].filter(Boolean).length;
  return yesCount >= 2 ? "high" : "medium";
}

/**
 * Hardcoded calm fallback guidance used whenever Gemini is unavailable,
 * unconfigured, rate-limited, slow, or returns invalid output.
 */
export function getFallbackGuide(answers: Answers): GuideResponse {
  const risk = calculateRisk(answers);
  const reasons: string[] = [];

  if (answers.q1) {
    reasons.push("Urgent money demands push you to act before checking.");
  }
  if (answers.q2) {
    reasons.push("Asking you to keep it secret blocks help from family.");
  }
  if (answers.q3) {
    reasons.push("Unknown numbers or lost phone stories hide the real caller.");
  }

  if (risk === "high") {
    if (reasons.length < 3) {
      reasons.push("AI can copy a loved one's voice from short videos.");
    }

    return {
      spoken_message:
        "Stop and take a slow breath. This looks like an AI voice-cloning scam. If it is really your family, verifying takes under a minute.",
      reasons: reasons.slice(0, 3),
      risk,
      source: "fallback",
    };
  }

  // Medium risk: either 1 warning sign or all answers "No"
  if (reasons.length === 0) {
    return {
      spoken_message:
        "Pause for one minute before sending money. AI can copy a familiar voice even when a call sounds normal. Always verify before paying.",
      reasons: [
        "AI can copy a family member's voice from short audio clips.",
        "Always verify before paying money from any urgent phone call.",
        "Calling their saved number takes under a minute.",
      ],
      risk,
      source: "fallback",
    };
  }

  reasons.push("AI can copy a familiar voice from short online videos.");
  reasons.push("Calling their saved number confirms who it is in seconds.");

  return {
    spoken_message:
      "Please pause before sending any money. This looks like a pressure trick, even if the voice sounds real. Verify on their saved number first.",
    reasons: reasons.slice(0, 3),
    risk,
    source: "fallback",
  };
}
