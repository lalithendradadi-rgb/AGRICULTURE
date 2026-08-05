import { GoogleGenAI } from "@google/genai";
import type { Part } from "@google/genai";

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return new GoogleGenAI({ apiKey });
}

export async function generateJson<T>(prompt: string): Promise<T> {
  const response = await getClient().models.generateContent({
    model: "gemini-2.5-pro",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      maxOutputTokens: 8192,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  return JSON.parse(text) as T;
}

export async function generateJsonFromParts<T>(parts: Part[]): Promise<T> {
  const response = await getClient().models.generateContent({
    model: "gemini-2.5-pro",
    contents: [{ role: "user", parts }],
    config: {
      responseMimeType: "application/json",
      maxOutputTokens: 8192,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  return JSON.parse(text) as T;
}

export async function generateAssistantReply(
  message: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
): Promise<string> {
  const transcript = history
    .slice(-12)
    .map((entry) => `${entry.role === "assistant" ? "Agronomy assistant" : "Grower"}: ${entry.content}`)
    .join("\n");

  const response = await getClient().models.generateContent({
    model: "gemini-2.5-flash",
    contents: `${transcript}\nGrower: ${message}\nAgronomy assistant:`,
    config: {
      systemInstruction:
        "You are a practical, safety-conscious agronomist helping a grower. Give concise field-ready guidance, explain uncertainty, ask for missing context when needed, and never claim a diagnosis is certain from limited information.",
      maxOutputTokens: 8192,
    },
  });

  return response.text?.trim() || "I could not generate a response right now. Please try again.";
}