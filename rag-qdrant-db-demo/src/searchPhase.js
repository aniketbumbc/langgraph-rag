import { parseArgs } from 'node:util';
import { client, COLLECTION_NAME, EMBEDDING_MODEL } from './config.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    category: { type: 'string' },
    'max-price': { type: 'string' },
    'min-score': { type: 'string' },
  },
});

const queryText = positionals[0];
if (!queryText) {
  console.error(
    'Usage: npm run search -- "your question" [--category Seafood] [--max-price 15] [--min-score 0.3]',
  );
  process.exit(1);
}

// Build filter from optional flags
const must = [];
if (values.category) {
  must.push({ key: 'category', match: { text: values.category } });
}
if (values['max-price']) {
  must.push({ key: 'price', range: { lte: Number(values['max-price']) } });
}

const result = await client.query(COLLECTION_NAME, {
  query: {
    text: queryText,
    model: EMBEDDING_MODEL,
  },
  filter: must.length ? { must } : undefined,
  score_threshold: values['min-score'] ? Number(values['min-score']) : undefined,
  limit: 5,
  with_payload: true,
});

if (result.points.length === 0) {
  console.log('No matching items found.');
}

for (const hit of result.points) {
  console.log(`Item Name: ${hit.payload.item_name}`);
  console.log(`Score: ${hit.score}`);
  console.log(`Description: ${hit.payload.description}`);
  console.log(`Price: $${hit.payload.price.toFixed(2)}`);
  console.log(`Category: ${hit.payload.category}`);
  console.log('-----------------------------');
}
