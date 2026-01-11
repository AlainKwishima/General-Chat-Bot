(function() {
    // Configuration
    const API_URL = 'http://localhost:5000'; // Adjust if deployed elsewhere
    const WIDGET_ID = 'tc-widget-container';
    
    // Inject CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `${API_URL}/static/style.css`;
    document.head.appendChild(link);

    // HTML Template
    const html = `
        <div id="tc-launcher">
            <svg viewBox="0 0 24 24">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
            </svg>
        </div>
        <div id="tc-window">
            <div id="tc-header">
                <span>Tourism Assistant</span>
                <button id="tc-close-btn">&times;</button>
            </div>
            <div id="tc-messages"></div>
            <div id="tc-input-area">
                <input type="text" id="tc-input" placeholder="Ask about our tours..." />
                <button id="tc-send-btn">Send</button>
            </div>
        </div>
    `;

    // Inject Widget Container
    const container = document.createElement('div');
    container.id = WIDGET_ID;
    container.innerHTML = html;
    document.body.appendChild(container);

    // Elements
    const launcher = document.getElementById('tc-launcher');
    const windowEl = document.getElementById('tc-window');
    const closeBtn = document.getElementById('tc-close-btn');
    const messagesEl = document.getElementById('tc-messages');
    const inputEl = document.getElementById('tc-input');
    const sendBtn = document.getElementById('tc-send-btn');

    // State
    let isOpen = false;
    let sessionId = localStorage.getItem('tc_session_id') || generateUUID();
    localStorage.setItem('tc_session_id', sessionId);

    // Functions
    function toggleChat() {
        isOpen = !isOpen;
        if (isOpen) {
            windowEl.classList.add('open');
            inputEl.focus();
        } else {
            windowEl.classList.remove('open');
        }
    }

    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    function addMessage(text, sender) {
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('tc-message', sender === 'user' ? 'tc-user' : 'tc-bot');
        msgDiv.textContent = text;
        messagesEl.appendChild(msgDiv);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return msgDiv;
    }

    async function sendMessage() {
        const text = inputEl.value.trim();
        if (!text) return;

        // Clear input and disable
        inputEl.value = '';
        inputEl.disabled = true;
        sendBtn.disabled = true;

        addMessage(text, 'user');

        // Create placeholder for bot response
        const botMsgDiv = addMessage('...', 'bot');
        let fullResponse = '';

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message: text,
                    sessionId: sessionId
                })
            });

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            botMsgDiv.textContent = ''; // Clear loading dots

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                const chunk = decoder.decode(value);
                fullResponse += chunk;
                botMsgDiv.textContent = fullResponse;
                messagesEl.scrollTop = messagesEl.scrollHeight;
            }

        } catch (error) {
            botMsgDiv.textContent = "Sorry, I'm having trouble connecting to the server. Please make sure the backend is running.";
            console.error('Chat error:', error);
        } finally {
            inputEl.disabled = false;
            sendBtn.disabled = false;
            inputEl.focus();
        }
    }

    // Event Listeners
    launcher.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);
    
    sendBtn.addEventListener('click', sendMessage);
    
    inputEl.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    // Initial greeting if empty
    if (messagesEl.children.length === 0) {
        addMessage("Hello! I'm your offline tourism assistant. How can I help you today?", 'bot');
    }

})();
