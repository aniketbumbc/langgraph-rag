import { createEmbedding } from './embedding.js';
import { retiveChunks } from './retiveChunks.js';

const query = 'What is low level design ?';

const [embedding] = await createEmbedding([{ text: query }]);

const relevantChunks = await retiveChunks(embedding);

console.log('Relevant Chunks:', relevantChunks);
