import { QdrantClient } from '@qdrant/js-client-rest';

const COLLECTION_NAME = 'rag_demo_docs';
const VECTOR_SIZE = 1536; // must match dimensions in embedding.js

const client = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || undefined,
});

// Create the collection once (cosine similarity for OpenAI embeddings)
const ensureCollection = async () => {
  const { exists } = await client.collectionExists(COLLECTION_NAME);
  if (!exists) {
    await client.createCollection(COLLECTION_NAME, {
      vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
    });
  }
};

// Input: chunks from addMetadata() + embeddings from createEmbedding() (same order)
// Upserts by chunk id, so re-running overwrites instead of duplicating
export const storeEmbedding = async (chunks, embeddings) => {
  if (chunks.length !== embeddings.length) {
    throw new Error('chunks and embeddings must have the same length');
  }

  await ensureCollection();

  const points = chunks.map((chunk, i) => ({
    id: chunk.id,
    vector: embeddings[i],
    payload: { text: chunk.text, ...chunk.metadata },
  }));

  await client.upsert(COLLECTION_NAME, { wait: true, points });

  console.log(`Stored ${points.length} chunks in "${COLLECTION_NAME}"`);
  return points.length;
};
