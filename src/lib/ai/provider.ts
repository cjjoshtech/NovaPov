/**
 * AI provider abstraction. The AI can only RETURN text/data for a human to review.
 * It has no access to publishing, approval or scheduling: those live in database functions that refuse AI accounts.
 * `mock` is the development provider (no network, no cost). A real provider is added only when keys exist in the dashboards.
 */
export type AiKind = "research" | "news_draft" | "source_discovery" | "draft" | "summary" | "image_prompt" | "social_copy" | "quality_check";
export type AiRequest = { kind: AiKind; topic: string; notes?: string };
export type AiResult = { content: Record<string, unknown>; tokensIn: number; tokensOut: number; costUsd: number; model: string };

export interface AiProvider { name: string; run(req: AiRequest): Promise<AiResult> }

export const mockProvider: AiProvider = {
  name: "mock",
  async run({ kind, topic, notes }) {
    const base = { note: "MOCK OUTPUT — generated locally for development. Not factual. Requires human review.", topic };
    const content: Record<string, unknown> =
      (kind === "draft" || kind === "news_draft") ? { ...base, title: `Draft: ${topic}`, summary: `Placeholder summary about ${topic}.`, body: `Placeholder body about ${topic}. ${notes ?? ""}`.trim() }
      : kind === "source_discovery" ? { ...base, suggestions: [{ title: `Search for primary sources on ${topic}`, url: null, why: "No URL is invented; a human must find and verify real sources." }] }
      : kind === "research" ? { ...base, questions: [`What is the latest on ${topic}?`, `Who is affected by ${topic}?`, `What do primary sources say about ${topic}?`] }
      : kind === "quality_check" ? { ...base, checks: ["Headline matches body", "Every claim has a source", "Names spelled consistently"] }
      : { ...base, text: `Placeholder ${kind} for ${topic}.` };
    const len = JSON.stringify(content).length;
    return { content, tokensIn: Math.ceil(topic.length / 4), tokensOut: Math.ceil(len / 4), costUsd: 0, model: "mock-1" };
  },
};

const SYSTEM = [
  "You are a research and drafting assistant for NovaPov, a news and explainer site (tagline: Understand the world. Faster.).",
  "Your output is a DRAFT that a human editor will check. You cannot publish.",
  "Rules: never invent facts, quotes, statistics, names, dates, or URLs. If you are not sure, say so in an `uncertain` list.",
  "You have no internet access, so say that what you write comes from general knowledge and must be verified against primary sources.",
  "Write plain, clear English. Return ONLY one JSON object, no markdown fences.",
].join(" ");

const SHAPES: Record<AiKind, string> = {
  research: '{"summary": string, "key_questions": string[], "what_to_verify": string[], "uncertain": string[]}',
  source_discovery: '{"source_types_to_check": [{"type": string, "why": string}], "search_queries": string[], "uncertain": string[]}',
  news_draft: '{"title": string, "summary": string (max 300 chars), "body": string (written in your own words, not copied; blank lines between paragraphs, ## for headings), "image_ideas": string[] (what photo or graphic would suit it), "uncertain": string[]}',
  draft: '{"title": string, "summary": string (max 300 chars), "body": string (use blank lines between paragraphs, ## for headings), "uncertain": string[]}',
  summary: '{"text": string, "uncertain": string[]}',
  image_prompt: '{"prompt": string, "alt_text": string, "notes": string}',
  social_copy: '{"x_post": string (max 270 chars), "whatsapp_message": string, "uncertain": string[]}',
  quality_check: '{"checks": [{"item": string, "ok": boolean, "note": string}], "uncertain": string[]}',
};

/** Real provider: Anthropic Messages API, called only on the server with a key the owner puts in Vercel. Never publishes. */
export const anthropicProvider = (apiKey: string, model: string): AiProvider => ({
  name: "anthropic",
  async run({ kind, topic, notes }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
          model,
          max_tokens: kind === "draft" ? 2500 : 1200,
          system: SYSTEM,
          messages: [{ role: "user", content: `Task: ${kind}\nTopic: ${topic}\n${notes ? `Notes: ${notes}\n` : ""}Return JSON shaped like: ${SHAPES[kind]}` }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`AI provider returned ${res.status}`);
      const data = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: { input_tokens?: number; output_tokens?: number } };
      const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("").trim();
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
      } catch {
        parsed = { text };
      }
      const content = { note: "AI-generated from general knowledge, with no web access. Unverified. A person must check every claim.", topic, ...parsed };
      // Cost is not computed: no price list is stored here, and a made-up figure would be misleading. Tokens are recorded.
      return { content, tokensIn: data.usage?.input_tokens ?? 0, tokensOut: data.usage?.output_tokens ?? 0, costUsd: 0, model };
    } finally {
      clearTimeout(timer);
    }
  },
});

const NEWS_SYSTEM = [
  "You are a news desk assistant for NovaPov (tagline: Understand the world. Faster.).",
  "You can search the web. Use it to find the most important, recent, well-reported stories on the topic and base your draft on what reputable outlets report.",
  "Write an ORIGINAL summary in your own words. Never copy sentences from sources. Never invent facts, quotes, numbers, names or dates. Attribute claims (for example: 'according to Reuters').",
  "Your output is a DRAFT that a human editor must check before anything is published.",
  "Return ONLY one JSON object, no markdown fences.",
].join(" ");

/** Gemini (Google AI Studio) provider. Key goes in Vercel as GEMINI_API_KEY. Returns drafts only. */
export const geminiProvider = (apiKey: string, model: string): AiProvider => ({
  name: "gemini",
  async run({ kind, topic, notes }) {
    const grounded = kind === "news_draft";
    const prompt = `Task: ${kind}\nTopic: ${topic}\n${notes ? `Notes: ${notes}\n` : ""}Return JSON shaped like: ${SHAPES[kind]}`;
    const models = [...new Set([model, "gemini-2.5-flash", ...(await discoverGeminiModels(apiKey))])].slice(0, 6);
    let lastStatus = 0;
    let lastMsg = "";
    const attempts = models.map((m) => ({ m, g: grounded }));
    for (const { m, g } of attempts) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 55000);
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: grounded ? NEWS_SYSTEM : SYSTEM }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            ...(g ? { tools: [{ google_search: {} }] } : {}),
            generationConfig: { maxOutputTokens: kind === "draft" || grounded ? 3000 : 1200, ...(g ? {} : { responseMimeType: "application/json" }) },
          }),
          signal: controller.signal,
        });
        lastStatus = res.status;
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          try { lastMsg = (JSON.parse(body) as { error?: { message?: string } }).error?.message ?? body; } catch { lastMsg = body; }
          lastMsg = lastMsg.slice(0, 160);
          if (res.status === 404 || res.status === 400 || res.status === 429 || res.status === 403) continue; // model not available to this key: try the next one
          throw new Error(`AI provider returned ${res.status}: ${lastMsg}`);
        }
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] }; groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] } }[];
          usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
        };
        const text = (data.candidates?.[0]?.content?.parts ?? []).map((x) => x.text ?? "").join("").trim();
        let parsed: Record<string, unknown>;
        try {
          const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "");
          const from = cleaned.indexOf("{");
          const to = cleaned.lastIndexOf("}");
          parsed = JSON.parse(from >= 0 && to > from ? cleaned.slice(from, to + 1) : cleaned);
        } catch {
          parsed = { text };
        }
        const sources = (data.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
          .map((c) => ({ title: c.web?.title ?? "", url: c.web?.uri ?? "" }))
          .filter((c) => c.url);
        const note = g
          ? "AI-written from a live web search. Sources are listed below. A person must read the sources and check every claim before publishing."
          : "AI-generated from general knowledge, with no web access. Unverified. A person must check every claim.";
        const content = { note, topic, ...parsed, ...(g ? { sources } : {}) };
        return { content, tokensIn: data.usageMetadata?.promptTokenCount ?? 0, tokensOut: data.usageMetadata?.candidatesTokenCount ?? 0, costUsd: 0, model: m };
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error(`AI provider returned ${lastStatus}: ${lastMsg} (tried ${attempts.map((a) => a.m + (a.g ? "+search" : "")).join(", ")})`);
  },
});

let modelCache: { at: number; names: string[] } | null = null;
/** Ask Google which models this key can use, newest "flash" first, so a retired model name never breaks the AI. */
async function discoverGeminiModels(apiKey: string): Promise<string[]> {
  if (modelCache && Date.now() - modelCache.at < 3600_000) return modelCache.names;
  try {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": apiKey }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = (await res.json()) as { models?: { name?: string; supportedGenerationMethods?: string[] }[] };
    const score = (n: string) => (n.match(/\d+(?:\.\d+)?/)?.[0] ? parseFloat(n.match(/\d+(?:\.\d+)?/)![0]) : 0);
    const names = (data.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => (m.name ?? "").replace(/^models\//, ""))
      .filter((n) => /^gemini-[\d.]+-flash$/.test(n) || /^gemini-[\d.]+-flash-latest$/.test(n) || n === "gemini-flash-latest")
      .sort((a, b) => score(b) - score(a));
    modelCache = { at: Date.now(), names };
    return names;
  } catch {
    return [];
  }
}

export function getProvider(): AiProvider {
  const g = process.env.GEMINI_API_KEY;
  if (g) return geminiProvider(g, process.env.NOVAPOV_AI_MODEL || "gemini-2.5-flash");
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) return anthropicProvider(key, process.env.NOVAPOV_AI_MODEL || "claude-sonnet-5-5");
  return mockProvider;
}

export const aiIsLive = () => Boolean(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);
