#!/bin/bash

# Free Tourism Chatbot - Ollama Setup Script (Linux/Mac)

echo "Starting Ollama setup..."

# Check if Ollama is already installed
if command -v ollama &> /dev/null; then
    echo "Ollama is already installed."
else
    echo "Installing Ollama..."
    curl -fsSL https://ollama.com/install.sh | sh
fi

echo "Starting Ollama server..."
# Start Ollama in the background if not running
if ! pgrep -x "ollama" > /dev/null; then
    ollama serve &
    # Wait for server to start
    echo "Waiting for Ollama to start..."
    sleep 5
else
    echo "Ollama server is already running."
fi

# Pull the requested model (Llama 3.2 is lightweight and free)
MODEL_NAME="llama3.2"
echo "Pulling model: $MODEL_NAME..."
ollama pull $MODEL_NAME

echo "Setup complete! You can now run the backend."
echo "Note: Ensure 'ollama serve' is running in the background when you use the app."
