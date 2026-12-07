import { createEmbedding } from './embedding.js';
import { retiveChunks } from './retiveChunks.js';
import { buildContext } from './buildContext.js';
import { generateResponseLLM } from './generateResponseLLM.js';

const query = 'what is rate limiting?';

const [embedding] = await createEmbedding([{ text: query }]);

const relevantChunks = await retiveChunks(embedding);
const context = buildContext(relevantChunks);

const response = await generateResponseLLM(context, query);

console.log('Response:', response);
