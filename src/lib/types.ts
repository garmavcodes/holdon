export interface Answers {
  q1: boolean;
  q2: boolean;
  q3: boolean;
}

export type RiskLevel = "high" | "medium";

export interface GuideResponse {
  spoken_message: string;
  reasons: string[];
  risk: RiskLevel;
  source: "ai" | "fallback";
}

export interface SavedSetup {
  contactName: string;
  whatsappNumber: string;
  safeWord: string;
}

export type Screen = "home" | "check" | "action";
