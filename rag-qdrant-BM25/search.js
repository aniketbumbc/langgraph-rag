import { QdrantClient } from '@qdrant/js-client-rest';

const client = new QdrantClient({
  url: process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});
const COLLECTION = 'menu_bm25';

const query = process.argv.slice(2).join(' ');
if (!query) {
  console.log('Usage: npm run search -- "your query"');
  process.exit(1);
}

// Step 3: BM25 search — Qdrant turns the query text into a sparse vector
const result = await client.query(COLLECTION, {
  query: { text: query, model: 'qdrant/bm25' },
  using: 'bm25',
  limit: 5,
  with_payload: true,
});

console.log(`\nResults for "${query}":\n`);
if (result.points.length === 0) {
  console.log('No matches (BM25 needs at least one shared word).');
}
for (const p of result.points) {
  console.log(`${p.score.toFixed(3)}  ${p.payload.name}  ($${p.payload.price})`);
}
