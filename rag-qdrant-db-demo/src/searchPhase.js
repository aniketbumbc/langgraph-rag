import { QdrantClient } from '@qdrant/js-client-rest';

const client = new QdrantClient({
  url: process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});

const queryText = 'What are rice paper rolls?';

const result = await client.query('items', {
  query: {
    text: queryText,
    model: 'sentence-transformers/all-MiniLM-L6-v2',
  },
  limit: 5,
  with_payload: true,
});

for (const hit of result.points) {
  console.log(`Item Name: ${hit.payload.item_name}`);
  console.log(`Score: ${hit.score}`);
  console.log(`Description: ${hit.payload.description}`);
  console.log(`Price: ${hit.payload.price}`);
  console.log(`Category: ${hit.payload.category}`);
  console.log('-----------------------------');
}
