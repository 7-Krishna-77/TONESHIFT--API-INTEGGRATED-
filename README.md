# ✨ ToneShift

> **Shift the tone without losing your point.**

ToneShift is a modular web application that uses the Google Gemini API to intelligently rewrite your messages — emails, Slack replies, support escalations, academic requests, boundary-setting notes — across multiple tones while always preserving your core ask. Built during the **AWS re:Invent Watch and Build Party Jalandhar 2026 & MLH Hack Days** at **Lovely Professional University (LPU)**, **ToneShift** is a lightweight, glassmorphic communication assistant powered by **Google Gemini API integration** (`gemini-4-hydrogen` / `gemini-3.5-flash-lite`) paired with **HTML5, CSS3, and vanilla JavaScript** on the frontend. Paste a rough draft—for an email, Slack reply, support escalation, academic request, or boundary note—add optional reply context or a screenshot, pick your domain and tones, and generate structured variants complete with **Why It Works** insights, **Misread Risk** warnings, and one-click **Quick Tweaks**. 🏆

--- 

---

## Features

| Feature | Detail |
|---|---|
| **Multimodal input** | Draft text + optional Reply-To context + screenshot upload |
| **5 Domains** | Academic / Mentor · Team / Work · Support / Follow-Up · Boundary / Decline · Everyday / Quick |
| **5 Tones** | Polite & Clear · Direct & Actionable · Firm Boundary · Short & Urgent · Warm & Collaborative |
| **4 Demo Presets** | Academic Extension · Team Scope Pushback · Support Escalation · Setting a Boundary |
| **Quick Tweaks** | One-click pill actions (Make Shorter, Softer Opening, Clearer Next Step…) |
| **Structured JSON** | Enforced `responseSchema` via Gemini's `responseMimeType: application/json` |
| **Raw JSON Inspector** | Toggle to view the exact structured Gemini response |
| **Day / Night Theme** | Persisted to localStorage |
| **Copy with Toast** | Per-variant copy button with confirmation |
| **Secure API key** | Key lives only in `.env`, never touches the browser |

---

## Project Structure

```
TONESHIFT4/
├── index.html      # UI markup — header, input panel, results panel
├── styles.css      # Deep navy glassmorphic design system + day/night tokens
├── app.js          # Vanilla JS — chip logic, presets, fetch, card rendering
├── server.js       # Express backend — Gemini API calls, multipart upload
├── package.json    # Dependencies + npm scripts
├── .env.example    # Environment variable template
├── .gitignore
└── README.md
```

---

## Quick Start

### 1. Prerequisites
- Node.js ≥ 18
- A Google Gemini API key — get one free at [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)

### 2. Install dependencies

```powershell
cd C:\Users\ASUS\Desktop\TONESHIFT4
npm install
```

### 3. Set up your API key

```powershell
# Copy the template
Copy-Item .env.example .env
```

Open `.env` in any editor and replace `your_gemini_api_key_here` with your actual key:

```
GEMINI_API_KEY=AIza...your_key_here
PORT=3000
```

### 4. Run the server

```powershell
npm start
```

Then open your browser at **[http://localhost:3000](http://localhost:3000)**.

For development with auto-restart on file changes:

```powershell
npm run dev
```

---

## How It Works

```
Browser                        Express Server               Gemini API
  │                                  │                           │
  │── POST /api/shift ──────────────>│                           │
  │   FormData: draft, domain,       │── generateContent() ─────>│
  │   tones[], replyContext,         │   model: gemini-2.0-flash │
  │   screenshot (optional)         │   responseMimeType: json  │
  │                                  │   responseSchema: strict  │
  │                                  │<── structured JSON ───────│
  │<── { success, data, raw } ──────│                           │
  │                                  │                           │
  │── POST /api/tweak ─────────────>│                           │
  │   { originalMessage, action }    │── generateContent() ─────>│
  │<── { success, data, raw } ──────│<── refined variant ───────│
```

### Response schema (enforced by Gemini)

```json
{
  "detectedIntent": "string",
  "coreAskOrBoundary": "string",
  "variants": [
    {
      "toneLabel": "string",
      "rewrittenMessage": "string",
      "whyItWorks": "string",
      "misreadRisk": "string"
    }
  ],
  "quickTweaks": ["string"]
}
```

---

## API Endpoints

### `POST /api/shift`
Accepts `multipart/form-data`:

| Field | Type | Required |
|---|---|---|
| `draft` | string | ✅ |
| `domain` | string | ✅ |
| `tones` | JSON string (array) | ✅ |
| `replyContext` | string | ❌ |
| `screenshot` | image file (≤ 5 MB) | ❌ |

### `POST /api/tweak`
Accepts `application/json`:

| Field | Type | Required |
|---|---|---|
| `originalMessage` | string | ✅ |
| `tweakAction` | string | ✅ |
| `domain` | string | ❌ |
| `tones` | array | ❌ |

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key | *required* |
| `PORT` | Port the server listens on | `3000` |

---

## Tech Stack

- **Frontend**: HTML5, CSS3 (custom properties, glassmorphism, animations), Vanilla JavaScript (ES2022, no framework)
- **Backend**: Node.js 18+, Express 4, Multer, dotenv
- **AI**: Google Gemini 2.0 Flash via `@google/generative-ai` SDK

---

## License

MIT
