export interface ScorableChunk {
  id: string;
  content: string;
}

export interface ScoredChunk {
  id: string;
  score: number;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

/**
 * Minimal dependency-free TF-IDF ranking. This is the search path used
 * whenever no OPENAI_API_KEY is configured — lexical rather than semantic,
 * but deterministic, fast, and good enough to make the app fully usable
 * without any paid API.
 */
export function scoreChunks(query: string, chunks: ScorableChunk[]): ScoredChunk[] {
  const queryTerms = tokenize(query);
  if (queryTerms.length === 0 || chunks.length === 0) return [];

  const chunkTerms = chunks.map((c) => tokenize(c.content));
  const docFrequency = new Map<string, number>();
  for (const terms of chunkTerms) {
    for (const term of new Set(terms)) {
      docFrequency.set(term, (docFrequency.get(term) ?? 0) + 1);
    }
  }

  const n = chunks.length;
  const idf = (term: string) => Math.log((n + 1) / ((docFrequency.get(term) ?? 0) + 1)) + 1;

  const scored = chunks.map((chunk, i) => {
    const terms = chunkTerms[i];
    const termCount = terms.length || 1;
    let score = 0;
    for (const qt of queryTerms) {
      const tf = terms.filter((t) => t === qt).length / termCount;
      score += tf * idf(qt);
    }
    return { id: chunk.id, score };
  });

  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
}

/**
 * Extracts a readable window of text around the first query-term match, so
 * the heuristic answer doesn't just dump the raw start of a chunk.
 */
export function extractSnippet(content: string, query: string, maxLen = 280): string {
  const queryTerms = tokenize(query);
  const lower = content.toLowerCase();

  let matchPos = -1;
  for (const term of queryTerms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (matchPos === -1 || idx < matchPos)) matchPos = idx;
  }

  if (matchPos === -1) {
    return content.length > maxLen ? `${content.slice(0, maxLen).trim()}...` : content;
  }

  const start = Math.max(0, matchPos - Math.floor(maxLen / 3));
  const end = Math.min(content.length, start + maxLen);
  const snippet = content.slice(start, end).trim();
  return `${start > 0 ? "..." : ""}${snippet}${end < content.length ? "..." : ""}`;
}
