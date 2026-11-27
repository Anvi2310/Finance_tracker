/**
 * Split markdown knowledge files into retrievable chunks.
 * Each "## " section becomes one chunk; long sections are split into
 * ~MAX_CHARS windows on sentence boundaries with one sentence of overlap.
 */
const MAX_CHARS = 700;

function splitLongText(text) {
  if (text.length <= MAX_CHARS) return [text];
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  const parts = [];
  let current = [];
  let length = 0;
  for (const s of sentences) {
    if (length + s.length > MAX_CHARS && current.length) {
      parts.push(current.join('').trim());
      current = [current[current.length - 1]]; // overlap: keep last sentence
      length = current[0].length;
    }
    current.push(s);
    length += s.length;
  }
  if (current.length) parts.push(current.join('').trim());
  return parts;
}

export function chunkMarkdown(markdown, source) {
  const lines = markdown.split(/\r?\n/);
  let title = source;
  const chunks = [];
  let section = null;
  let buffer = [];

  const flush = () => {
    const text = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (text) {
      splitLongText(text).forEach((part, i) => {
        chunks.push({
          id: `${source}#${chunks.length}`,
          source,
          title,
          section: section || title,
          part: i,
          text: part
        });
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    if (line.startsWith('# ')) { title = line.slice(2).trim(); continue; }
    if (line.startsWith('## ')) { flush(); section = line.slice(3).trim(); continue; }
    buffer.push(line);
  }
  flush();
  return chunks;
}
