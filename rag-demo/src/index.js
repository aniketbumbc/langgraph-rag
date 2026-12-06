import { loadDocument } from './loadingDocs.js';
import { cleanPages, chunkPages, addMetadata } from './chunkDocs.js';

const data = await loadDocument();
if (!data) process.exit(1); // loader already logged the error

// load -> clean -> chunk -> metadata
const cleaned = cleanPages(data.pages);
const chunks = addMetadata(
  chunkPages(cleaned, { chunkSize: 800, overlap: 150 }),
  data.source,
);

// Quick summary to check the result
const sizes = chunks.map((chunk) => chunk.text.length);
console.log(
  `\nPages: ${data.totalPages} -> cleaned: ${cleaned.length} -> chunks: ${chunks.length}`,
);
console.log(
  `Chunk size: min ${Math.min(...sizes)}, max ${Math.max(...sizes)}, ` +
    `avg ${Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length)}`,
);
console.log(
  '\nFirst 2 chunks:\n',
  JSON.stringify(chunks.slice(0, 10), null, 2),
);

export { chunks };
