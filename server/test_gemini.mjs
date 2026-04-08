import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { writeFileSync } from 'fs';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Test with proper "models/" prefix format
const modelsToTest = [
  'models/gemini-2.0-flash-lite',
  'models/gemini-2.0-flash',
  'models/gemini-1.5-flash',
  'models/gemini-2.5-flash',
  // Also test without prefix
  'gemini-2.0-flash-lite',
];

const results = [];

for (const model of modelsToTest) {
  try {
    const response = await ai.models.generateContent({
      model,
      contents: 'Say hello',
    });
    results.push(`PASS: ${model}`);
  } catch (e) {
    const code = e.status || e.code || '?';
    // Extract just the key error info
    const msg = e.message || '';
    const short = msg.length > 120 ? msg.substring(0, 120) : msg;
    results.push(`FAIL [${code}]: ${model} => ${short}`);
  }
}

writeFileSync('results2.txt', results.join('\n'), 'ascii');
console.log('written results2.txt');
