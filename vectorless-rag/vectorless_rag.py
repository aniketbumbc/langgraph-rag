import os, json, time
from dotenv import load_dotenv
from pageindex import PageIndexClient, PageIndexAPIError
from groq import Groq
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PAGE_INDEX_API_KEY = os.getenv("PAGE_INDEX_API_KEY")



pi_client = PageIndexClient(api_key=PAGE_INDEX_API_KEY)
groq_client = Groq(api_key=GROQ_API_KEY)

print("PageIndex Client and Groq Client initialized successfully.")

# upload a document to PageIndex

PDF_FILE_PATH = "./pdf/software-engineering-handbook.pdf"


def get_or_upload_document(file_path: str) -> str:
    """Return the doc_id of an already-uploaded PDF; upload it only if missing."""
    name = os.path.basename(file_path)
    try:
        doc_id = pi_client.get_document_id(name)
        print(f"Document '{name}' already in PageIndex (ID: {doc_id}), skipping upload.")
    except PageIndexAPIError:
        print(f"Document '{name}' not found, uploading...")
        doc_id = pi_client.submit_document(file_path=file_path)["doc_id"]
    return doc_id


def print_tree(nodes, level=0):
    """Print the document tree as an indented outline of section titles and pages."""
    for node in nodes:
        print("  " * level + f"- {node['title']} (pages {node['start_index']}-{node['end_index']})")
        print_tree(node.get("nodes", []), level + 1)


def fetch_high_level_tree(doc_id: str) -> list:
    """Fetch the whole tree as structure only: titles, node_ids, pages and summaries, no page text."""
    tree = pi_client.get_tree(doc_id=doc_id, node_summary=True, include_text=False)
    return tree["result"]


def print_tree_structure(nodes, level=0):
    """Print each node as '[id] title  (p.N)'; child nodes are indented under a '└──' branch."""
    for node in nodes:
        branch = "   " * level + "└── " if level > 0 else ""
        print(f"{branch}[{node['node_id']}] {node['title']}  (p.{node['start_index']})")
        print_tree_structure(node.get("nodes", []), level + 1)


def count_nodes(nodes) -> int:
    """Count all nodes in the tree, including every nested child."""
    return sum(1 + count_nodes(node.get("nodes", [])) for node in nodes)


def fetch_node_text(doc_id: str, node_ids: list) -> list:
    """Fetch the full tree with text and return the selected nodes as [{node_id, title, pages, text}]."""
    full_tree = pi_client.get_tree(doc_id=doc_id, include_text=True)["result"]

    def walk(nodes):
        for node in nodes:
            yield node
            yield from walk(node.get("nodes", []))

    node_map = {node["node_id"]: node for node in walk(full_tree)}
    return [
        {
            "node_id": nid,
            "title": node_map[nid]["title"],
            "pages": f"{node_map[nid]['start_index']}-{node_map[nid]['end_index']}",
            "text": node_map[nid].get("text", ""),
        }
        for nid in node_ids
        if nid in node_map
    ]


def generate_answer(query: str, nodes: list, model: str = "openai/gpt-oss-120b",
                    max_chars: int = 12000) -> str:
    """Send the retrieved node texts to the LLM (via Groq) and return its answer to the query.

    Texts are cut to max_chars in total (~3k tokens) to stay under Groq's free-tier limit.
    """
    if not nodes:
        return "No relevant sections were found in the document."

    per_node = max_chars // len(nodes)
    context = "\n\n".join(
        f"[{n['node_id']}] {n['title']} (pages {n['pages']})\n{n['text'][:per_node]}"
        for n in nodes
    )

    prompt = f"""Answer the question using the document sections below.
If they explain the concept without using the exact term, summarise that explanation as the answer.
Only say you don't know if the sections are unrelated to the question.
Mention the section ids and pages you used.

Question: {query}

Sections:
{context}"""

    response = groq_client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        temperature=0,
    )
    return response.choices[0].message.content


def compact_tree(nodes, summary_chars=150) -> list:
    """Keep only id, title, page and a short summary per node, so the prompt fits Groq's token limit."""
    return [
        {
            "id": node["node_id"],
            "title": node["title"],
            "page": node["start_index"],
            **({"summary": node["summary"][:summary_chars]} if node.get("summary") else {}),
            **({"nodes": compact_tree(node["nodes"], summary_chars)} if node.get("nodes") else {}),
        }
        for node in nodes
    ]


def llm_tree_search(query: str, tree: list, model: str = "openai/gpt-oss-120b") -> dict:
    """Core PageIndex retrieval: ask the LLM (via Groq) which tree nodes can answer the query.

    Returns {"thinking": <reasoning>, "node_list": [<node_id>, ...]}.
    """
    prompt = f"""You are given a question and the tree structure of a document.
Each node has an id, title, start page and a short summary.
Find all nodes that are likely to contain the answer to the question.

Question: {query}

Document tree:
{json.dumps(compact_tree(tree), separators=(",", ":"))}

Reply only in this JSON format:
{{
  "thinking": "<your reasoning about which nodes are relevant>",
  "node_list": ["id_1", "id_2"]
}}"""

    response = groq_client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"},
        temperature=0,
    )
    result = json.loads(response.choices[0].message.content)
    return {
        "thinking": result.get("thinking", ""),
        "node_list": result.get("node_list", []),
    }


def vectorless_rag(query: str, tree: list, verbose: bool = True) -> str:
    """
    Full end-to-end PageIndex RAG pipeline:

    Step 1: LLM Tree Search   → finds relevant node_ids
    Step 2: Node Retrieval    → fetches section content
    Step 3: Answer Generation → produces cited answer
    """
    # Step 1: LLM Tree Search
    search = llm_tree_search(query, tree)
    if verbose:
        print(f"\nThinking: {search['thinking']}")
        print(f"Relevant nodes: {search['node_list']}")

    # Step 2: Node Retrieval (doc_id is set at module level below)
    nodes = fetch_node_text(doc_id, search["node_list"])
    if verbose:
        for node in nodes:
            print(f"  - [{node['node_id']}] {node['title']} (pages {node['pages']}) chars={len(node['text'])}")

    # Step 3: Answer Generation
    return generate_answer(query, nodes)


doc_id = get_or_upload_document(PDF_FILE_PATH)

# Blocks until processing is done (returns at once if already completed);
# raises PageIndexAPIError if processing failed.
print("Waiting for PageIndex to finish processing the document...")
pi_client.wait_document(doc_id)

while True:
    try:
        status_result = pi_client.get_document(doc_id=doc_id)
        status = status_result["status"]
        print(f"Document status: {status}")
        if status == "completed":
            doc_tree = pi_client.get_tree(doc_id=doc_id)
            print("Document tree fetched successfully.")
            print_tree(doc_tree["result"])
            break
        elif status == "failed":
            # SystemExit is not caught by `except Exception` below, so this stops the loop
            raise SystemExit("Document processing failed in PageIndex.")
    except Exception as e:
        print(f"Error fetching document tree: {e}. Retrying in 5 seconds...")
        time.sleep(5)