/**
 * Lightweight TF-IDF vector index with cosine similarity.
 * Works fully offline, so retrieval never depends on an external API.
 */
const STOPWORDS = new Set(('a an and are as at be but by can do does for from has have how i if in into is it its ' +
  'me my of on or our should so than that the their them then there these they this to up was what when where ' +
  'which who why will with you your yours am im much many more most also about any all per each improve help get good tell know').split(' '));

export function tokenize(text) {
  return (text.toLowerCase().match(/[a-z0-9₹%]+/g) || [])
    .filter(t => !STOPWORDS.has(t) && t.length > 1)
    .map(t => (t.length > 4 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}

export class TextIndex {
  constructor() {
    this.docs = [];
    this.idf = new Map();
  }

  build(chunks) {
    const df = new Map();
    const tokenized = chunks.map(c => {
      // Section titles are repeated so they weigh a little more than body text.
      const tokens = tokenize(`${c.section} ${c.section} ${c.title} ${c.text}`);
      new Set(tokens).forEach(t => df.set(t, (df.get(t) || 0) + 1));
      return tokens;
    });
    const n = chunks.length;
    df.forEach((count, term) => this.idf.set(term, Math.log((n + 1) / (count + 1)) + 1));
    this.docs = chunks.map((chunk, i) => ({ chunk, vector: this.#vectorize(tokenized[i]) }));
    return this;
  }

  #vectorize(tokens) {
    const tf = new Map();
    tokens.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
    const vec = new Map();
    let norm = 0;
    tf.forEach((count, term) => {
      const w = (1 + Math.log(count)) * (this.idf.get(term) || 0);
      if (w > 0) { vec.set(term, w); norm += w * w; }
    });
    norm = Math.sqrt(norm) || 1;
    vec.forEach((w, t) => vec.set(t, w / norm));
    return vec;
  }

  search(query, k = 4) {
    const q = this.#vectorize(tokenize(query));
    if (q.size === 0) return [];
    return this.docs
      .map(({ chunk, vector }) => {
        let score = 0;
        q.forEach((w, t) => { score += w * (vector.get(t) || 0); });
        return { chunk, score };
      })
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
}
