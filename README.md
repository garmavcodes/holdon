# Hold On

**Hold on. Verify. Then act.**

A focused, mobile-first anti-scam companion built for the **PromptWars x Quad AI** hackathon (*Theme: Fraud Shield: Fighting AI-Powered Scams*).

## The Problem

Scammers in India are increasingly using AI voice cloning—trained on just a few seconds of audio from social media reels, status updates, or public videos—to impersonate a son, daughter, grandchild, or close relative. They call from an unknown number, claim an urgent accident, arrest, hospital bill, or "lost/broken phone" emergency, demand instant payment via UPI, and pressure the victim: *"Don't tell anyone."*

**Hold On** targets **Stage 02: The Hook**—the exact moment when panic is highest and before any money or data leaves the victim's phone.


## How It Works (User Guide)

### Step 1: One-time setup (optional, done calmly)
Tap **"Set up family safe word"** on the home screen and add:
- **Trusted contact**: name and WhatsApp number of a family member
- **Family safe word**: a word only real family members know

Both are saved only on the user's own phone. Nothing is sent to any server, and the app works fully without setup.

### Step 2: When a suspicious call comes
Tap the big red button: **"Someone who sounds like my family is asking for money"**.
The app immediately speaks aloud: *"Stop. Do not send money yet."*

### Step 3: Answer three Yes/No questions
1. Are they asking for money urgently?
2. Did they say not to tell anyone?
3. Is it an unknown number, or do they say their phone is lost or broken?

### Step 4: Get calm, clear guidance
The app explains in simple spoken and written words why the call looks risky, and starts a **60-second Quick Verify timer**.

### Step 5: Verify and act
| Action | What it does |
|---|---|
| Ask the safe word | Shows the saved safe word, or suggests a private question only the real person can answer |
| Hang up and call back | Guides the user to call the person on their saved number |
| Alert my family | Opens WhatsApp with a pre-filled message to the trusted contact |
| Call 1930 | One-tap call to the national cybercrime helpline, plus a link to cybercrime.gov.in |

### Step 6: If it really was them
Tap **"I verified, it's really them"**. Warnings are hidden, and the app reminds the user to confirm payment details on the saved number before sending money. Real emergencies are never blocked.

## Target Users

- **Elderly parents** receiving a frightening call that sounds exactly like their child.
- **First-time smartphone users** who struggle with tiny text, multi-page forms, or typing while stressed.

## Why One Scam, Deeply

In a 3-hour solo build, breadth creates fragile menus that fail panicked users. Focusing deeply on the **cloned-voice family emergency scam** allows a strict **3-screen flow** with zero clutter, zero login, zero database, and deterministic verification steps tailored to Indian families (safe words, saved-number callbacks, WhatsApp family alerts with `+91` support, and `1930` / `cybercrime.gov.in` reporting).

## Design Decisions for Panic Situations

- **Zero typing & zero required reading during the emergency:** Everything is large tap targets (`>= 64px` tall), large high-contrast typography (`>= 20px`), and read aloud via `window.speechSynthesis` (rate `0.9`, preferring `en-IN` / `en` voices) with a replay button and mute toggle.
- **Verify, never block:** The app never tells the user *"do not help your family."* Its core tone is: *"If it's really them, verifying takes under a minute."*
- **Three-screen simplicity:**
  1. **Home:** One huge red button (*"Someone who sounds like my family is asking for money"*), plus small links for optional calm-time safe word setup and an instant *"Try a demo"* mode.
  2. **Check:** Calm stop banner + 3 giant Yes/No questions, one per step, with progress dots.
  3. **Action:** Spoken calm guidance, up to 3 short *"Why this looks risky"* reasons, a 60-second *"Quick verify"* countdown, 6 large action buttons (safe word/private question, hang-up callback instructions, pre-filled WhatsApp family alert, `tel:1930` + `cybercrime.gov.in`, *"I verified, it's really them"*, and *"Start over"*).
- **Safe verification exit:** Tapping *"I verified, it's really them"* hides all scam warnings and shows a calm reminder to confirm payment details on the saved number.

## How It Works (Rules + Grounded Gemini + Fallback)

1. **Rules First (`src/lib/fallback.ts`):**
   - `risk = "high"` if 2 or more of the 3 check questions are answered **Yes**; otherwise `risk = "medium"`.
   - Even if all answers are **No**, the guidance still recommends verifying before paying.
2. **Grounded Gemini Second (`POST /api/guide`):**
   - Calls the Gemini REST API directly using `fetch` (no heavy SDK) with `x-goog-api-key` kept strictly server-side.
   - Tries `process.env.GEMINI_MODEL` (default `gemini-2.5-flash`), falling back through `["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.0-flash"]` if a model returns `400`/`404`.
   - Uses a strict fixed fact sheet in `systemInstruction` (`temperature: 0.2`, `responseMimeType: "application/json"`, `maxOutputTokens: 400`) and validates the returned JSON (`spoken_message` and max 3 `reasons` under 15 words each).
3. **Guaranteed Fallback & Reliability:**
   - Includes a 6-second server `AbortController` timeout (with single retry on transient errors), an in-memory per-IP rate limiter (20 req/min returning fallback instead of an error), and an 8-second client timeout.
   - If `GEMINI_API_KEY` is missing, invalid, rate-limited, offline, or returns malformed output, `POST /api/guide` always returns **HTTP 200** with deterministic fallback guidance (`source: "fallback"`).

## Setup & Local Development

### Prerequisites
- Node.js 20+ and npm

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```
> Both variables are optional for testing fallback mode—the app works end-to-end even with no API key configured.

### 3. Run locally
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Production build & run
```bash
npm run lint
npm run build
npm start
```

## Deploying on Vercel

1. Push this repository to a public GitHub repo (`.env*.local`, `node_modules`, and `.next` are excluded via `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com).
3. Add Environment Variables in Vercel Project Settings:
   - `GEMINI_API_KEY` (required for AI-phrased guidance; falls back gracefully if omitted)
   - `GEMINI_MODEL` (optional, defaults to `gemini-2.5-flash`)
4. Deploy—zero database or additional services required.

## Limitations

- **Does not analyze live call audio:** Hold On does not detect deepfake or cloned audio waveforms itself.
- **Guidance, not a guarantee:** It is a behavioral circuit-breaker to help users pause and verify out-of-band. When in doubt, users should call **1930** or report at **cybercrime.gov.in**.
- **Browser speech support:** Spoken guidance relies on the browser's `window.speechSynthesis` API after a user tap; unsupported browsers fall back silently to large on-screen text.

## Future Improvements

- **Regional Indian languages:** Voice and UI support in Hindi, Kannada, Tamil, Telugu, Marathi, and Bengali.
- **On-device call pause assistant:** Optional Android helper to surface Hold On automatically when an unknown number calls during high-risk hours.
- **One-tap family check-in:** Direct WhatsApp/SMS verification ping to multiple pre-saved trusted contacts.
