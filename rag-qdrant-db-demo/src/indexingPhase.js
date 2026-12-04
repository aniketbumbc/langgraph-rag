import {
  client,
  COLLECTION_NAME,
  EMBEDDING_MODEL,
  VECTOR_SIZE,
} from './config.js';
import { menuItems } from './data/menuItems.js';

const { exists } = await client.collectionExists(COLLECTION_NAME);
if (!exists) {
  await client.createCollection(COLLECTION_NAME, {
    vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
  });
}

// Indexes so search can filter by category and price
await client.createPayloadIndex(COLLECTION_NAME, {
  field_name: 'category',
  field_schema: 'text',
});
await client.createPayloadIndex(COLLECTION_NAME, {
  field_name: 'price',
  field_schema: 'float',
});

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
