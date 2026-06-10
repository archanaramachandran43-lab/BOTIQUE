import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize the GoogleGenAI client lazily (safe startup defense pattern)
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is missing. Please select or configure your API key in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Check configuration endpoint
app.get("/api/config", (req, res) => {
  res.json({
    hasApiKey: !!process.env.GEMINI_API_KEY,
  });
});

// Proxy generator endpoint supporting Server-Sent Events (SSE) streaming
app.post("/api/generate", async (req, res) => {
  try {
    const ai = getGeminiClient();
    const {
      prompt,
      systemInstruction,
      model = "gemini-3.5-flash",
      temperature = 0.7,
      topK,
      topP,
      maxOutputTokens,
      safetySettings = [],
      mode = "freeform", // "freeform" or "chat"
      chatHistory = [],
    } = req.body;

    // Establish Server-Sent Events connection
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // Prepare configuration params
    const config: any = {
      temperature: Number(temperature),
    };

    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }
    if (topK !== undefined) config.topK = Number(topK);
    if (topP !== undefined) config.topP = Number(topP);
    if (maxOutputTokens !== undefined) config.maxOutputTokens = Number(maxOutputTokens);
    if (safetySettings && safetySettings.length > 0) {
      config.safetySettings = safetySettings;
    }

    if (mode === "chat") {
      // Chat mode: instantiate a session with historic items mapped correctly
      const chat = ai.chats.create({
        model: model,
        config: config,
        history: chatHistory.map((m: any) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
      });

      const stream = await chat.sendMessageStream({
        message: prompt,
      });

      for await (const chunk of stream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }
    } else {
      // Freeform mode: direct contents stream
      const stream = await ai.models.generateContentStream({
        model: model,
        contents: prompt,
        config: config,
      });

      for await (const chunk of stream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err: any) {
    console.error("Gemini Proxy Error:", err);
    // Write error chunk so client can catch it
    res.write(`data: ${JSON.stringify({ error: err.message || "An unexpected error occurred" })}\n\n`);
    res.end();
  }
});

// Start either Vite dev middleware or production bundle serving
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched successfully at http://localhost:${PORT}`);
  });
}

bootstrap();
