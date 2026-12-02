from vectorless_rag import (
    doc_id,
    fetch_high_level_tree,
    print_tree_structure,
    count_nodes,
    vectorless_rag,
)


def main():
    tree = fetch_high_level_tree(doc_id)
    print_tree_structure(tree)
    print(f"Total nodes: {count_nodes(tree)}")

    while True:
        query = input("\nAsk a question (or 'exit'): ").strip()
        if query.lower() in ("exit", "quit"):
            break
        if not query:
            continue

        answer = vectorless_rag(query, tree)
        print(f"\nAnswer:\n{answer}")


if __name__ == "__main__":
    main()
