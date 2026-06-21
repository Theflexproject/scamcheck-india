/**
 * LLM provider selection. Chosen entirely by env so switching vendors is a
 * one-line change:
 *   LLM_PROVIDER=openai|anthropic
 *   LLM_MODEL=<model id for that provider>
 *   OPENAI_API_KEY / ANTHROPIC_API_KEY
 *
 * We currently run OpenAI; moving to Claude later = set LLM_PROVIDER=anthropic
 * + LLM_MODEL=claude-opus-4-8 (no code change).
 */
import type { LLMClient, LLMProvider } from "./types";
import { createOpenAIClient } from "./openai";
import { createAnthropicClient } from "./anthropic";

/** Sensible per-provider defaults if LLM_MODEL is unset. */
const DEFAULT_MODEL: Record<LLMProvider, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-opus-4-8",
};

export function getLLMClient(): LLMClient {
  const provider = (process.env.LLM_PROVIDER ?? "openai").trim() as LLMProvider;
  // Tolerate inline comments / whitespace in .env values.
  const model = (process.env.LLM_MODEL?.split("#")[0].trim() || DEFAULT_MODEL[provider]) as string;

  switch (provider) {
    case "openai":
      return createOpenAIClient(model);
    case "anthropic":
      return createAnthropicClient(model);
    default:
      throw new Error(`Unknown LLM_PROVIDER "${provider}". Use "openai" or "anthropic".`);
  }
}
