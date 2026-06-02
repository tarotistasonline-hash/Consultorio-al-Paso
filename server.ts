import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // AI setup
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  }) : null;

  app.post("/api/ask-doctor", async (req, res) => {
    if (!ai) {
      return res.status(500).json({ error: "Gemini API key not configured" });
    }

    const { message, history } = req.body;
    
    if (!message && (!history || !Array.isArray(history) || history.length === 0)) {
        return res.status(400).json({ error: "No se recibió ningún mensaje" });
    }

    // Map history to Gemini format if provided, otherwise fallback to single message query
    let contents: any = message;
    if (history && Array.isArray(history) && history.length > 0) {
      contents = history.map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content || m.message || '' }]
      }));
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
          systemInstruction: "Sos un médico clínico. Responde dudas médicas con tono empático, claro y profesional. SIEMPRE aclara brevemente que esto no reemplaza una consulta real con un médico."
        }
      });
      
      const answer = response.text || (response.candidates && response.candidates[0]?.content?.parts?.[0]?.text) || "Por favor, intentá de nuevo.";
      res.json({ answer });
    } catch (error: any) {
      console.error("AI error details:", error);
      res.status(500).json({ error: "Hubo un problema temporal en el consultorio. Por favor, intentá de nuevo." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // __dirname is not available in ESM, we need to adapt for production
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
