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

function toPoint({ name, description, price, category }, id) {
  return {
    id,
    vector: {
      text: `${name} ${description}`,
      model: EMBEDDING_MODEL,
    },
    payload: { item_name: name, description, price, category },
  };
}

const points = menuItems.map(toPoint);

await client.upsert(COLLECTION_NAME, { points });

// Delete points that are no longer in the menu
await client.delete(COLLECTION_NAME, {
  filter: { must_not: [{ has_id: points.map((p) => p.id) }] },
});

console.log(`Indexed ${points.length} items into "${COLLECTION_NAME}"`);
