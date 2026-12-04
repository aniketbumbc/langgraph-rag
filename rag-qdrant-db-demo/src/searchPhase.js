import { client, COLLECTION_NAME, EMBEDDING_MODEL } from './config.js';

const queryText = process.argv[2];
if (!queryText) {
  console.error('Usage: npm run search -- "your question"');
  process.exit(1);
}

const result = await client.query(COLLECTION_NAME, {
  query: {
    text: queryText,
    model: EMBEDDING_MODEL,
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
