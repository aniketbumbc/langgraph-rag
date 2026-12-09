# rag-demo

A hybrid-search RAG pipeline in Node.js. It answers questions about a PDF using
**dense search** (OpenAI embeddings in Qdrant) plus **sparse search** (BM25),
merged with **Reciprocal Rank Fusion (RRF)**, then answered by `gpt-4o-mini`.

## Pipeline

**Indexing** (`npm start`)

1. Load the PDF: `loadingDocs.js`
2. Clean the pages, removing headers, footers and page numbers: `chunkDocs.js` → `cleanPages`
3. Chunk the text: `sectionChunking.js` (see [Chunking strategies](#chunking-strategies))
4. Add metadata (id, source, page range, chunk index): `chunkDocs.js` → `addMetadata`
5. Create embeddings with `text-embedding-3-small`: `embedding.js`
6. Store the chunks and embeddings in Qdrant: `storeEmbedding.js`

**Querying** (`npm run query -- "your question"`)

1. Embed the question: `embedding.js`
2. Dense search in Qdrant, top 15: `retiveChunks.js`
3. Sparse BM25 search, top 10: `retriveBM25.js`
4. Merge both lists with RRF and keep the top 5: `rrf.js`
5. Build the context from the chunks: `buildContext.js`
6. Generate the answer, with page numbers: `generateResponseLLM.js`

## Setup

```bash
npm install
```

Create a `.env` file in `rag-demo/`:

```
OPENAI_API_KEY=...
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=        # optional for local Qdrant
```

Put the PDF in `src/docs/` and set its file name in `src/loadingDocs.js`.

## Scripts

| Command                       | What it does                                                         |
| ----------------------------- | -------------------------------------------------------------------- |
| `npm start`                   | Index the PDF into Qdrant                                            |
| `npm run query -- "question"` | Ask a question (hybrid search + LLM)                                 |
| `npm run reindex`             | Delete the Qdrant collection and `bm25-index.json`, then index again |

**Re-index after changing the chunking.** Otherwise the old chunks stay in
Qdrant and in `bm25-index.json`.

The BM25 index is built from Qdrant on the first query, then cached in
`bm25-index.json`.

## Chunking strategies

All strategies join the pages first, so a chunk can cross a page break. Each
chunk keeps its start and end page.

| File                  | Function                | Strategy                                                                                                           |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `chunkDocs.js`        | `chunkPages`            | Fixed-size recursive split, one page at a time (original)                                                          |
| `chunkDocs.js`        | `chunkDocument`         | Fixed-size recursive split across pages (2000 chars, 300 overlap)                                                  |
| `semanticChunking.js` | `semanticChunkDocument` | Splits where the meaning changes between sentences (needs extra embedding calls)                                   |
| `sectionChunking.js`  | `sectionChunkDocument`  | **In use.** One chunk per section, split only if the section is too big; each chunk starts with `Section: <title>` |

To switch strategy, change the chunk call in `src/index.js`, then run
`npm run reindex`.

## Retrieval settings

| Setting              | File                                  | Value |
| -------------------- | ------------------------------------- | ----- |
| Dense (vector) limit | `retiveChunks.js`                     | 15    |
| Sparse (BM25) limit  | `query.js` → `retriveBM25(query, 10)` | 10    |
| RRF final `k`        | `query.js` → `getRff(..., 5)`         | 5     |
| RRF constant `c`     | `rrf.js`                              | 60    |

## References

- [Finding the best chunking strategy for accurate AI responses (NVIDIA)](https://developer.nvidia.com/blog/finding-the-best-chunking-strategy-for-accurate-ai-responses/)

https://inteligenai.com/best-rag-chunking-strategies/
