import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { QdrantClient } from '@qdrant/js-client-rest';
import bm25 from 'wink-bm25-text-search';
import nlp from 'wink-nlp-utils';

const COLLECTION_NAME = 'rag_demo_docs'; // same as storeEmbedding.js

const client = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || undefined,
});

// Step 2: read all stored chunks (id + text) from Qdrant, no vectors needed
const loadChunks = async () => {
  const chunks = [];
  let offset;

  do {
    const res = await client.scroll(COLLECTION_NAME, {
      limit: 256,
      offset,
      with_payload: true,
      with_vector: false,
    });

    for (const p of res.points) {
      const { text, ...metadata } = p.payload;
      chunks.push({ id: p.id, text, metadata });
    }

    offset = res.next_page_offset;
  } while (offset !== null && offset !== undefined);

  return chunks;
};

const engine = bm25();

engine.defineConfig({
  fldWeights: { body: 1 }, // chunks only have text
  bm25Params: { k1: 1.2, b: 0.75, k: 1 }, // standard defaults
});

engine.definePrepTasks([
  nlp.string.lowerCase,
  nlp.string.tokenize0,
  nlp.tokens.removeWords, // stop words
  nlp.tokens.stem,
  nlp.tokens.propagateNegations,
]);

// Saved index file: rag-demo/bm25-index.json
// Delete it after re-running `npm start` so it is rebuilt from the new chunks
const INDEX_FILE = new URL('../bm25-index.json', import.meta.url);

let chunks;

if (existsSync(INDEX_FILE)) {
  // Load the saved index + chunks (no Qdrant call needed)
  const saved = JSON.parse(await readFile(INDEX_FILE, 'utf8'));
  engine.importJSON(saved.index);
  chunks = saved.chunks;
} else {
  // Step 3: add every chunk to the engine, using the Qdrant id as the doc id
  chunks = await loadChunks();
  chunks.forEach((chunk) => engine.addDoc({ body: chunk.text }, chunk.id));

  // Step 4: build the index once, after all chunks are added (needs at least 3 chunks)
  engine.consolidate();

  // Save index + chunks (chunks are needed to map search ids back to text)
  await writeFile(
    INDEX_FILE,
    JSON.stringify({ index: engine.exportJSON(), chunks }),
  );
}

// Step 5: search the index and map result ids back to chunks
// (the library returns ids as strings, so the map keys are strings too)
const byId = new Map(chunks.map((c) => [String(c.id), c]));

export function retriveBM25(query, limit = 5) {
  return engine
    .search(query, limit)
    .map(([id, score]) => ({ ...byId.get(id), score }));
}

// Step 6: run from the CLI -> npm run bm25 -- "your question"
// Only runs when this file is started directly, not when imported (e.g. by rrf.js)
// if (process.argv[1] === fileURLToPath(import.meta.url)) {
// //   const query = process.argv[2];

// //   if (!query) {
// //     console.log('Usage: npm run bm25 -- "your question"');
// //     process.exit(1);
// //   }

// //   console.log('BM25 Relevant Chunks:', retriveBM25(query));
// // }
