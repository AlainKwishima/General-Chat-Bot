# Free Tourism Chatbot - Ollama Setup Script (Windows)

Write-Host "Starting Ollama setup..."

# Check if Ollama is installed
if (Get-Command ollama -ErrorAction SilentlyContinue) {
    Write-Host "Ollama is already installed."
} else {
    Write-Host "Downloading Ollama installer..."
    $installerUrl = "https://ollama.com/download/OllamaSetup.exe"
    $installerPath = "$env:TEMP\OllamaSetup.exe"
    Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath
    
    Write-Host "Installing Ollama... Please follow the prompts."
    Start-Process -FilePath $installerPath -Wait
    
    # Reload environment variables
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}

Write-Host "Verifying Ollama installation..."
if (Get-Command ollama -ErrorAction SilentlyContinue) {
    Write-Host "Ollama installed successfully."
    
    # Pull the model
    $modelName = "llama3.2"
    Write-Host "Pulling model: $modelName..."
    ollama pull $modelName
    
    Write-Host "Setup complete!"
} else {
    Write-Host "Error: Ollama installation failed or not found in PATH."
    Write-Host "Please restart your terminal or computer if you just installed it."
}
