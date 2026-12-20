import { z } from "zod";
import { env } from "../../config/env";
import { AppError } from "../../shared/errors/app-error";

/**
 * Translates training chats for the admin panel with Cloudflare Workers AI
 * (m2m100 by default). Text goes line by line so list markers, line breaks and
 * long AI replies survive a model that is built for single sentences.
 */

export type TranslationConfig = { accountId: string; apiToken: string; model: string };

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

type TranslateOptions = { sourceLang: string; targetLang: string };

type TranslateDeps = { config: TranslationConfig; fetch?: FetchLike };

const MAX_CHUNK_LENGTH = 500;
const MAX_CONCURRENT_REQUESTS = 4;
const REQUEST_TIMEOUT_MS = 20_000;
const LIST_MARKER = /^\s*(?:[-*•]|\d+[.)])\s+/;
const SENTENCE_END = /(?<=[.!?…。！？])\s+/;

const cloudflareResponseSchema = z.object({
  success: z.boolean(),
  result: z.object({ translated_text: z.string() }).nullish(),
});

/** App language codes such as `es-419` or `pt-BR` reduced to the ISO 639-1 code the model takes. */
export const toTranslationLanguage = (code: string) => code.trim().toLowerCase().split(/[-_]/)[0] || "en";

export const translationConfigFromEnv = (): TranslationConfig | null => {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID ?? env.R2_ACCOUNT_ID;
  const apiToken = env.CLOUDFLARE_AI_API_TOKEN;
  return accountId && apiToken ? { accountId, apiToken, model: env.CLOUDFLARE_TRANSLATION_MODEL } : null;
};

/** Cuts a line into pieces of at most MAX_CHUNK_LENGTH, preferring sentence ends, then spaces. */
export const chunkLine = (line: string): string[] => {
  if (line.length <= MAX_CHUNK_LENGTH) return [line];

  const chunks: string[] = [];
  let current = "";
  const push = (piece: string) => {
    if (!current) current = piece;
    else if (current.length + 1 + piece.length <= MAX_CHUNK_LENGTH) current = `${current} ${piece}`;
    else {
      chunks.push(current);
      current = piece;
    }
  };

  for (const sentence of line.split(SENTENCE_END)) {
    if (sentence.length <= MAX_CHUNK_LENGTH) {
      push(sentence);
      continue;
    }
    for (const word of sentence.split(/\s+/)) {
      // A single unbroken run longer than the limit is cut hard.
      for (let start = 0; start < word.length; start += MAX_CHUNK_LENGTH) {
        push(word.slice(start, start + MAX_CHUNK_LENGTH));
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
};

const createLimiter = (limit: number) => {
  let active = 0;
  const queue: (() => void)[] = [];
  // A finished task hands its slot straight to the next waiter, so the limit is never overshot.
  const release = () => {
    const resume = queue.shift();
    if (resume) resume();
    else active -= 1;
  };
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active < limit) active += 1;
    else await new Promise<void>((resolve) => queue.push(resolve));
    try {
      return await task();
    } finally {
      release();
    }
  };
};

const requestTranslation = async (text: string, options: TranslateOptions, { config, fetch: fetchImpl = fetch }: TranslateDeps) => {
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(config.accountId)}/ai/run/${config.model}`;
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text, source_lang: options.sourceLang, target_lang: options.targetLang }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("[translation] Workers AI request failed", error);
    throw new AppError("The translation service could not be reached.", 502, undefined, "TRANSLATION_FAILED");
  }

  if (response.status === 429) {
    throw new AppError("The daily translation quota is used up. Try again later.", 429, undefined, "TRANSLATION_RATE_LIMITED");
  }

  const parsed = cloudflareResponseSchema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !parsed.success || !parsed.data.success || !parsed.data.result) {
    console.error(`[translation] Workers AI answered ${response.status}`, parsed.success ? parsed.data : parsed.error.issues);
    throw new AppError("The translation service could not translate this text.", 502, undefined, "TRANSLATION_FAILED");
  }
  return parsed.data.result.translated_text.trim();
};

/** Translates each text, keeping its line structure and list markers. Same-language input comes back untouched. */
export const translateTexts = async (texts: string[], options: TranslateOptions, deps: TranslateDeps): Promise<string[]> => {
  const sourceLang = toTranslationLanguage(options.sourceLang);
  const targetLang = toTranslationLanguage(options.targetLang);
  if (sourceLang === targetLang) return texts;

  const limit = createLimiter(MAX_CONCURRENT_REQUESTS);
  const translateLine = async (line: string) => {
    if (!line.trim()) return line;
    const marker = line.match(LIST_MARKER)?.[0] ?? "";
    const pieces = await Promise.all(
      chunkLine(line.slice(marker.length).trim()).map((chunk) =>
        limit(() => requestTranslation(chunk, { sourceLang, targetLang }, deps))
      )
    );
    return marker + pieces.join(" ");
  };

  return Promise.all(texts.map(async (text) => (await Promise.all(text.split("\n").map(translateLine))).join("\n")));
};
