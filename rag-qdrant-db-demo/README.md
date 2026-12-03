# rag-qdrant-db-demo

A small RAG demo in Node.js that uses [Qdrant](https://qdrant.tech/) as the vector database.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start Qdrant locally (Docker):

   ```bash
   docker run -p 6333:6333 qdrant/qdrant
   ```

3. Create a `.env` file:

   ```env
   QDRANT_URL=http://localhost:6333
   QDRANT_API_KEY=
   ```

   If these are not set, the client uses `http://localhost:6333` with no API key.

## Structure

```
src/
  indexingPhase.js   # connects to Qdrant; indexing step (work in progress)
```

## Run

```bash
npm run index
```

This runs `node --env-file=.env src/indexingPhase.js`. `--env-file` (Node 20.6+) loads `.env`, because the code doesn't use `dotenv`.
