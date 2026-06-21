/**
 * OpenAI adapter (Chat Completions, JSON mode) implemented over fetch — no SDK.
 */
import type { LLMClient, LLMGenerateOptions } from "./types";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

export function createOpenAIClient(model: string): LLMClient {
  const apiKey = process.env.OPENAI_API_KEY;

  return {
    provider: "openai",
    model,
    async generate({ system, user, temperature = 0, maxTokens = 1500 }: LLMGenerateOptions) {
      if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");

      const res = await fetch(OPENAI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`OpenAI API ${res.status}: ${body.slice(0, 500)}`);
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new Error("OpenAI returned no content.");
      return text;
    },
  };
}
