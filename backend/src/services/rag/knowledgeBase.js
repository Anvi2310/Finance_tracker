/**
 * Ingestion + retrieval.
 * Ingestion: load backend/knowledge/*.md → chunk → TF-IDF index (+ optional Gemini embeddings).
 * Retrieval: hybrid score = keyword (TF-IDF cosine) blended with dense cosine when embeddings exist.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chunkMarkdown } from './chunker.js';
import { TextIndex } from './textIndex.js';
import { embed } from './llm.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KNOWLEDGE_DIR = process.env.RAG_KNOWLEDGE_DIR || path.join(__dirname, '../../../knowledge');
const MIN_SCORE = 0.08;

let state = null;

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

export async function buildKnowledgeBase() {
  const files = fs.existsSync(KNOWLEDGE_DIR)
    ? fs.readdirSync(KNOWLEDGE_DIR).filter(f => f.endsWith('.md')).sort()
    : [];
  const chunks = files.flatMap(f => chunkMarkdown(fs.readFileSync(path.join(KNOWLEDGE_DIR, f), 'utf8'), f));
  const index = new TextIndex().build(chunks);

  let vectors = null;
  try {
    vectors = chunks.length ? await embed(chunks.map(c => `${c.title} — ${c.section}\n${c.text}`)) : null;
  } catch (err) {
    console.warn(`[rag] dense embeddings unavailable, using keyword retrieval only (${err.message})`);
  }

  state = { files, chunks, index, vectors, builtAt: new Date().toISOString() };
  console.log(`   RAG index:      ${chunks.length} chunks from ${files.length} files (${vectors ? 'hybrid' : 'keyword'})`);
  return state;
}

export async function retrieve(query, k = 4) {
  if (!state) await buildKnowledgeBase();
  const { chunks, index, vectors } = state;
  if (!chunks.length) return [];

  const keyword = new Map(index.search(query, chunks.length).map(r => [r.chunk.id, r.score]));
  let dense = null;
  if (vectors) {
    try {
      const [qv] = await embed([query], 'RETRIEVAL_QUERY');
      dense = new Map(chunks.map((c, i) => [c.id, cosine(qv, vectors[i])]));
    } catch { dense = null; }
  }

  return chunks
    .map(chunk => {
      const kw = keyword.get(chunk.id) || 0;
      const score = dense ? 0.4 * kw + 0.6 * Math.max(0, dense.get(chunk.id)) : kw;
      return { chunk, score };
    })
    .filter(r => r.score >= (dense ? 0.35 : MIN_SCORE))
    .sort((a, b) => b.score - a.score)
    .filter((r, _, all) => r.score >= all[0].score * 0.4) // drop weak tail matches
    .slice(0, k);
}

export function knowledgeStatus() {
  if (!state) return { ready: false };
  return {
    ready: true,
    files: state.files,
    chunks: state.chunks.length,
    retrieval: state.vectors ? 'hybrid (keyword + embeddings)' : 'keyword (TF-IDF)',
    builtAt: state.builtAt
  };
}
