import requests
from bs4 import BeautifulSoup

url = "https://empiricaltour.com/"
headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
}

try:
    print(f"Fetching {url}...")
    response = requests.get(url, headers=headers, timeout=10)
    print(f"Status Code: {response.status_code}")
    
    soup = BeautifulSoup(response.content, 'html.parser')
    
    # Remove script and style elements
    for script in soup(["script", "style", "nav", "footer", "header"]):
        script.decompose()
        
    text = soup.get_text()
    
    # Process text like ingest.py
    lines = (line.strip() for line in text.splitlines())
    chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
    text = '\n'.join(chunk for chunk in chunks if chunk)
    
    print("\n--- EXTRACTED TEXT START ---")
    print(text[:1000])  # Print first 1000 chars
    print("--- EXTRACTED TEXT END ---")
    print(f"\nTotal length: {len(text)} characters")
    
except Exception as e:
    print(f"Error: {e}")
