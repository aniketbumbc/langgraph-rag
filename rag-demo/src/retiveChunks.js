import { QdrantClient } from '@qdrant/js-client-rest';

const qdrantClient = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || '',
});

const COLLECTION_NAME = 'rag_demo_docs';

export const retiveChunks = async (embedding) => {
  const { points } = await qdrantClient.query(COLLECTION_NAME, {
    query: embedding,
    limit: 10,
    with_payload: true,
  });

  console.log(
    `Retrieved ${points.length} relevant chunks from "${COLLECTION_NAME}"`,
  );

  return points;
};
