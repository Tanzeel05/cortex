/**
 * Ingestion-time sanitization. Strips HTML comments and other common
 * hidden-instruction vectors before text ever reaches an embedding model or a
 * prompt: a document should never be able to smuggle instructions to the LLM
 * that later reads it back as retrieved "context".
 */
export function sanitizeText(input: string): string {
  let text = input.replace(/<!--[\s\S]*?-->/g, " ");
  // strip ASCII control characters, keeping \n (tabs survive this step too,
  // but are normalized to plain spaces below along with runs of spaces)
  text = Array.from(text)
    .filter((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return !(code <= 0x1f && code !== 0x0a && code !== 0x09);
    })
    .join("");
  text = text.replace(/\r\n/g, "\n");
  text = text.replace(/[ \t]+/g, " ");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
}
