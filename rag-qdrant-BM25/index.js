import { client, COLLECTION, BM25_MODEL } from './config.js';
import { menuItems } from './data/menuItems.js';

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
      model: BM25_MODEL, // Qdrant computes the BM25 vector itself
    },
  },
  payload: item, // keep the full item so it comes back in results
}));

await client.upsert(COLLECTION, { wait: true, points });
console.log(`Indexed ${points.length} items`);
