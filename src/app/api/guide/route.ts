import { NextRequest, NextResponse } from "next/server";
import { calculateRisk, getFallbackGuide } from "@/lib/fallback";
import type { Answers, GuideResponse } from "@/lib/types";

const FALLBACK_MODELS = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.0-flash",
] as const;

const GEMINI_TIMEOUT_MS = 6000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const SYSTEM_INSTRUCTION = `You are a calm safety assistant helping someone in India who just received an urgent call that sounds like a family member asking for money.
Rely ONLY on the verified fact sheet below. Do not invent statistics, legal rules, or technical detection claims.

FACT SHEET:
- AI voice cloning can copy a voice from a few seconds of audio from social media or videos.
- Scammers create fear and urgency so you act before thinking, and ask you to keep it secret.
- They often call from unknown numbers and claim a lost or broken phone, accident, arrest or hospital need.
- They ask for instant UPI or bank transfers, gift cards or crypto.
- Correct response: stay calm, do not send money yet, hang up, call the person back on their saved number, ask a safe word or private question, tell another family member, report to 1930 or cybercrime.gov.in.
- Never claim certainty. Use "this looks like". Always recommend verifying. Never discourage helping a real family member.

OUTPUT RULES:
Return ONLY valid JSON matching this exact schema:
{
  "spoken_message": "string (max 3 short sentences, calm, plain words, Class 6 reading level)",
  "reasons": ["string (max 3 items, each under 15 words)"]
}`;

// In-memory sliding-window rate limiter per IP
const ipRequests = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipRequests.get(ip) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequests.set(ip, timestamps);
    return true;
  }

  timestamps.push(now);
  ipRequests.set(ip, timestamps);

  // Prevent unbounded map growth across many distinct IPs
  if (ipRequests.size > 1000) {
    for (const [key, times] of ipRequests.entries()) {
      const active = times.filter((t) => t > windowStart);
      if (active.length === 0) {
        ipRequests.delete(key);
      } else {
        ipRequests.set(key, active);
      }
    }
  }

  return false;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

function parseAnswers(body: unknown): Answers | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }
  const record = body as Record<string, unknown>;
  const keys = Object.keys(record);
  if (
    keys.length !== 3 ||
    typeof record.q1 !== "boolean" ||
    typeof record.q2 !== "boolean" ||
    typeof record.q3 !== "boolean"
  ) {
    return null;
  }
  return {
    q1: record.q1,
    q2: record.q2,
    q3: record.q3,
  };
}

function getModelCandidates(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const ordered = configured
    ? [configured, ...FALLBACK_MODELS]
    : [...FALLBACK_MODELS];
  return Array.from(new Set(ordered));
}

function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function parseGeminiPayload(
  rawText: string
): { spoken_message: string; reasons: string[] } | null {
  try {
    const cleaned = stripCodeFences(rawText);
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    if (typeof parsed.spoken_message !== "string") {
      return null;
    }
    const spokenMessage = parsed.spoken_message.trim().slice(0, 420);
    if (!spokenMessage) {
      return null;
    }

    if (!Array.isArray(parsed.reasons)) {
      return null;
    }

    const reasons = parsed.reasons
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0 && countWords(item) <= 15)
      .slice(0, 3);

    if (reasons.length === 0) {
      return null;
    }

    return { spoken_message: spokenMessage, reasons };
  } catch {
    return null;
  }
}

interface CallResult {
  data: { spoken_message: string; reasons: string[] } | null;
  tryNextModel: boolean;
  retryable: boolean;
}

async function callGeminiModel(
  model: string,
  apiKey: string,
  answers: Answers,
  risk: "high" | "medium"
): Promise<CallResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  const userPrompt = [
    `Computed risk level: ${risk}`,
    `Q1 (asking for money urgently): ${answers.q1 ? "Yes" : "No"}`,
    `Q2 (asked not to tell anyone): ${answers.q2 ? "Yes" : "No"}`,
    `Q3 (unknown number or lost/broken phone claim): ${answers.q3 ? "Yes" : "No"}`,
    "Write calm guidance for an elderly parent who is scared right now. Even if all answers are No, still recommend verifying before paying.",
  ].join("\n");

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          maxOutputTokens: 400,
        },
      }),
      signal: controller.signal,
    });

    if (response.status === 400 || response.status === 404) {
      // Stop immediately if the API key itself is invalid instead of trying more models
      if (response.status === 400) {
        const errText = await response.text().catch(() => "");
        if (errText.includes("API_KEY_INVALID") || errText.includes("API key not valid")) {
          return { data: null, tryNextModel: false, retryable: false };
        }
      }
      return { data: null, tryNextModel: true, retryable: false };
    }

    if (response.status === 401 || response.status === 403) {
      return { data: null, tryNextModel: false, retryable: false };
    }

    if (!response.ok) {
      return { data: null, tryNextModel: false, retryable: true };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== "string") {
      return { data: null, tryNextModel: false, retryable: true };
    }

    const parsed = parseGeminiPayload(text);
    return { data: parsed, tryNextModel: false, retryable: parsed === null };
  } catch {
    return { data: null, tryNextModel: false, retryable: true };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function generateWithRetryAndFallback(
  answers: Answers,
  apiKey: string
): Promise<GuideResponse> {
  const risk = calculateRisk(answers);
  const models = getModelCandidates();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let shouldRetry = false;

    for (const model of models) {
      const result = await callGeminiModel(model, apiKey, answers, risk);
      if (result.data) {
        return {
          spoken_message: result.data.spoken_message,
          reasons: result.data.reasons,
          risk,
          source: "ai",
        };
      }
      if (!result.tryNextModel) {
        shouldRetry = result.retryable;
        break;
      }
    }

    if (!shouldRetry) {
      break;
    }
  }

  return getFallbackGuide(answers);
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const answers = parseAnswers(rawBody);
  if (!answers) {
    return NextResponse.json(
      { error: "Expected { q1: boolean, q2: boolean, q3: boolean }." },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return NextResponse.json(getFallbackGuide(answers), { status: 200 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(getFallbackGuide(answers), { status: 200 });
  }

  const guide = await generateWithRetryAndFallback(answers, apiKey);
  return NextResponse.json(guide, { status: 200 });
}
