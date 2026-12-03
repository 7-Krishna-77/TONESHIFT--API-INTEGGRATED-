import express from "express";
import multer from "multer";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Static files are served AFTER api routes are registered (see bottom of file)

// ── Multer: memory storage, 5 MB limit, images only ───────────────
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are accepted."));
    }
    cb(null, true);
  },
});

// Wrap multer so its errors become JSON responses, not empty bodies
function uploadSingle(fieldName) {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (err) {
        return res.status(400).json({ success: false, error: err.message || "File upload failed." });
      }
      next();
    });
  };
}

const MODEL_NAME = "gemini-3.5-flash-lite";

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    detectedIntent:    { type: "string" },
    coreAskOrBoundary: { type: "string" },
    variants: {
      type: "array",
      items: {
        type: "object",
        properties: {
          toneLabel:        { type: "string" },
          rewrittenMessage: { type: "string" },
          whyItWorks:       { type: "string" },
          misreadRisk:      { type: "string" },
        },
        required: ["toneLabel", "rewrittenMessage", "whyItWorks", "misreadRisk"],
      },
    },
    quickTweaks: { type: "array", items: { type: "string" } },
  },
  required: ["detectedIntent", "coreAskOrBoundary", "variants", "quickTweaks"],
};

function buildSystemPrompt(domain, tones, replyContext) {
  return `You are ToneShift, an expert communication assistant that rewrites messages to be effective, clear, and contextually appropriate.

Your task:
1. Analyze the user's draft message and detect their core intent or boundary.
2. Rewrite the message in ${tones.length > 0 ? tones.join(", ") : "multiple"} tone(s).
3. For each variant, explain WHY it works and flag any misread risk.
4. Suggest 3-5 "Quick Tweak" labels (short action phrases like "Make Shorter", "Softer Opening", "Clearer Next Step").

Domain context: ${domain || "General"}
${replyContext ? `Reply-To Context (the message this responds to):\n"""\n${replyContext}\n"""` : ""}

CRITICAL RULES:
- Preserve the user's core ask or boundary 100% — never water it down.
- Each variant must be a complete, ready-to-send message.
- misreadRisk should be a short warning (1-2 sentences) about how this variant could be misinterpreted.
- whyItWorks should be 1-2 sentences explaining the communication strategy.
- Provide exactly ${tones.length > 0 ? tones.length : 3} variant(s), one per requested tone.
- Output ONLY valid JSON matching the provided schema.`;
}

function buildTweakPrompt(originalMessage, tweakAction, domain, tones) {
  return `You are ToneShift. The user wants to refine an already-rewritten message.

Original rewritten message:
"""
${originalMessage}
"""

Requested tweak: "${tweakAction}"
Domain: ${domain || "General"}
Tone target: ${tones.length > 0 ? tones.join(", ") : "same tone"}

Apply ONLY the requested tweak. Keep the core ask or boundary intact.
Return exactly 1 variant in the variants array with the tweaked message.
Suggest 3-5 new quick tweaks based on the refined message.
Output ONLY valid JSON matching the provided schema.`;
}

// ── POST /api/shift — main tone-shift endpoint ────────────────────
app.post("/api/shift", uploadSingle("screenshot"), async (req, res) => {
  // Guard: if headers already sent (uploadSingle sent an error response), stop.
  if (res.headersSent) return;

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ success: false, error: "GEMINI_API_KEY is not configured on the server." });
    }

    const { draft, replyContext, domain, tones: tonesRaw } = req.body;

    // Safely parse tones
    let tones = [];
    if (tonesRaw) {
      try { tones = JSON.parse(tonesRaw); } catch (_) { tones = []; }
    }

    if (!draft || draft.trim().length === 0) {
      return res.status(400).json({ success: false, error: "Draft message cannot be empty." });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const systemPrompt = buildSystemPrompt(domain, tones, replyContext);
    const userContent  = `Draft message to rewrite:\n"""\n${draft.trim()}\n"""`;

    const parts = [{ text: systemPrompt + "\n\n" + userContent }];

    // Attach screenshot if provided
    if (req.file) {
      parts.push({
        inlineData: {
          mimeType: req.file.mimetype,
          data: req.file.buffer.toString("base64"),
        },
      });
      parts.push({
        text: "The image above shows the visual context for this message (e.g., a screenshot of the conversation). Use it to tailor the response.",
      });
    }

    const result       = await model.generateContent(parts);
    const responseText = result.response.text();

    // Validate Gemini actually returned parsable JSON
    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch (_) {
      console.error("Gemini returned non-JSON:", responseText.substring(0, 200));
      return res.status(502).json({ success: false, error: "Gemini returned an unexpected response. Please try again." });
    }

    return res.json({ success: true, data: parsed, raw: responseText });

  } catch (err) {
    console.error("Shift error:", err.message);
    if (res.headersSent) return;
    return res.status(500).json({ success: false, error: err.message || "Failed to process the request." });
  }
});

// ── POST /api/tweak — quick tweak endpoint ────────────────────────
app.post("/api/tweak", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ success: false, error: "GEMINI_API_KEY is not configured on the server." });
    }

    const { originalMessage, tweakAction, domain, tones: tonesRaw } = req.body;
    const tones = Array.isArray(tonesRaw) ? tonesRaw : [];

    if (!originalMessage || !tweakAction) {
      return res.status(400).json({ success: false, error: "originalMessage and tweakAction are required." });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const prompt = buildTweakPrompt(originalMessage, tweakAction, domain, tones);
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    let parsed;
    try {
      parsed = JSON.parse(responseText);
    } catch (_) {
      console.error("Gemini tweak returned non-JSON:", responseText.substring(0, 200));
      return res.status(502).json({ success: false, error: "Gemini returned an unexpected response. Please try again." });
    }

    return res.json({ success: true, data: parsed, raw: responseText });

  } catch (err) {
    console.error("Tweak error:", err.message);
    if (res.headersSent) return;
    return res.status(500).json({ success: false, error: err.message || "Failed to process the tweak." });
  }
});

// ── Global error handler — catches any crash that slips through ───
app.use((err, req, res, next) => {
  console.error("Unhandled Express error:", err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ success: false, error: err.message || "Internal server error." });
});

// ── Static files + SPA fallback — registered LAST so API routes win
const PUBLIC_DIR = path.join(__dirname, "public");
app.use(express.static(PUBLIC_DIR));

app.get("*", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.listen(PORT, () => {
  console.log(`ToneShift server running at http://localhost:${PORT}`);
});
