from dotenv import load_dotenv
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings

from doc_load import DOCS_DIR, INDEX_DIR, load_and_split

load_dotenv()

EMBEDDING_MODEL = "text-embedding-3-small"


def get_embeddings(model: str = EMBEDDING_MODEL) -> OpenAIEmbeddings:
    """Return the OpenAI embeddings client (reads OPENAI_API_KEY from .env)."""
    return OpenAIEmbeddings(model=model)


def embed_chunks(
    chunks: list[Document],
    embeddings: OpenAIEmbeddings | None = None,
) -> list[list[float]]:
    """Embed the page_content of each chunk; returns one vector per chunk."""
    embeddings = embeddings or get_embeddings()
    texts = [chunk.page_content for chunk in chunks]
    return embeddings.embed_documents(texts)


def build_index(
    chunks: list[Document],
    index_dir: str = INDEX_DIR,
    embeddings: OpenAIEmbeddings | None = None,
) -> FAISS:
    """Embed chunks into a FAISS vector store and save it to index_dir."""
    embeddings = embeddings or get_embeddings()
    store = FAISS.from_documents(chunks, embeddings)
    store.save_local(index_dir)
    return store


def load_index(
    index_dir: str = INDEX_DIR,
    embeddings: OpenAIEmbeddings | None = None,
) -> FAISS:
    """Load a previously saved FAISS index from index_dir."""
    embeddings = embeddings or get_embeddings()
    # Pickle deserialization is safe here because we only load indexes we built.
    return FAISS.load_local(
        index_dir, embeddings, allow_dangerous_deserialization=True
    )


# if __name__ == "__main__":
#     chunks = load_and_split(DOCS_DIR)
#     store = build_index(chunks)
#     print(f"Saved {store.index.ntotal} vectors to {INDEX_DIR!r}")

#     # Quick sanity check: reload and search.
#     results = load_index().similarity_search("What is AI?", k=2)
#     for doc in results:
#         print(f"- {doc.metadata['source']}: {doc.page_content[:80]!r}")
