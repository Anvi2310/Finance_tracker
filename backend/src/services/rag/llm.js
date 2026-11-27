/**
 * Thin LLM + embedding clients (Gemini or Groq) using Node's built-in fetch.
 * Every call has a timeout; callers fall back to offline behaviour on failure.
 */
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 25000);

async function postJson(url, body, headers) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.json())?.error?.message || ''; } catch { /* ignore */ }
      const err = new Error(`LLM HTTP ${res.status}${detail ? ': ' + detail.slice(0, 140) : ''}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}


/* ---- Gemini model discovery ------------------------------------------------
 * Google retires model names regularly, so unless GEMINI_MODEL / GEMINI_EMBED_MODEL
 * is set we ask the API which models this key can use and rank them. */
let modelList = null;
async function listGeminiModels() {
  if (modelList) return modelList;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${GEMINI_BASE}?pageSize=200`, {
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY }, signal: controller.signal
    });
    if (!res.ok) throw new Error(`ListModels HTTP ${res.status}`);
    modelList = (await res.json()).models || [];
    return modelList;
  } finally {
    clearTimeout(timer);
  }
}

const versionOf = name => Number((name.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);

async function chatModelCandidates() {
  if (process.env.GEMINI_MODEL) return [process.env.GEMINI_MODEL];
  const models = (await listGeminiModels())
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    // stable text models only: skip lite/image/audio/live/preview/experimental variants
    .filter(n => /^gemini-[\d.]+-flash(-lite)?$/.test(n));
  // Fast, cheap 'lite' models first (best for short, grounded answers on a free server), newest first.
  const rank = n => versionOf(n) * 10 + (n.endsWith('-lite') ? 100 : 0);
  return models.sort((a, b) => rank(b) - rank(a)).slice(0, 3);
}

async function embedModelCandidates() {
  if (process.env.GEMINI_EMBED_MODEL) return [process.env.GEMINI_EMBED_MODEL];
  const models = (await listGeminiModels())
    .filter(m => (m.supportedGenerationMethods || []).some(x => x === 'embedContent' || x === 'batchEmbedContents'))
    .map(m => ({ name: m.name.replace(/^models\//, ''), batch: (m.supportedGenerationMethods || []).includes('batchEmbedContents') }))
    .filter(m => /embedding/.test(m.name) && !/preview|exp/.test(m.name));
  // prefer the established 001 model, then the newest
  return models.sort((a, b) => (/-001$/.test(b.name) ? 1 : 0) - (/-001$/.test(a.name) ? 1 : 0)).slice(0, 3);
}

let workingChatModel = null;
let workingEmbedModel = null;

export function activeProvider() {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.GROQ_API_KEY) return 'groq';
  return null;
}

/** Chat completion. messages = [{ role: 'user' | 'assistant', content }] */
export async function generate(system, messages) {
  const provider = activeProvider();
  if (provider === 'gemini') {
    const candidates = workingChatModel ? [workingChatModel] : await chatModelCandidates();
    if (!candidates.length) throw new Error('No Gemini text model available for this key');
    let lastErr;
    for (const model of candidates) {
      try {
        const data = await postJson(`${GEMINI_BASE}/${model}:generateContent`, {
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
          generationConfig: { temperature: 0.3, maxOutputTokens: 1500 }
        }, { 'x-goog-api-key': process.env.GEMINI_API_KEY });
        const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
        if (!text) throw new Error('Empty LLM response');
        if (workingChatModel !== model) console.log(`[rag] using Gemini model ${model}`);
        workingChatModel = model;
        return { text, provider, model };
      } catch (err) {
        lastErr = err;
        console.warn(`[rag] Gemini model ${model} failed: ${err.message}`);
        if (workingChatModel === model) workingChatModel = null; // re-discover next time
      }
    }
    throw lastErr;
  }
  if (provider === 'groq') {
    const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
    const data = await postJson('https://api.groq.com/openai/v1/chat/completions', {
      model,
      temperature: 0.3,
      max_tokens: 700,
      messages: [{ role: 'system', content: system }, ...messages]
    }, { Authorization: `Bearer ${process.env.GROQ_API_KEY}` });
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('Empty LLM response');
    return { text, provider, model };
  }
  throw new Error('No LLM provider configured');
}

/** Dense embeddings (Gemini only). Returns null when unavailable. */
export async function embed(texts, taskType = 'RETRIEVAL_DOCUMENT') {
  if (!process.env.GEMINI_API_KEY || process.env.RAG_DENSE === 'off') return null;
  const headers = { 'x-goog-api-key': process.env.GEMINI_API_KEY };
  const raw = workingEmbedModel ? [workingEmbedModel] : await embedModelCandidates();
  const candidates = raw.map(c => (typeof c === 'string' ? { name: c, batch: true } : c));
  if (!candidates.length) throw new Error('No Gemini embedding model available for this key');
  let lastErr;
  for (const { name, batch } of candidates) {
    try {
      let vectors;
      if (batch) {
        const data = await postJson(`${GEMINI_BASE}/${name}:batchEmbedContents`, {
          requests: texts.map(text => ({ model: `models/${name}`, content: { parts: [{ text }] }, taskType }))
        }, headers);
        vectors = data?.embeddings?.map(e => e.values);
      } else {
        vectors = [];
        for (const text of texts) {
          const data = await postJson(`${GEMINI_BASE}/${name}:embedContent`, { content: { parts: [{ text }] }, taskType }, headers);
          vectors.push(data?.embedding?.values);
        }
      }
      if (!vectors || vectors.length !== texts.length || vectors.some(v => !v)) throw new Error('Bad embedding response');
      workingEmbedModel = { name, batch };
      return vectors;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}
