
import os
from dotenv import load_dotenv
from mem0 import MemoryClient


load_dotenv()


if not os.getenv("OPENAI_API_KEY"):
    raise ValueError("OPENAI_API_KEY is not set in the environment variables.")


if not os.getenv("MEM0_API_KEY"):
    raise ValueError("MEM0_API_KEY is not set in the environment variables.")


client = MemoryClient(api_key=os.getenv("MEM0_API_KEY"))


messages = [
    {"role": "user", "content": "I'm a vegetarian and allergic to nuts."},
    {"role": "assistant", "content": "Got it! I'll remember your dietary preferences."}
]
client.add(messages, user_id="user123")

memories = client.get_all(filters={"user_id": "user123"})
if not memories["results"]:
    print("No memories found for user_id '123'.")
for m in memories["results"]:
    print(m["memory"])