import { GoogleGenAI } from "@google/genai";

const directKey = process.env.GEMINI_API_KEY;
const integrationKey = process.env.AI_INTEGRATIONS_GEMINI_API_KEY;
const integrationBaseUrl = process.env.AI_INTEGRATIONS_GEMINI_BASE_URL;

const apiKey = directKey ?? integrationKey;

if (!apiKey) {
  throw new Error(
    "No Gemini API key found. Set GEMINI_API_KEY or provision the Gemini AI integration.",
  );
}

const useIntegration = !directKey && integrationKey && integrationBaseUrl;

export const ai = new GoogleGenAI({
  apiKey,
  ...(useIntegration
    ? { httpOptions: { apiVersion: "", baseUrl: integrationBaseUrl } }
    : {}),
});
