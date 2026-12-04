import { QdrantClient } from '@qdrant/js-client-rest';

export const COLLECTION_NAME = 'items';
export const EMBEDDING_MODEL = 'sentence-transformers/all-MiniLM-L6-v2';
export const VECTOR_SIZE = 384;

export const client = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || '',
});
