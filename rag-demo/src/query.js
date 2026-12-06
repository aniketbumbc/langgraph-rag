import { createEmbedding } from './embedding.js';
import { retiveChunks } from './retiveChunks.js';
import { buildContext } from './buildContext.js';

const query = 'What is low level design ?';

const [embedding] = await createEmbedding([{ text: query }]);

const relevantChunks = await retiveChunks(embedding);
const context = buildContext(relevantChunks);

console.log('Query:', query);
console.log('Context:', context);
