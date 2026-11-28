import glob
import os

from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

DOCS_DIR = "sample_docs"
INDEX_DIR = "faiss_index"


def load_and_split(
    doc_dir: str = DOCS_DIR,
    chunk_size: int = 1000,
    chunk_overlap: int = 50,
) -> list[Document]:
    """Load all .txt and .md files under doc_dir and split them into chunks."""
    paths = sorted(
        p
        for pattern in ("**/*.txt", "**/*.md")
        for p in glob.glob(os.path.join(doc_dir, pattern), recursive=True)
    )
    if not paths:
        raise FileNotFoundError(f"No .txt or .md files found in {doc_dir!r}")

    docs = []
    for path in paths:
        with open(path, encoding="utf-8") as f:
            text = f.read()
        if text.strip():
            docs.append(Document(page_content=text, metadata={"source": path}))

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
    )
    chunks = splitter.split_documents(docs)
    return chunks




chunks = load_and_split(DOCS_DIR)

print(f"Loaded {len(chunks)} chunks from {DOCS_DIR!r}")