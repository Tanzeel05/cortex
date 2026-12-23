export interface RetrievedChunk {
  id: string;
  documentId: string;
  filename: string;
  order: number;
  content: string;
  score: number;
}

export interface Citation {
  documentId: string;
  filename: string;
  chunkOrder: number;
  snippet: string;
}

export type RetrievalMode = "vector" | "lexical";

export interface ChatMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations?: Citation[] | null;
  streaming?: boolean;
}

