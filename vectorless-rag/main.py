from vectorless_rag import (
    doc_id,
    fetch_high_level_tree,
    print_tree_structure,
    count_nodes,
    llm_tree_search,
    fetch_node_text,
    generate_answer,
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

        result = llm_tree_search(query, tree)
        print(f"\nThinking: {result['thinking']}")
        print(f"Relevant nodes: {result['node_list']}")

        nodes = fetch_node_text(doc_id, result["node_list"])
        for node in nodes:
            print(f"  - [{node['node_id']}] {node['title']} (pages {node['pages']})")

        answer = generate_answer(query, nodes)
        print(f"\nAnswer:\n{answer}")


if __name__ == "__main__":
    main()
