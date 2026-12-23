import { getOpenAIClient, EMBEDDING_MODEL } from "@/lib/ai/client";

const BATCH_SIZE = 100; // OpenAI allows up to 2048 inputs/call; 100 keeps latency and error blast-radius low.

/**
 * Embeds a batch of texts. Returns null (not an empty array) when no API key
 * is configured, so callers can distinguish "no embeddings available" from
 * "embedded zero chunks".
 */
export async function embedTexts(texts: string[]): Promise<number[][] | null> {
  const client = getOpenAIClient();
  if (!client || texts.length === 0) return client ? [] : null;

  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const response = await client.embeddings.create({ model: EMBEDDING_MODEL, input: batch });
    for (const item of response.data) vectors.push(item.embedding);
  }
  return vectors;
}

export async function embedQuery(text: string): Promise<number[] | null> {
  const result = await embedTexts([text]);
  return result && result.length > 0 ? result[0] : null;
}
