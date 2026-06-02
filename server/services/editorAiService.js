const sanitizeText = (value = "") =>
  String(value || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .trim();

const maxLen = (value = "", limit = 4000) => sanitizeText(value).slice(0, limit);

class AiProviderError extends Error {
  constructor(provider, statusCode, details = "") {
    super(`${provider} ${statusCode}${details ? `: ${details}` : ""}`);
    this.provider = provider;
    this.statusCode = statusCode;
  }
}

const readErrorBody = async (res) => {
  try {
    return sanitizeText(await res.text()).slice(0, 240);
  } catch {
    return "";
  }
};

const PROVIDERS = [
  {
    name: "gemini",
    enabled: () => !!process.env.GEMINI_API_KEY,
    call: async (messages, model) => {
      const baseUrl = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/models";
      const m = model || "gemini-2.0-flash";
      const url = `${baseUrl}/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
      const systemMsg = messages.find((m) => m.role === "system")?.content || "";
      const userMsg = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n");
      const body = {
        contents: [{ role: "user", parts: [{ text: `${systemMsg}\n\n${userMsg}` }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 2000 },
      };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new AiProviderError("Gemini", res.status, await readErrorBody(res));
      const json = await res.json();
      return json?.candidates?.[0]?.content?.parts?.[0]?.text || null;
    },
  },
  {
    name: "groq",
    enabled: () => !!process.env.GROQ_API_KEY,
    call: async (messages, model) => {
      const url = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1/chat/completions";
      const m = model || "llama-3.1-8b-instant";
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({ model: m, messages, temperature: 0.6, max_tokens: 2000 }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new AiProviderError("Groq", res.status, await readErrorBody(res));
      const json = await res.json();
      return json?.choices?.[0]?.message?.content || null;
    },
  },
  {
    name: "openrouter",
    enabled: () => !!process.env.OPENROUTER_API_KEY,
    // Support multiple keys if they are comma separated
    getKeys: () => (process.env.OPENROUTER_API_KEY || "").split(",").map(k => k.trim()).filter(Boolean),
    call: async (messages, model) => {
      const url = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1/chat/completions";
      const m = model || "meta-llama/llama-3.2-3b-instruct:free";
      const keys = (process.env.OPENROUTER_API_KEY || "").split(",").map(k => k.trim()).filter(Boolean);
      let currentKeyIndex = 0;

      const fetchWithRetry = async (retries = 3, delay = 2000) => {
        const apiKey = keys[currentKeyIndex];
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost",
            "X-Title": process.env.OPENROUTER_SITE_NAME || "news-online",
          },
          body: JSON.stringify({ model: m, messages, temperature: 0.6, max_tokens: 2000 }),
          signal: AbortSignal.timeout(15000),
        });

        if (res.status === 429) {
          if (keys.length > 1) {
            currentKeyIndex = (currentKeyIndex + 1) % keys.length;
            console.warn(`OpenRouter 429: Rate limited, rotating key...`);
            return fetchWithRetry(retries, delay); // Retry immediately with new key
          } else if (retries > 0) {
            console.warn(`OpenRouter 429: Rate limited, retrying in ${delay}ms... (Retries left: ${retries})`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return fetchWithRetry(retries - 1, delay * 2);
          }
        }

        if (!res.ok) throw new AiProviderError("OpenRouter", res.status, await readErrorBody(res));
        return res;
      };

      const res = await fetchWithRetry();
      const json = await res.json();
      return json?.choices?.[0]?.message?.content || null;
    },
  },
];

async function tryProviders(task, payload) {
  const systemPrompt = buildSystemPrompt(task, payload);
  const userMessage = buildUserMessage(task, payload);
  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];

  // Randomize provider order slightly to distribute load, or keep fixed as preference
  const shuffledProviders = [...PROVIDERS].sort(() => Math.random() - 0.5);

  for (const provider of shuffledProviders) {
    if (!provider.enabled()) continue;
    try {
      const content = await provider.call(messages);
      if (content) {
        const parsed = parseAiResult(task, content);
        if (parsed) return { source: "provider", provider: provider.name, result: parsed };
      }
    } catch (e) {
      console.warn(`[AI] ${provider.name} failed for ${task}:`, e.message);
    }
  }
  return null;
}

function buildSystemPrompt(task, _payload) {
  switch (task) {
    case "generate":
      return "You are an experienced news editor. Write a well-structured, balanced news article draft in HTML paragraph format. Use <p> tags. Keep it factual, clear, and suitable for a general audience. Output only the HTML content, no markdown, no extra commentary.";
    case "summarize":
      return "You are an editor creating a concise news summary. Summarize the key facts from the text in 2-3 sentences. Output only the summary text, no markdown.";
    case "rewrite":
      return "You are a news editor. Rewrite the given text in the specified tone. Maintain factual accuracy. Output only the rewritten text, no markdown.";
    case "grammar":
      return "You are a copy editor. Correct grammar, spelling, and punctuation errors. Return valid JSON with keys: correctedText (string) and suggestions (array of strings).";
    case "seo":
      return "You are an SEO specialist for a news website. Generate SEO metadata. Return valid JSON with keys: metaTitle (max 60 chars), metaDescription (max 160 chars), focusKeyword, keywords (array), ogTitle (max 60 chars), ogDescription (max 160 chars).";
    default:
      return "You are a helpful news assistant. Output only the requested content in plain text.";
  }
}

function buildUserMessage(task, payload) {
  switch (task) {
    case "generate":
      return `Write a news article about:\n\n${maxLen(payload.prompt, 1200)}`;
    case "summarize":
      return `Summarize this:\n\n${maxLen(payload.text, 6000)}`;
    case "rewrite":
      return `Rewrite this in a ${maxLen(payload.tone || "neutral", 40)} tone:\n\n${maxLen(payload.text, 6000)}`;
    case "grammar":
      return `Check grammar:\n\n${maxLen(payload.text, 6000)}`;
    case "seo":
      return `Generate SEO metadata for article titled: "${maxLen(payload.title, 220)}"\nCategory: ${maxLen(payload.category || "", 60)}`;
    default:
      return maxLen(payload.text || payload.prompt || "", 6000);
  }
}

function parseAiResult(task, content) {
  if (!content) return null;
  const trimmed = content.trim();

  switch (task) {
    case "generate":
      return { text: trimmed };
    case "summarize":
      return { summary: trimmed };
    case "rewrite":
      return { rewritten: trimmed };
    case "grammar": {
      try {
        const parsed = JSON.parse(trimmed);
        return {
          correctedText: parsed.correctedText || trimmed,
          suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        };
      } catch {
        return { correctedText: trimmed, suggestions: [] };
      }
    }
    case "seo": {
      try {
        const parsed = JSON.parse(trimmed);
        return {
          title: parsed.metaTitle || parsed.title || "",
          metaTitle: parsed.metaTitle || parsed.title || "",
          metaDescription: parsed.metaDescription || parsed.description || "",
          description: parsed.metaDescription || parsed.description || "",
          focusKeyword: parsed.focusKeyword || "",
          keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
          ogTitle: parsed.ogTitle || parsed.metaTitle || "",
          ogDescription: parsed.ogDescription || parsed.metaDescription || "",
        };
      } catch {
        return { metaTitle: trimmed.slice(0, 60), metaDescription: trimmed.slice(0, 160) };
      }
    }
    default:
      return { text: trimmed };
  }
}

const trimWords = (text = "", maxWords = 60) => {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return String(text || "").trim();
  return `${words.slice(0, maxWords).join(" ")}...`;
};

const grammarHeuristic = (text = "") => {
  const fixes = [];
  const cleaned = String(text || "");
  if (!cleaned.trim()) return { correctedText: "", suggestions: fixes };
  if (/\s{2,}/.test(cleaned)) fixes.push("Removed repeated spaces.");
  if (/[^.!?]\s*$/.test(cleaned)) fixes.push("Added sentence ending punctuation.");
  if (/ i /.test(` ${cleaned} `)) fixes.push("Capitalized standalone 'I'.");
  let corrected = cleaned.replace(/\s{2,}/g, " ").replace(/\si\s/g, " I ");
  if (/[^.!?]\s*$/.test(corrected)) corrected = `${corrected.trim()}.`;
  return { correctedText: corrected.trim(), suggestions: fixes };
};

const localFallback = ({ task, payload }) => {
  const source = String(payload?.text || payload?.content || payload?.title || "").trim();
  switch (task) {
    case "generate":
      return {
        text: source
          ? `<p>${source}</p><p>Add verified context, quotes, and supporting evidence.</p>`
          : "<p>Start with a clear lead paragraph, add verified facts, and close with context.</p>",
      };
    case "summarize":
      return { summary: trimWords(source, 45) };
    case "rewrite":
      return { rewritten: source ? `${source}\n\n(Edited for ${payload?.tone || "neutral"} tone.)` : "" };
    case "grammar":
      return grammarHeuristic(source);
    case "seo":
      return {
        title: String(payload?.title || payload?.metaTitle || "").trim(),
        metaTitle: trimWords(payload?.metaTitle || payload?.title || "Untitled Story", 10),
        metaDescription: trimWords(payload?.metaDescription || payload?.summary || source || "News update with verified editorial context.", 24),
        focusKeyword: String(payload?.focusKeyword || payload?.title || "").trim().split(/\s+/).slice(0, 4).join(" ").toLowerCase(),
      };
    default:
      return null;
  }
};

const normalizeResult = (task, result = {}, _payload = {}) => {
  if (task === "generate") return { text: maxLen(result?.text || "", 8000) };
  if (task === "summarize") return { summary: maxLen(result?.summary || "", 800) };
  if (task === "rewrite") return { rewritten: maxLen(result?.rewritten || "", 8000) };
  if (task === "grammar") {
    return {
      correctedText: maxLen(result?.correctedText || "", 8000),
      suggestions: Array.isArray(result?.suggestions) ? result.suggestions.map((item) => maxLen(item, 200)).slice(0, 20) : [],
    };
  }
  if (task === "seo") return normalizeSeoResult(result);
  return result;
};

function normalizeSeoResult(result = {}) {
  const arrayFields = ["keywords", "semanticKeywords", "searchPhrases", "aiGeneratedTags", "hashtags"];
  const normalized = {
    title: maxLen(result?.title || result?.metaTitle || "", 180),
    metaTitle: maxLen(result?.metaTitle || result?.title || "", 90),
    metaDescription: maxLen(result?.metaDescription || result?.description || "", 220),
    description: maxLen(result?.description || result?.metaDescription || "", 240),
    focusKeyword: maxLen(result?.focusKeyword || result?.focus_keyword || "", 80),
    slug: maxLen(result?.slug || "", 100).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, ""),
    ogTitle: maxLen(result?.ogTitle || result?.metaTitle || result?.title || "", 95),
    ogDescription: maxLen(result?.ogDescription || result?.metaDescription || result?.description || "", 220),
  };
  arrayFields.forEach((field) => {
    normalized[field] = Array.isArray(result?.[field])
      ? result[field].map((item) => maxLen(item, 120)).filter(Boolean)
      : [];
  });
  return normalized;
}

const runEditorAiTask = async ({ task, payload }) => {
  if (task === "seo" || task === "altText" || task === "schema") {
    const { generateAiSeoFields } = require("./imageSeoAi.service");
    const seoResult = await generateAiSeoFields({
      title: payload?.title || "",
      headline: payload?.headline || "",
      description: payload?.summary || payload?.description || "",
      caption: payload?.caption || "",
      body: payload?.text || payload?.body || payload?.content || "",
      content: payload?.body || payload?.text || payload?.content || "",
      excerpt: payload?.summary || "",
      subject: payload?.subject || payload?.category || "",
      category: payload?.category || "",
      subcategory: payload?.subcategory || "",
      intent: payload?.intent || "informational",
      audience: payload?.audience || "general",
      language: payload?.language || "en",
      publisher: payload?.publisher || "",
      organization: payload?.organization || "",
      keywords: payload?.keywords || [],
    });
    return { source: seoResult?.ai_source === "provider" ? "provider" : "fallback", result: normalizeResult("seo", seoResult) };
  }

  const providerResult = await tryProviders(task, payload);
  if (providerResult) {
    return { source: providerResult.source, result: normalizeResult(task, providerResult.result, payload) };
  }
  return { source: "fallback", result: normalizeResult(task, localFallback({ task, payload }), payload) };
};

module.exports = {
  runEditorAiTask,
};
