import os
import requests
from bs4 import BeautifulSoup
import chromadb
from sentence_transformers import SentenceTransformer
import uuid
import sys

# Configuration
CHROMA_PATH = "chroma_db"
COLLECTION_NAME = "tourism_data"
MODEL_NAME = "all-MiniLM-L6-v2"
URLS_FILE = "urls.txt"

def get_urls():
    """Reads URLs from the configuration file."""
    if not os.path.exists(URLS_FILE):
        print(f"Error: {URLS_FILE} not found.")
        return []
    
    with open(URLS_FILE, 'r') as f:
        return [line.strip() for line in f if line.strip() and not line.startswith('#')]

def scrape_url(url):
    """Scrapes text content from a given URL."""
    try:
        print(f"Scraping {url}...")
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Remove script and style elements
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.decompose()
            
        # Get text
        text = soup.get_text()
        
        # Break into lines and remove leading/trailing space on each
        lines = (line.strip() for line in text.splitlines())
        # Break multi-headlines into a line each
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        # Drop blank lines
        text = '\n'.join(chunk for chunk in chunks if chunk)
        
        return text
    except Exception as e:
        print(f"Failed to scrape {url}: {e}")
        return None

def chunk_text(text, chunk_size=1000, overlap=200):
    """Splits text into overlapping chunks."""
    if not text:
        return []
        
    chunks = []
    start = 0
    text_len = len(text)
    
    while start < text_len:
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start += (chunk_size - overlap)
        
    return chunks

def main():
    urls = get_urls()
    if not urls:
        print("No URLs found to ingest.")
        return

    print("Initializing embedding model (this may take a moment)...")
    model = SentenceTransformer(MODEL_NAME)
    
    print(f"Initializing ChromaDB at {CHROMA_PATH}...")
    client = chromadb.PersistentClient(path=CHROMA_PATH)
    
    # Delete existing collection if we want a fresh start, or get/create
    # For this script we'll get or create
    collection = client.get_or_create_collection(name=COLLECTION_NAME)

    print(f"Processing {len(urls)} URLs...")
    
    total_chunks = 0
    
    for url in urls:
        raw_text = scrape_url(url)
        if not raw_text:
            continue
            
        chunks = chunk_text(raw_text)
        
        if not chunks:
            continue
            
        # Create embeddings
        print(f"  - Generating embeddings for {len(chunks)} chunks...")
        embeddings = model.encode(chunks)
        
        # Prepare data for ChromaDB
        ids = [f"{url}_{i}_{str(uuid.uuid4())[:8]}" for i in range(len(chunks))]
        metadatas = [{"source": url, "chunk_index": i, "type": "web"} for i in range(len(chunks))]
        
        # Add to collection
        collection.add(
            documents=chunks,
            embeddings=embeddings.tolist(),
            metadatas=metadatas,
            ids=ids
        )
        
        total_chunks += len(chunks)
        print(f"  - Indexed {len(chunks)} chunks from {url}")

    # Process info.txt
    info_file = "info.txt"
    if os.path.exists(info_file):
        print(f"Processing local file: {info_file}...")
        try:
            with open(info_file, 'r', encoding='utf-8') as f:
                info_text = f.read()
            
            if info_text.strip():
                info_chunks = chunk_text(info_text)
                if info_chunks:
                    print(f"  - Generating embeddings for {len(info_chunks)} chunks from info.txt...")
                    info_embeddings = model.encode(info_chunks)
                    
                    ids = [f"info_txt_{i}_{str(uuid.uuid4())[:8]}" for i in range(len(info_chunks))]
                    metadatas = [{"source": "info.txt", "chunk_index": i, "type": "local_file"} for i in range(len(info_chunks))]
                    
                    collection.add(
                        documents=info_chunks,
                        embeddings=info_embeddings.tolist(),
                        metadatas=metadatas,
                        ids=ids
                    )
                    total_chunks += len(info_chunks)
                    print(f"  - Indexed {len(info_chunks)} chunks from {info_file}")
        except Exception as e:
            print(f"Error processing {info_file}: {e}")

    print(f"\nIngestion complete! Total chunks indexed: {total_chunks}")

if __name__ == "__main__":
    main()
