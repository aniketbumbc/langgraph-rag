import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const createEmbedding = async (chunks) => {
  const embedding = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: chunks.map((chunk) => chunk.text),
    encoding_format: 'float',
    dimensions: 1536,
  });

  return embedding.data.map((item) => item.embedding);
};
