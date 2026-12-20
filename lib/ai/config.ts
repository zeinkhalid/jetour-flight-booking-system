export type AiConfig = {
  /** "anthropic" = Anthropic Messages API. "openai" = any OpenAI-compatible endpoint (Groq, Gemini, OpenRouter...). */
  provider: "anthropic" | "openai";
  apiKey: string;
  model: string;
  baseUrl: string;
  /** Hard daily ceiling, USD. */
  dailyBudgetUsd: number;
  /** USD per million tokens, used only to estimate spend. */
  priceInPerMTok: number;
  priceOutPerMTok: number;
  /** Where "talk to a human" points; null means it is not set up. */
  supportEmail: string | null;
};

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** Validates a plain email address with no query/fragment characters (safe inside mailto: links). */
export function parseSupportEmail(raw: string | undefined): string | null {
  const s = raw?.trim();
  return s && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(s) ? s : null;
}

function parseBaseUrl(raw: string | undefined, fallback: string): string | null {
  const candidate = (raw?.trim() || fallback).replace(/\/+$/, "");
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return candidate;
  } catch {
    return null;
  }
}

/**
 * Read at request time (never at import), so a missing variable can't break a build.
 * Returns null unless the key, model AND a positive budget are all set: no budget means no AI.
 */
export function readAiConfig(env: Record<string, string | undefined> = process.env): AiConfig | null {
  const apiKey = env.AI_API_KEY?.trim();
  const model = env.AI_MODEL?.trim();
  const dailyBudgetUsd = num(env.AI_DAILY_BUDGET?.trim(), 0);
  if (!apiKey || !model || dailyBudgetUsd <= 0) return null;
  const provider = env.AI_PROVIDER?.trim().toLowerCase() === "openai" ? "openai" : "anthropic";
  // An OpenAI-compatible provider has no sensible default endpoint: require it.
  if (provider === "openai" && !env.AI_BASE_URL?.trim()) return null;
  const baseUrl = parseBaseUrl(env.AI_BASE_URL, "https://api.anthropic.com");
  if (!baseUrl) return null;
  return {
    provider,
    apiKey,
    model,
    baseUrl,
    dailyBudgetUsd,
    // Deliberately conservative defaults so an unset price over-estimates spend.
    priceInPerMTok: num(env.AI_PRICE_IN_PER_MTOK?.trim(), 5),
    priceOutPerMTok: num(env.AI_PRICE_OUT_PER_MTOK?.trim(), 25),
    supportEmail: parseSupportEmail(env.SUPPORT_EMAIL),
  };
}
