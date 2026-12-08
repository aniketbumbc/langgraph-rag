import { createEmbedding } from './embedding.js';

// ---------- Semantic chunking ----------
// Idea: split text into sentences, embed each sentence (with its neighbors),
// and start a new chunk where the meaning changes a lot between two sentences.
//
// Steps:
// 1. join all pages into one text (chunks may cross page breaks)
// 2. split into sentences / lines, keeping their positions
// 3. embed each sentence together with its neighbors (smoother signal)
// 4. distance between neighbors = 1 - cosine similarity
// 5. break where distance is in the top X% (percentile threshold)
// 6. also respect min / max chunk size
//
// Input: cleaned pages from cleanPages() -> [{ pageNumber, text }]
// Output: [{ pageNumber, endPageNumber, text }] -> same shape as chunkDocument(),
//         so it works with addMetadata() as-is

const EMBED_BATCH = 500; // OpenAI allows up to 2048 inputs per request

// Split into sentences and lines; returns [{ start, end }] positions in text
const splitSentences = (text) => {
  const units = [];
  let start = 0;

  // break after . ! ? followed by space, or at any line break
  for (const m of text.matchAll(/(?<=[.!?])\s+|\n+/g)) {
    if (text.slice(start, m.index).trim()) units.push({ start, end: m.index });
    start = m.index + m[0].length;
  }
  if (text.slice(start).trim()) units.push({ start, end: text.length });

  return units;
};

const cosineSimilarity = (a, b) => {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

// Value below which `p` percent of the numbers fall (p = 0..100)
const percentile = (values, p) => {
  if (values.length === 0) return Infinity;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[index];
};

// Embed in batches so large documents don't exceed the API input limit
const embedAll = async (texts, embed) => {
  const vectors = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH) {
    const batch = texts.slice(i, i + EMBED_BATCH).map((text) => ({ text }));
    vectors.push(...(await embed(batch)));
  }
  return vectors;
};

export const semanticChunkDocument = async (
  pages,
  {
    breakpointPercentile = 90, // higher = fewer, bigger chunks
    bufferSize = 1, // sentences on each side to embed with
    minChunkSize = 300, // don't break before a chunk has this many chars
    maxChunkSize = 2000, // always break before going over this
    embed = createEmbedding, // swap for a fake in tests
  } = {},
) => {
  // Step 1: one text + where each page starts
  let fullText = '';
  const pageStarts = [];
  for (const page of pages) {
    pageStarts.push({ pageNumber: page.pageNumber, start: fullText.length });
    fullText += page.text + '\n\n';
  }
  const pageAt = (pos) => pageStarts.findLast((p) => p.start <= pos).pageNumber;

  // Step 2: sentences
  const sentences = splitSentences(fullText);
  if (sentences.length === 0) return [];

  // Step 3: embed each sentence with its neighbors
  const windows = sentences.map((_, i) => {
    const from = sentences[Math.max(0, i - bufferSize)].start;
    const to = sentences[Math.min(sentences.length - 1, i + bufferSize)].end;
    return fullText.slice(from, to);
  });
  const vectors = await embedAll(windows, embed);

  // Step 4: distance between sentence i and i + 1
  const distances = [];
  for (let i = 0; i < vectors.length - 1; i++) {
    distances.push(1 - cosineSimilarity(vectors[i], vectors[i + 1]));
  }

  // Step 5: big jumps in distance = topic change
  const threshold = percentile(distances, breakpointPercentile);

  // Step 6: group sentences into chunks
  const chunks = [];
  let chunkStart = sentences[0].start;

  const closeChunk = (end) => {
    const text = fullText.slice(chunkStart, end).trim();
    if (text) {
      chunks.push({
        pageNumber: pageAt(chunkStart),
        endPageNumber: pageAt(end - 1),
        text,
      });
    }
  };

  for (let i = 1; i < sentences.length; i++) {
    const currentLength = sentences[i - 1].end - chunkStart;
    const nextLength = sentences[i].end - chunkStart;

    const topicChanged = distances[i - 1] > threshold && currentLength >= minChunkSize;
    const tooBig = nextLength > maxChunkSize;

    if (topicChanged || tooBig) {
      closeChunk(sentences[i - 1].end);
      chunkStart = sentences[i].start;
    }
  }
  closeChunk(sentences[sentences.length - 1].end);

  return chunks;
};
