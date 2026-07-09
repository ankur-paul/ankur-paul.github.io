// Text embeddings with Gemini. PLAN.md §1: 768 dimensions, stored in pgvector.
import { GoogleGenAI } from "@google/genai";

/**
 * gemini-embedding-001 takes a list of texts per request and a task type. gemini-embedding-2 (also on the key)
 * folds a list into one embedding, so it would need a request per text.
 */
export const EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMENSIONS = 768;
/** Most texts the API takes in one request. */
const BATCH_SIZE = 100;

let client: GoogleGenAI | undefined;
function gemini(): GoogleGenAI {
  // Created on first use so importing this module doesn't need the key. The SDK retries 429s and 5xx itself.
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { retryOptions: { attempts: 5 } } });
  return client;
}

/**
 * One unit-length vector per text, in order. `document` for text being stored, `query` for a search question:
 * the model embeds the two differently so questions land near the passages that answer them.
 */
export async function embed(texts: string[], kind: "document" | "query"): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const response = await gemini().models.embedContent({
      model: EMBEDDING_MODEL,
      contents: batch,
      config: {
        taskType: kind === "document" ? "RETRIEVAL_DOCUMENT" : "RETRIEVAL_QUERY",
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });
    const values = response.embeddings?.map((e) => e.values ?? []) ?? [];
    if (values.length !== batch.length || values.some((v) => v.length !== EMBEDDING_DIMENSIONS)) {
      throw new Error(
        `${EMBEDDING_MODEL} returned ${values.length} embeddings for ${batch.length} texts, ` +
          `sizes ${[...new Set(values.map((v) => v.length))].join(", ")}; expected ${EMBEDDING_DIMENSIONS} each`,
      );
    }
    vectors.push(...values.map(normalize));
  }
  return vectors;
}

/** Vectors cut down from the model's full 3,072 dimensions aren't unit length; Google's docs say to normalise. */
function normalize(v: number[]): number[] {
  const length = Math.hypot(...v);
  return length > 0 ? v.map((x) => x / length) : v;
}
