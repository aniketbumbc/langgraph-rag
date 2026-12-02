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