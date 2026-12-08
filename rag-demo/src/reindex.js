import { rm } from 'node:fs/promises';
import { QdrantClient } from '@qdrant/js-client-rest';

const COLLECTION_NAME = 'rag_demo_docs'; // same as storeEmbedding.js
const INDEX_FILE = new URL('../bm25-index.json', import.meta.url); // same as retriveBM25.js

const client = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || undefined,
});

// Step 1: delete the old Qdrant collection (removes all old chunks)
const { exists } = await client.collectionExists(COLLECTION_NAME);
if (exists) {
  await client.deleteCollection(COLLECTION_NAME);
  console.log(`Deleted collection "${COLLECTION_NAME}"`);
}

// Step 2: delete the old BM25 index so it is rebuilt from the new chunks
await rm(INDEX_FILE, { force: true });
console.log('Deleted bm25-index.json');

// Step 3: run the normal pipeline (load -> chunk -> embed -> store)
// storeEmbedding.js recreates the collection
await import('./index.js');
