import { createEmbedding } from './embedding.js';
import { retiveChunks } from './retiveChunks.js';
import { buildContext } from './buildContext.js';
import { generateResponseLLM } from './generateResponseLLM.js';
import { retriveBM25 } from './retriveBM25.js';
import { getRff } from './rrf.js';

const query = process.argv.slice(2).join(' ');

if (!query) {
  console.error('Usage: node src/query.js "your question"');
  process.exit(1);
}

const [embedding] = await createEmbedding([{ text: query }]);
const vectorResults = await retiveChunks(embedding); // vector search to get relevant chunks from the vector store Dense retrival (Vector search)
//get retrived chuncks  BM25 keyword search

const bm25Results = retriveBM25(query, 10); // BM25 keyword search to get relevant chunks from the index

// console.log('Dense Chunks:', vectorResults);
// console.log('Sparse Chunks:', bm25Results);

//RRF reciporical rank fusion

const relevantChunks = getRff([vectorResults, bm25Results], 5); // combine the results from both methods using RRF

// console.log('Relevant Chunks:', relevantChunks.length);
// console.log('Relevant Chunks:', relevantChunks);

const context = buildContext(relevantChunks);
const response = await generateResponseLLM(context, query);

console.log('Response:', response);
