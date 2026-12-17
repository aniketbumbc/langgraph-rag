import { QdrantClient } from '@qdrant/js-client-rest';

export const COLLECTION = 'menu_bm25';
export const BM25_MODEL = 'qdrant/bm25';

export const client = new QdrantClient({
  url: process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});
