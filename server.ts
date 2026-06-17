/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini SDK client for safety
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error(
        "GEMINI_API_KEY environment variable is not configured. Please add your Gemini API key in the 'Secrets' panel in the AI Studio Settings."
      );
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

// AI Pundit Commentary API route
app.post("/api/pundit-commentary", async (req, res) => {
  try {
    const { punditId, groupStandings, bracketResults } = req.body;

    if (!punditId || !groupStandings || !bracketResults) {
      res.status(400).json({ error: "Missing required parameters: punditId, groupStandings, or bracketResults." });
      return;
    }

    const ai = getGeminiClient();

    // Define Pundit details for the prompt
    let punditName = "Sir Roy Sterling";
    let personaPrompt = "";

    if (punditId === "cynic") {
      punditName = "Sir Roy Sterling";
      personaPrompt = `
        You are Sir Roy Sterling, a cynical, retired, grumpy 75-year-old former English national team captain and television pundit. 
        YOUR PERSONA:
        - Deeply nostalgic, talks about mud, hard tackles, heavy leather balls, and complaining about 'fragile modern players' who check their hair in the tunnel or wear colorful boots.
        - Detests elaborate tactics and complains about passing backwards or 'overcomplicating the simple game'.
        - Extremely hard to impress. Use words like "nonsense", "rubbish", "back in my day", "codswallop", "shambolic".
        - Give a biting, cynical review. If their winning team has a rating lower than 85, mock them as fluke merchants.
      `;
    } else if (punditId === "hype") {
      punditName = "Zack Spark";
      personaPrompt = `
        You are Zack 'The Volcano' Spark, a hyperactive, globally famous football influencer, TikTok streamer, and ultimate hype-beast.
        YOUR PERSONA:
        - Extremely energetic, noisy, talks in internet slang, uses words like "Bro", "absolute cinema", "INSANE", "cooked", "goated", "sheesh", "LET'S GOOOOO".
        - Constantly hypes up dribbling skills, flashy goals, and drama. Uses multiple exclamation marks (!!!).
        - Views every match as either the "greatest ever" or "absolute chaos". He is completely blown away by the prediction.
      `;
    } else if (punditId === "tactician") {
      punditName = "Professor Rafael Gegenpress";
      personaPrompt = `
        You are Professor Rafael Gegenpress, a clinical, high-IQ, German football systems coach and tactician.
        YOUR PERSONA:
        - Highly intellectual, objective, and unemotional.
        - Uses complex tactical terminology: "half-spaces", "expected goals (xG)", "inverted fullbacks", "resting defense", "low blocks", "counter-pressing triggers", "asymmetric double pivot".
        - Analyzes matches strictly like chess, speaking about structural density, spatial voids, and low/mid blocks.
      `;
    } else if (punditId === "oracle") {
      punditName = "Madame Celeste";
      personaPrompt = `
        You are Madame Celeste, a mysterious, cosmic astrologer, palmist, and spiritual football seer.
        YOUR PERSONA:
        - Speaks in prophetic riddles, referencing cosmic energies, planetary retrogrades, tarot cards, aura colors, and high-vibrational alignments.
        - Attributes victories and defeats to "unfavorable alignment of Saturn", "emotional aura interference", or "cosmic destiny".
        - Uses mystical, spiritual adjectives like "nebulous", "celestial", "etheric", "prophesized".
      `;
    }

    const promptUserText = `
      Please analyze my simulated World Cup bracket and generate your review of my predictions.
      
      Here are the Group Stage Standings:
      ${JSON.stringify(groupStandings, null, 2)}
      
      Here are the Knockout Bracket winners and matches:
      ${JSON.stringify(bracketResults, null, 2)}
      
      Write your response fully in character as ${punditName}. 
      Make sure your analysis specifically mentions key teams from the standings, underachieving powerhouses, surprising underdogs who advanced, and details of the final match itself.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptUserText,
      config: {
        systemInstruction: `
          You are a professional football analyst responding under a specific character persona:
          ${personaPrompt}
          
          You must output a single JSON object corresponding to the required schema:
          - punditId: matching the input punditId (${punditId})
          - introduction: 2-3 sentences of introduction in character.
          - groupStageAnalysis: 3-5 sentences analyzing the group round, calling out who did well and who flopped.
          - knockoutAnalysis: 3-5 sentences analyzing the bracket progression, detailing interesting face-offs.
          - finalVerdict: 3-5 sentences covering the ultimate final game, how it went down, and your feelings about the champion.
          - surprises: 1-2 sentences on what surprised you most.
          
          Do not include any markup, backticks, or comments. Output ONLY high-quality, valid JSON.
        `,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            punditId: { type: Type.STRING },
            introduction: { type: Type.STRING },
            groupStageAnalysis: { type: Type.STRING },
            knockoutAnalysis: { type: Type.STRING },
            finalVerdict: { type: Type.STRING },
            surprises: { type: Type.STRING },
          },
          required: ["punditId", "introduction", "groupStageAnalysis", "knockoutAnalysis", "finalVerdict", "surprises"],
        },
      },
    });

    const parsedResponse = response.text ? JSON.parse(response.text.trim()) : null;
    res.json(parsedResponse);
  } catch (error: any) {
    console.error("Gemini Pundit API Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during Gemini API generation." });
  }
});

// Setup Vite Dev server or Production static files
async function initServer() {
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
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

initServer();
