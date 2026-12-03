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
  indexingPhase.js   # creates the "items" collection and upserts menu items
  searchPhase.js     # searches "items" with a text query and prints the top 5 hits
```

## Run

```bash
npm run index    # index menu items (run once; the collection must not exist yet)
npm run search   # search the indexed items
```

These run `node --env-file=.env src/<file>.js`. `--env-file` (Node 20.6+) loads `.env`, because the code doesn't use `dotenv`.
