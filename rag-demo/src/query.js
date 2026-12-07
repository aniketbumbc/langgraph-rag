import { createEmbedding } from './embedding.js';
import { retiveChunks } from './retiveChunks.js';
import { buildContext } from './buildContext.js';
import { generateResponseLLM } from './generateResponseLLM.js';

const query = process.argv.slice(2).join(' ');

if (!query) {
  console.error('Usage: node src/query.js "your question"');
  process.exit(1);
}

const [embedding] = await createEmbedding([{ text: query }]);
const relevantChunks = await retiveChunks(embedding); // vector search to get relevant chunks from the vector store Dense retrival (Vector search)
//get retrived chuncks  BM25 keyword search

//RRF reciporical rank fusion

const context = buildContext(relevantChunks);
const response = await generateResponseLLM(context, query);

console.log('Response:', response);
