/**
 * Provider-agnostic LLM interface.
 *
 * The rest of the app talks to `LLMClient` only — never to a vendor SDK directly.
 * Swapping OpenAI <-> Anthropic is a one-line env change (LLM_PROVIDER), no code
 * change. See `provider.ts` for selection and the adapters in this folder.
 */

export type LLMProvider = "openai" | "anthropic";

export interface LLMGenerateOptions {
  /** System instructions (the India scam-taxonomy prompt, etc.). */
  system: string;
  /** The user payload to analyze. */
  user: string;
  /** Sampling temperature. Default 0 for deterministic, audit-friendly output. */
  temperature?: number;
  /** Upper bound on output tokens. */
  maxTokens?: number;
}

export interface LLMClient {
  readonly provider: LLMProvider;
  readonly model: string;
  /**
   * Generate a single completion and return the raw text. Implementations push
   * the model toward strict JSON; callers are still responsible for parsing +
   * validating (see `checkers/ai.ts`).
   */
  generate(opts: LLMGenerateOptions): Promise<string>;
}
