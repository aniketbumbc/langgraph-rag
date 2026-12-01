from dotenv import load_dotenv
from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

from retrieval import retrieve

load_dotenv()

CHAT_MODEL = "gpt-4o-mini"

PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "You answer questions using only the context below. "
            "If the context does not contain the answer, say you don't know.\n\n"
            "Context:\n{context}",
        ),
        ("human", "{question}"),
    ]
)


def get_llm(model: str = CHAT_MODEL, temperature: float = 0) -> ChatOpenAI:
    """Return the OpenAI chat client (reads OPENAI_API_KEY from .env)."""
    return ChatOpenAI(model=model, temperature=temperature)


def format_context(docs: list[Document]) -> str:
    """Join retrieved chunks into one string, tagging each with its source."""
    return "\n\n".join(
        f"[{i}] (source: {doc.metadata.get('source', 'unknown')})\n{doc.page_content}"
        for i, doc in enumerate(docs, start=1)
    )


def generate(
    question: str,
    docs: list[Document],
    llm: ChatOpenAI | None = None,
) -> str:
    """Answer question using the retrieved docs as context."""
    llm = llm or get_llm()
    messages = PROMPT.format_messages(context=format_context(docs), question=question)
    return llm.invoke(messages).content


if __name__ == "__main__":
    question = "What is AI?"
    docs = retrieve(question)
    print(generate(question, docs))
