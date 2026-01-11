#!/bin/bash

# Start Ollama in the background
ollama serve &

# Wait for Ollama to wake up
echo "Waiting for Ollama..."
sleep 5

# Pull the tinyllama model (since it's small enough for container start)
echo "Pulling tinyllama..."
ollama pull tinyllama

# Start Flask App
echo "Starting Flask..."
python app.py
