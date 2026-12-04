import { QdrantClient } from '@qdrant/js-client-rest';
import { menuItems } from './data/menuItems.js';

const COLLECTION_NAME = 'items';
const EMBEDDING_MODEL = 'sentence-transformers/all-MiniLM-L6-v2';
const VECTOR_SIZE = 384;

const client = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || '',
});

const { exists } = await client.collectionExists(COLLECTION_NAME);
if (!exists) {
  await client.createCollection(COLLECTION_NAME, {
    vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
  });
}

const points = menuItems.map((item, idx) => ({
  id: idx,
  vector: {
    text: `${item.name} ${item.description}`,
    model: EMBEDDING_MODEL,
  },
  payload: {
    item_name: item.name,
    description: item.description,
    price: item.price,
    category: item.category,
  },
}));

await client.upsert(COLLECTION_NAME, { points });
console.log(`Indexed ${points.length} items into "${COLLECTION_NAME}"`);
