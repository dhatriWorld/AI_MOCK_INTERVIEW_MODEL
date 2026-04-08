import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

// Force a fresh read of the .env file just in case the node process
// didn't restart properly when the file was modified earlier.
dotenv.config({ path: '.env', override: true });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


// Primary model with fallback options. The @google/genai SDK v1.x requires the "models/" prefix
// for newer preview models to correctly route the request in the v1beta API.
const MODELS = [
  "models/gemini-2.5-flash",
  "models/gemini-2.0-flash-lite-preview-02-05", // Higher rate-limit fallback
  "models/gemini-2.0-flash",
  "models/gemini-1.5-flash",
  "models/gemini-1.5-pro",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const generateContent = async (prompt, retries = 2) => {
  let lastError;


  for (const model of MODELS) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
        });

        if (response.text) {
          if (model !== MODELS[0]) {
            console.log(`Gemini: Using fallback model "${model}"`);
          }
          return response.text;
        }
        throw new Error("Gemini returned an empty response");
      } catch (error) {
        lastError = error;
        const status = error.status || error.code || 500;
        const message = error.message || String(error);

        // Rate-limited or quota exceeded (429)
        if (status === 429) {
          if (attempt < retries) {
            const wait = (attempt + 1) * 3000; // 3s, 6s
            console.warn(`Gemini rate-limited on "${model}", retrying in ${wait / 1000}s...`);
            await sleep(wait);
            continue;
          } else {
            console.warn(`Gemini quota exceeded on "${model}", trying next model...`);
            break; // Move to next model
          }
        }

        // Model not found or permission error — try next model
        if (status === 404 || status === 400 || status === 403 || message.includes("not found")) {
          console.warn(`Gemini model "${model}" unavailable (${status}), trying next...`);
          break; // Move to next model
        }

        // For other errors on this model, just move to next model
        console.error(`Gemini Error on "${model}" (attempt ${attempt + 1}):`, message);
        break; 
      }
    }
  }

  console.error("All Gemini models failed. Last error:", lastError?.message);
  
  // Provide a friendly error message if it's a quota issue across the board
  if (lastError?.status === 429) {
    throw new Error("The AI service quota has been exceeded. Please try again later or upgrade your API plan.");
  }
  
  throw new Error(`The AI service is currently unavailable. details: ${lastError?.status || '?'} - ${lastError?.message || 'unknown'}`);
};

export { generateContent };

