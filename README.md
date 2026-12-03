# ✨ ToneShift — Shift the tone without losing your point

> **Calibrate your message across any context—academic, workplace, support, or personal boundaries—without diluting your core ask.** 🎯

Built during the **AWS re:Invent Watch and Build Party Jalandhar 2026 & MLH Hack Days** at **Lovely Professional University (LPU)**, **ToneShift** is a lightweight, glassmorphic communication assistant powered by **Google Gemini API integration** (`gemini-4-hydrogen` / `gemini-3.5-flash-lite`) on a **Python (FastAPI)** backend paired with **HTML5, CSS3, and vanilla JavaScript** on the frontend. Paste a rough draft, add reply context or a conversation screenshot, pick your domain and tones, and generate structured, ready-to-send variants complete with **Why It Works** insights, **Misread Risk** warnings, and one-click **Quick Tweaks**. 🏆

---

## 🚀 Key Features & Qualities

* 🧠 **Intent & Core-Ask Preservation:** Extracts `detectedIntent` and `coreAskOrBoundary` upfront so your deadline, request, or boundary stays intact across every rewrite.
* 🖼️ **Multimodal Context Support:** Combine your raw draft with optional **Reply-To Context** text and **screenshot uploads** (PNG, JPEG, WebP up to 5 MB) with instant drag-and-drop preview.
* 🏷️ **Domain & Multi-Tone Controls:** Tailor output to **Academic / Mentor**, **Team / Work**, **Support / Follow-Up**, **Boundary / Decline**, or **Everyday / Quick**, and select multiple target tones at once (**Polite & Clear**, **Direct & Actionable**, **Firm Boundary**, **Short & Urgent**, **Warm & Collaborative**).
* ⚡ **One-Click Demo Presets:** Test four realistic scenarios immediately (**Academic Extension Request**, **Team Scope Pushback**, **Support Escalation**, and **Setting a Clear Boundary**).
* 🔧 **Per-Variant Quick Tweaks:** Refine individual variants (e.g., *"Make Shorter"*, *"Softer Opening"*, *"Clearer Next Step"*) via live follow-up requests without losing your main point.
* 📦 **Strict Structured JSON + Inspector:** Enforces `application/json` output matching a validated Pydantic schema, with a **View Raw JSON** toggle and one-click copy for easy inspection and debugging.
* 🎨 **Glassmorphic UI + Day / Night Theme:** Deep navy and electric tech-blue frosted-glass cards with smooth hover states, toast notifications, and a live **Day / Night** theme toggle.
* 🔐 **Server-Side Key Security:** Keeps `GEMINI_API_KEY` strictly on the backend with input validation and clear error handling—zero React, Angular, or heavy build step required.

---

## 🗂️ Project Structure

```text
toneshift/
├── app.py              # FastAPI server & Gemini multimodal/structured-output endpoint
├── requirements.txt    # Python dependencies
└── static/
    ├── index.html      # App layout, controls, dropzone, and results inspector
    ├── styles.css      # Deep navy/tech-blue glassmorphic styles & Day/Night themes
    └── app.js          # Frontend state, presets, validation, tweaks, and clipboard UX
