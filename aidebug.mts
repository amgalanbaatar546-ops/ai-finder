/* Temporary: captures the raw Gemini payload for a product photo. Deleted after the run. */
import { readFileSync } from "node:fs";

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)="(.*)"$/.exec(line);
  if (m?.[1] && !process.env[m[1]]) process.env[m[1]] = m[2];
}
process.env.LOG_LEVEL = "error";

const { GeminiVisionProvider } = await import("./src/providers/ai/gemini.provider.js");

const original = globalThis.fetch;
globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
  const response = await original(...args);
  const clone = response.clone();
  const body = (await clone.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
    promptFeedback?: unknown;
    usageMetadata?: unknown;
  };
  console.log("finishReason:", body.candidates?.[0]?.finishReason);
  console.log("promptFeedback:", JSON.stringify(body.promptFeedback));
  console.log("usage:", JSON.stringify(body.usageMetadata));
  console.log("RAW PAYLOAD:");
  console.log(body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(""));
  return response;
};

const provider = new GeminiVisionProvider({
  apiKey: process.env.GEMINI_API_KEY ?? "",
  model: process.env.GEMINI_VISION_MODEL ?? "gemini-3.1-flash-lite",
  maxAttempts: 1,
});

const image = {
  base64: readFileSync(`${process.env.TEMP}/iphone.jpg`).toString("base64"),
  mimeType: "image/jpeg" as const,
};

try {
  const { identity } = await provider.analyseImage(image, { hint: "iphone 17" });
  console.log("\nPARSED OK:", identity.name, "|", identity.brand, "|", identity.confidence);
} catch (error) {
  console.log("\nTHREW:", error instanceof Error ? `${error.name}: ${error.message}` : error);
}
