# Use Python 3.9 base image
FROM python:3.9-slim

# Install system dependencies and curl for installing Ollama
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Ollama
RUN curl -fsSL https://ollama.com/install.sh | sh

# Set working directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port (Cloud providers often use 8080 or PORT env var)
ENV PORT=5000
EXPOSE $PORT

# Start script: Start Ollama in background, pull model, then start Flask
# Note: pulling text embedding model inside container might take time on first run
COPY start_railway.sh .
RUN chmod +x start_railway.sh

CMD ["./start_railway.sh"]
