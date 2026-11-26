import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AskRequestBody {
  question?: string;
  language?: string;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
  context?: {
    city?: string;
    aqi?: number;
    pm25?: number;
    levelLabel?: string;
    homeType?: string;
    commute?: string;
    household?: {
      adults?: number;
      kids?: number;
      elders?: number;
      asthmaSensitive?: number;
    };
  };
}

const SUPPORTED_LANGUAGES = new Set([
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Bengali",
  "Marathi",
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/ask", async (req, res) => {
    try {
      const body = (req.body || {}) as AskRequestBody;
      const question = typeof body.question === "string" ? body.question.trim() : "";

      if (!question) {
        res.status(400).json({ error: "Please enter a question to ask AirNest." });
        return;
      }

      if (question.length > 1500) {
        res.status(400).json({ error: "Question is too long. Please keep it under 1500 characters." });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable Ask AI.",
          code: "MISSING_API_KEY",
        });
        return;
      }

      const language =
        typeof body.language === "string" && SUPPORTED_LANGUAGES.has(body.language)
          ? body.language
          : "English";

      const ctx = body.context || {};
      const h = ctx.household || {};
      const city = typeof ctx.city === "string" && ctx.city.trim() ? ctx.city.trim() : "their city";
      const aqi = typeof ctx.aqi === "number" && Number.isFinite(ctx.aqi) ? Math.round(ctx.aqi) : 200;
      const pm25 = typeof ctx.pm25 === "number" && Number.isFinite(ctx.pm25) ? ctx.pm25.toFixed(1) : "150";
      const levelLabel = typeof ctx.levelLabel === "string" ? ctx.levelLabel : "Unhealthy";
      const homeType = typeof ctx.homeType === "string" ? ctx.homeType : "Apartment";
      const commute = typeof ctx.commute === "string" ? ctx.commute : "Bus/Metro";

      const systemInstruction = `You are AirNest, a practical, calm clean-air companion helping families handle winter smog and urban air pollution.

Current household context:
- Location: ${city}
- Current AQI: ${aqi} (${levelLabel}, ~${pm25} µg/m³ PM2.5)
- Home type: ${homeType}
- Daily commute: ${commute}
- Household members: ${h.adults ?? 2} adults, ${h.kids ?? 0} kids, ${h.elders ?? 0} elders, ${h.asthmaSensitive ?? 0} asthma-sensitive members.

Strict response rules:
1. Reply ONLY in ${language}. Keep the language natural, clear, and respectful.
2. Always include two clear parts in concise plain prose or short bullet lines:
   - "Why:" Explain the physical or environmental cause and effect (e.g., thermal inversion trapping PM2.5, particle penetration, CADR dilution).
   - "Impact & Action:" Give concrete, low-cost-first steps tailored to this household's AQI, home type, commute, and sensitive members, stating the expected practical impact.
3. Keep replies concise (around 100–170 words). Prioritize free or low-cost actions (ventilation timing, wet mopping, fitted N95/KF94, sealing gaps, DIY MERV-13 box fan) before expensive gadgets.
4. Never give a medical diagnosis or prescribe medication. If symptoms or vulnerable groups are mentioned, remind the user gently to consult a doctor for medical advice.`;

      const recentHistory = Array.isArray(body.history)
        ? body.history.slice(-6).filter((m) => m && typeof m.text === "string")
        : [];

      const conversationPrompt =
        recentHistory.length > 0
          ? `Recent conversation:\n${recentHistory
              .map((m) => `${m.role === "user" ? "User" : "AirNest"}: ${m.text}`)
              .join("\n")}\n\nNew user question: ${question}`
          : question;

      const sleep = (ms: number) =>
        new Promise((resolve) => setTimeout(resolve, ms));

      const isTransientError = (msg: string) =>
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("500") ||
        msg.includes("DEADLINE_EXCEEDED") ||
        msg.includes("fetch failed");

      const attemptGenerate = async (
        model: "gemini-4-hydrogen" | "gemini-3.1-flash-lite"
      ) => {
        return ai.models.generateContent({
          model,
          contents: conversationPrompt,
          config:
            model === "gemini-4-hydrogen"
              ? {
                  systemInstruction,
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                }
              : {
                  systemInstruction,
                },
        });
      };

      let response;
      let lastError: unknown = null;
      const attempts: Array<{
        model: "gemini-4-hydrogen" | "gemini-3.1-flash-lite";
        delayMs: number;
      }> = [
        { model: "gemini-4-hydrogen", delayMs: 0 },
        { model: "gemini-4-hydrogen", delayMs: 700 },
        { model: "gemini-3.1-flash-lite", delayMs: 400 },
      ];

      for (const attempt of attempts) {
        if (attempt.delayMs > 0) {
          await sleep(attempt.delayMs);
        }
        try {
          response = await attemptGenerate(attempt.model);
          break;
        } catch (err: unknown) {
          lastError = err;
          const msg = err instanceof Error ? err.message : String(err);
          if (!isTransientError(msg)) {
            throw err;
          }
        }
      }

      if (!response) {
        throw lastError || new Error("Gemini service temporarily unavailable.");
      }

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: "Gemini returned an empty response. Please try again." });
        return;
      }

      res.json({ answer });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : "Failed to reach Gemini API.";
      let friendlyMessage = rawMessage;
      try {
        const parsed = JSON.parse(rawMessage) as {
          error?: { message?: string; code?: number };
        };
        if (parsed?.error?.message) {
          friendlyMessage = parsed.error.message;
        }
      } catch {
        // rawMessage is already plain text
      }

      if (
        rawMessage.includes("403") ||
        rawMessage.includes("PERMISSION_DENIED") ||
        rawMessage.includes("API_KEY_INVALID")
      ) {
        friendlyMessage =
          "The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.";
      }

      const status =
        rawMessage.includes("403") || rawMessage.includes("PERMISSION_DENIED")
          ? 403
          : rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")
            ? 429
            : rawMessage.includes("503") || rawMessage.includes("UNAVAILABLE")
              ? 503
              : 500;
      res.status(status).json({ error: friendlyMessage });
    }
  });

  const distDir = path.resolve(__dirname, "dist");
  const isProduction = process.env.NODE_ENV === "production" && fs.existsSync(distDir);

  if (isProduction) {
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`AirNest server running on http://0.0.0.0:${port}`);
  });
}

startServer();
