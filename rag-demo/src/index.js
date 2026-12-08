import { loadDocument } from './loadingDocs.js';
import { cleanPages, chunkPages, addMetadata } from './chunkDocs.js';
import { createEmbedding } from './embedding.js';
import { storeEmbedding } from './storeEmbedding.js';

const data = await loadDocument();
if (!data) process.exit(1); // loader already logged the error

// load -> clean -> chunk -> metadata
const cleaned = cleanPages(data.pages);
const chunks = addMetadata(
  chunkPages(cleaned, { chunkSize: 2000, overlap: 150 }),
  data.source,
);

const embedding = await createEmbedding(chunks);

await storeEmbedding(chunks, embedding);
