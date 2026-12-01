from typing import TypedDict

from langchain_core.documents import Document
from langgraph.graph import END, START, StateGraph

from embedding import load_index
from generation import generate, get_llm
from retrieval import retrieve


class RAGState(TypedDict, total=False):
    question: str
    docs: list[Document]
    answer: str


def build_graph():
    """Build a two-step RAG graph: retrieve -> generate."""
    # Load the index and LLM once and reuse them for every query.
    store = load_index()
    llm = get_llm()

    def retrieve_node(state: RAGState) -> RAGState:
        return {"docs": retrieve(state["question"], store=store)}

    def generate_node(state: RAGState) -> RAGState:
        return {"answer": generate(state["question"], state["docs"], llm=llm)}

    graph = StateGraph(RAGState)
    graph.add_node("retrieve", retrieve_node)
    graph.add_node("generate", generate_node)
    graph.add_edge(START, "retrieve")
    graph.add_edge("retrieve", "generate")
    graph.add_edge("generate", END)
    return graph.compile()


def main():
    app = build_graph()
    print("Ask a question about the docs (empty line to quit).")
    while True:
        question = input("\n> ").strip()
        if not question:
            break
        result = app.invoke({"question": question})
        print(f"\n{result['answer']}")
        sources = sorted({doc.metadata.get("source", "unknown") for doc in result["docs"]})
        print(f"\nSources: {', '.join(sources)}")


if __name__ == "__main__":
    main()
