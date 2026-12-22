import { GoogleGenAI } from '@google/genai';

export function client() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

export const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

