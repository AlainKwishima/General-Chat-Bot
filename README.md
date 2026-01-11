# 100% Free Tourism Chatbot

A production-ready, locally hosted RAG (Retrieval-Augmented Generation) chatbot for tourism websites. Costs **$0** to run using your own hardware.

## Features
- **Zero Cost**: Uses open-source local LLMs (Ollama) and local vector DB (Chroma).
- **Offline Capable**: Works entirely without internet after initial setup.
- **Custom Knowledge**: Scrapes and indexes your specific tourism URLs.
- **Embeddable Widget**: Vanilla JavaScript widget to drop into any site.
- **Privacy Focused**: No data leaves your machine.

## Prerequisites
- **Python 3.8+**
- **Ollama**: [Download here](https://ollama.com) (or use provided scripts)
- **RAM**: 8GB Minimum (16GB Recommended)

## Quick Start

### 1. Installation

1.  **Clone the repository** (or navigate to the folder).
2.  **Install Python dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

### 2. Setup Ollama (The Brain)

**Windows:**
Right-click `setup_ollama.ps1` and "Run with PowerShell".

**Mac/Linux:**
```bash
chmod +x setup_ollama.sh
./setup_ollama.sh
```

*This will install Ollama and pull the `llama3.2` model (lightweight, ~2GB).*

### 3. Configure Knowledge Base

1.  Edit `urls.txt` and add the websites you want to scrape (one URL per line).
2.  Run the **Ingestion Script**:
    ```bash
    python ingest.py
    ```
    *This creates a local `chroma_db` folder with your indexed data.*

### 4. Run the Backend

Start the Flask API server:
```bash
python app.py
```
*Server runs on `http://localhost:5000`.*

### 5. Use the Chatbot

Open `chat-widget.html` in your browser. You should see the tourism chat widget. 
Ask questions based on the content you scraped!

---

## Deployment Options (100% Free)

### Option A: Local Hosting (Recommended)
Since this uses local LLMs, the best performance/price ratio is **your own laptop/server**.
Simply keep the existing setup running.

### Option B: Public Access via Ngrok
To show your client or friend without deploying to a server:
1.  [Install Ngrok](https://ngrok.com/download) (Free account).
2.  Run: `ngrok http 5000`
3.  Update `const API_URL` in `static/widget.js` to your new `https://....ngrok-free.app` URL.

### Option C: Cloud Free Tiers (Railway/Render)
> **IMPORTANT:** Free tiers (512MB RAM) **CANNOT** run the LLM (Llama 3.2). 
> You can host the *backend (Flask)* on Render, but it must connect to a remote Ollama instance (e.g., your home PC via Ngrok).

**To deploy Flask to Render:**
1.  Push code to GitHub.
2.  Create new Web Service on Render.
3.  Set Build Command: `pip install -r requirements.txt`
4.  Set Start Command: `gunicorn app:app`
5.  Set Environment Variable `OLLAMA_HOST` to your Ngrok URL (e.g., `https://my-home-pc.ngrok.io`).

## Customization

- **Change Model**: Edit `.env` or `app.py` to use `mistral` or `gemma`.
- **Change Colors**: Edit `static/style.css` variables (`--tc-primary`).
- **Reset Memory**: Send a POST to `/reset`.

## Troubleshooting

- **"Error connecting to Ollama"**: Ensure `ollama serve` is running in a separate terminal.
- **Slow Responses**: Your CPU might be slow. Try closing other apps or use a smaller model (`ollama pull tinyllama`).
- **Scraping Errors**: Some sites block scrapers. Check `urls.txt` and try different URLs.
