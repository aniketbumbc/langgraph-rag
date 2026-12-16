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

const queryText = positionals.join(' ').trim();
if (!queryText) {
  console.error(
    'Usage: npm run search -- "your question" [--category Seafood] [--max-price 15] [--min-score 0.3]',
  );
  process.exit(1);
}

function toNumber(value, flag) {
  if (value === undefined) return undefined;
  const number = Number(value);
  if (value.trim() === '' || !Number.isFinite(number)) {
    console.error(`${flag} must be a number, got "${value}"`);
    process.exit(1);
  }
  return number;
}

const maxPrice = toNumber(values['max-price'], '--max-price');
const minScore = toNumber(values['min-score'], '--min-score');

// Build filter from optional flags
function buildFilter({ category, maxPrice }) {
  const must = [];
  if (category) {
    must.push({ key: 'category', match: { text: category } });
  }
  if (maxPrice !== undefined) {
    must.push({ key: 'price', range: { lte: maxPrice } });
  }
  return must.length ? { must } : undefined;
}

const result = await client.query(COLLECTION_NAME, {
  query: {
    text: queryText,
    model: EMBEDDING_MODEL,
  },
  filter: buildFilter({ category: values.category, maxPrice }),
  score_threshold: minScore,
  limit: 5,
  with_payload: true,
});

if (result.points.length === 0) {
  console.log('No matching items found.');
}

function printHit({ score, payload }) {
  const { item_name, description, price, category } = payload;
  console.log(`Item Name: ${item_name}`);
  console.log(`Score: ${score}`);
  console.log(`Description: ${description}`);
  console.log(`Price: $${price.toFixed(2)}`);
  console.log(`Category: ${category}`);
  console.log('-----------------------------');
}

result.points.forEach(printHit);
