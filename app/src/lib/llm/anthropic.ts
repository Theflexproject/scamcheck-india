/**
 * Anthropic adapter (Messages API) implemented over fetch — no SDK.
 *
 * Anthropic has no native JSON mode; the AI prompt instructs JSON-only output
 * and the caller strips any code fences before parsing.
 */
import type { LLMClient, LLMGenerateOptions } from "./types";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export function createAnthropicClient(model: string): LLMClient {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  return {
    provider: "anthropic",
    model,
    async generate({ system, user, temperature = 0, maxTokens = 1500 }: LLMGenerateOptions) {
      if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set.");

      const res = await fetch(ANTHROPIC_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Anthropic API ${res.status}: ${body.slice(0, 500)}`);
      }

      const data = (await res.json()) as { content?: { type: string; text?: string }[] };
      const text = data.content?.find((c) => c.type === "text")?.text;
      if (!text) throw new Error("Anthropic returned no content.");
      return text;
    },
  };
}
