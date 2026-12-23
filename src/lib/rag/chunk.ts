export interface TextChunk {
  content: string;
  order: number;
  tokenCount: number;
}

// ~1800 chars / ~450 tokens at a 4-chars-per-token heuristic — inside the
// 400-800 token sweet spot for prose documents, with room to spare.
export const DEFAULT_TARGET_CHARS = 1800;
export const DEFAULT_OVERLAP_CHARS = 250;

export function estimateTokenCount(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Splits already-sanitized text into overlapping chunks, preferring to break
 * at a newline or space near the target boundary instead of mid-word.
 */
export function chunkText(
  text: string,
  targetChars = DEFAULT_TARGET_CHARS,
  overlapChars = DEFAULT_OVERLAP_CHARS
): TextChunk[] {
  if (!text.trim()) return [];
  if (text.length <= targetChars) {
    return [{ content: text, order: 0, tokenCount: estimateTokenCount(text) }];
  }

  const chunks: TextChunk[] = [];
  let start = 0;
  let order = 0;

  while (start < text.length) {
    let end = Math.min(start + targetChars, text.length);

    if (end < text.length) {
      const minBreak = start + Math.floor(targetChars * 0.5);
      const lastNewline = text.lastIndexOf("\n", end);
      const lastSpace = text.lastIndexOf(" ", end);
      const breakAt = lastNewline > minBreak ? lastNewline : lastSpace > minBreak ? lastSpace : -1;
      if (breakAt > start) end = breakAt;
    }

    const content = text.slice(start, end).trim();
    if (content) {
      chunks.push({ content, order, tokenCount: estimateTokenCount(content) });
      order++;
    }

    if (end >= text.length) break;
    start = Math.max(end - overlapChars, start + 1);
  }

  return chunks;
}
