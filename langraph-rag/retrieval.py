from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document

from doc_load import INDEX_DIR
from embedding import load_index

DEFAULT_K = 4


def retrieve(
    query: str,
    k: int = DEFAULT_K,
    store: FAISS | None = None,
    index_dir: str = INDEX_DIR,
) -> list[Document]:
    """Return the k chunks most similar to query from the FAISS index."""
    if not query.strip():
        raise ValueError("query must not be empty")
    store = store or load_index(index_dir)
    return store.similarity_search(query, k=k)


def retrieve_with_scores(
    query: str,
    k: int = DEFAULT_K,
    store: FAISS | None = None,
    index_dir: str = INDEX_DIR,
) -> list[tuple[Document, float]]:
    """Like retrieve(), but also return each chunk's L2 distance (lower = closer)."""
    if not query.strip():
        raise ValueError("query must not be empty")
    store = store or load_index(index_dir)
    return store.similarity_search_with_score(query, k=k)


if __name__ == "__main__":
    for doc, score in retrieve_with_scores("What is AI?", k=3):
        print(f"[{score:.4f}] {doc.metadata['source']}: {doc.page_content[:80]!r}")
