@echo off
echo Starting Empirical Tours Chatbot...
echo.
echo 1. Checking for Ollama...
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I /N "ollama.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo    Ollama is running.
) else (
    echo    Starting Ollama...
    start /B ollama serve
)

echo.
echo 2. Starting Chatbot Server...
echo    Access the chat widget at: http://localhost:5000/chat-widget.html
echo.
python app.py
pause
