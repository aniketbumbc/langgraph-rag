import { QdrantClient } from '@qdrant/js-client-rest';
import { menuItems } from './data/menuItems.js';

const client = new QdrantClient({
  url: process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});
const COLLECTION = 'menu_bm25';

// Step 1: create the collection
await client.createCollection(COLLECTION, {
  sparse_vectors: { bm25: { modifier: 'idf' } },
});

// Step 2: upload the items
const points = menuItems.map((item, i) => ({
  id: crypto.randomUUID(),
  vector: {
    bm25: {
      text: `${item.name} ${item.description} ${item.category}`,
      model: 'qdrant/bm25', // Qdrant computes the BM25 vector itself
    },
  },
  payload: item, // keep the full item so it comes back in results
}));

await client.upsert(COLLECTION, { wait: true, points });
console.log(`Indexed ${points.length} items`);
