import os
import time
import uuid
from flask import Flask, request, jsonify, Response, stream_with_context
from flask_cors import CORS
import chromadb
from sentence_transformers import SentenceTransformer
import ollama
import sys

# Configuration
CHROMA_PATH = "chroma_db"
COLLECTION_NAME = "tourism_data"
MODEL_NAME = "all-MiniLM-L6-v2"
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "tinyllama")

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize Global Resources
print("Loading embedding model...")
embedder = SentenceTransformer(MODEL_NAME)

print("Connecting to ChromaDB...")
chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
collection = chroma_client.get_or_create_collection(name=COLLECTION_NAME)

# Simple in-memory session storage
# Structure: { session_id: [ {"role": "user", "content": "..."}, ... ] }
sessions = {}

def get_context(query, n_results=2):
    """Retrieves relevant context from ChromaDB."""
    query_embedding = embedder.encode([query]).tolist()
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=n_results
    )
    
    if not results['documents'] or not results['documents'][0]:
        return ""
        
    return "\n\n".join(results['documents'][0])

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "model": OLLAMA_MODEL})

@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    user_message = data.get('message', '')
    session_id = data.get('sessionId')

    if not user_message:
        return jsonify({"error": "Message is required"}), 400

    if not session_id:
        session_id = str(uuid.uuid4())
        sessions[session_id] = []

    # Get relevant context from vector DB
    context = get_context(user_message)
    
    # Construct the system prompt with context
    system_prompt = f"""You are a helpful tourism assistant for Empirical Tours. 
Use ONLY the following context to answer the user's question. 
If the answer is not in the context, say "I don't have that information." 
Do not make up facts. Keep your answer SHORT and CONCISE (max 2 sentences).

Context:
{context}
"""

    # Prepare message history for Ollama
    # We keep a sliding window of the last 10 messages to keep context without exploding tokens
    history = sessions.get(session_id, [])[-10:]
    
    messages = [
        {'role': 'system', 'content': system_prompt}
    ] + history + [
        {'role': 'user', 'content': user_message}
    ]

    def generate():
        full_response = ""
        try:
            # Stream response from Ollama
            stream = ollama.chat(model=OLLAMA_MODEL, messages=messages, stream=True)
            
            for chunk in stream:
                content = chunk['message']['content']
                if content:
                    full_response += content
                    yield content
                    
            # Update history after full generation (simple append)
            if session_id in sessions:
                sessions[session_id].append({'role': 'user', 'content': user_message})
                sessions[session_id].append({'role': 'assistant', 'content': full_response})
                
        except Exception as e:
            yield f"Error connecting to Ollama: {str(e)}. Make sure Ollama is running."

    return Response(stream_with_context(generate()), mimetype='text/plain')

@app.route('/reset', methods=['POST'])
def reset():
    data = request.json
    session_id = data.get('sessionId')
    if session_id and session_id in sessions:
        sessions[session_id] = []
    return jsonify({"status": "cleared", "sessionId": session_id})

# --- Admin Endpoints ---

@app.route('/api/info', methods=['GET'])
def get_info_file():
    """Reads content of info.txt"""
    try:
        if os.path.exists("info.txt"):
            with open("info.txt", "r", encoding="utf-8") as f:
                content = f.read()
            return jsonify({"content": content})
        else:
            return jsonify({"content": ""})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/info', methods=['POST'])
def update_info_file():
    """Updates content of info.txt"""
    data = request.json
    content = data.get('content', '')
    try:
        with open("info.txt", "w", encoding="utf-8") as f:
            f.write(content)
        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ingest', methods=['POST'])
def trigger_ingest():
    """Triggers the ingestion script"""
    import subprocess
    try:
        # Run ingest.py as a subprocess
        result = subprocess.run([sys.executable, "ingest.py"], capture_output=True, text=True)
        
        # Re-initialize collection to pick up new data immediately if possible
        # Ideally, we should restart the app, but reloading the client connection might work for new queries
        # Note: Chroma PersistentClient usually sees changes on disk.
        
        return jsonify({
            "status": "success", 
            "output": result.stdout,
            "error": result.stderr
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('FLASK_PORT', 5000))
    print(f"Starting server on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
