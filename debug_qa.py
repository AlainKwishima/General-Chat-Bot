import chromadb
from sentence_transformers import SentenceTransformer

CHROMA_PATH = "chroma_db"
COLLECTION_NAME = "tourism_data"
MODEL_NAME = "all-MiniLM-L6-v2"

print("Loading model...")
model = SentenceTransformer(MODEL_NAME)

print("Connecting to DB...")
client = chromadb.PersistentClient(path=CHROMA_PATH)
collection = client.get_collection(name=COLLECTION_NAME)

query = "empirical tours"
print(f"\nQuerying: '{query}'")

query_embed = model.encode([query]).tolist()
results = collection.query(query_embeddings=query_embed, n_results=3)

print("\n--- RESULTS ---")
if results['documents']:
    for i, doc in enumerate(results['documents'][0]):
        print(f"\nResult {i+1}:")
        print(doc[:200] + "...")
else:
    print("No results found.")
