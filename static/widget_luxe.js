(function () {
    // Configuration
    const API_URL = 'http://localhost:5000'; // Adjust if needed
    const WIDGET_ID = 'luxe-chat-widget-container';
    const PRIMARY_COLOR = '#00674b'; // New Green Color

    // Dependencies (Inject if missing)
    function loadDependency(tag, url, attr, value) {
        if (!document.querySelector(`${tag}[${attr}="${value}"]`)) {
            const el = document.createElement(tag);
            el.setAttribute(attr, value);
            if (tag === 'link') { el.rel = 'stylesheet'; el.href = url; }
            if (tag === 'script') { el.src = url; }
            document.head.appendChild(el);
        }
    }

    loadDependency('link', 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap', 'href', 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
    loadDependency('link', 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@48,400,0,0', 'href', 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@48,400,0,0');

    // UI Template
    const html = `
    <!-- Floating Launcher -->
    <button id="luxe-launcher" class="fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full text-white shadow-xl hover:scale-105 transition-transform duration-300" style="background-color: ${PRIMARY_COLOR};">
        <span class="material-symbols-outlined text-3xl">chat_bubble</span>
    </button>

    <!-- Chat Window -->
    <div id="luxe-window" class="fixed bottom-6 right-6 z-50 w-full max-w-[380px] sm:bottom-8 sm:right-8 transform transition-all duration-300 origin-bottom-right scale-0 opacity-0 pointer-events-none">
        <div class="flex h-[600px] max-h-[80vh] w-full flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5">
            <!-- Header -->
            <div class="relative flex items-center justify-between border-b border-[#f5f3f0] bg-white p-4">
                <div class="flex items-center gap-3">
                    <div class="relative h-10 w-10 shrink-0">
                        <div class="h-full w-full rounded-full bg-cover bg-center border border-gray-100" style="background-image: url('assets/logo.png');"></div>
                        <div class="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500"></div>
                    </div>
                    <div>
                        <h3 class="text-base font-bold text-[#181611]">Travel Guide</h3>
                        <p class="text-xs font-medium text-gray-500">Online now</p>
                    </div>
                </div>
                <div class="flex gap-2 text-gray-400">
                    <button id="luxe-close" class="rounded-full p-1 hover:bg-gray-100 hover:text-gray-600 transition-colors">
                        <span class="material-symbols-outlined text-[20px]">close</span>
                    </button>
                </div>
            </div>

            <!-- Messages -->
            <div id="luxe-messages" class="flex-1 overflow-y-auto bg-white p-4 space-y-4">
                <div class="flex items-end gap-3">
                    <div class="h-8 w-8 shrink-0 rounded-full bg-cover bg-center border border-gray-100" style="background-image: url('assets/logo.png');"></div>
                    <div class="flex flex-col gap-1">
                        <span class="ml-1 text-xs text-gray-400">Travel Guide</span>
                        <div class="max-w-[280px] rounded-2xl rounded-tl-none bg-[#f8f7f5] px-4 py-3 text-sm text-[#181611]">
                            <p>Hello! I'm your Empirical Tours AI concierge. 👋 Where are you dreaming of going today?</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Input -->
            <div class="flex flex-col border-t border-[#f5f3f0] bg-white">
                <div class="flex items-center gap-2 p-3">
                    <div class="flex flex-1 items-center rounded-full bg-[#f8f7f5] px-4 py-2">
                        <input id="luxe-input" class="w-full bg-transparent text-sm text-[#181611] placeholder-gray-400 focus:outline-none border-none p-0" placeholder="Type a message..." type="text"/>
                    </div>
                    <!-- Stop Button (Hidden by default) -->
                     <button id="luxe-stop" class="hidden flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600 shadow-md hover:bg-red-200 transition-colors" title="Stop generating">
                        <span class="material-symbols-outlined text-[20px]">stop_circle</span>
                    </button>
                    <!-- Send Button -->
                    <button id="luxe-send" class="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md transition-colors disabled:opacity-50" style="background-color: ${PRIMARY_COLOR};">
                        <span class="material-symbols-outlined text-[20px] ml-0.5">send</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
    `;

    const container = document.createElement('div');
    container.id = WIDGET_ID;
    container.innerHTML = html;
    document.body.appendChild(container);

    // Logic
    const launcher = document.getElementById('luxe-launcher');
    const windowEl = document.getElementById('luxe-window');
    const closeBtn = document.getElementById('luxe-close');
    const messagesEl = document.getElementById('luxe-messages');
    const inputEl = document.getElementById('luxe-input');
    const sendBtn = document.getElementById('luxe-send');
    const stopBtn = document.getElementById('luxe-stop');

    let isOpen = false;
    let abortController = null;
    let sessionId = localStorage.getItem('luxe_session_id') || Math.random().toString(36).substring(7);
    localStorage.setItem('luxe_session_id', sessionId);

    function toggleChat() {
        isOpen = !isOpen;
        if (isOpen) {
            windowEl.classList.remove('scale-0', 'opacity-0', 'pointer-events-none');
            windowEl.classList.add('scale-100', 'opacity-100', 'pointer-events-auto');
            launcher.classList.add('scale-0', 'opacity-0');
            setTimeout(() => inputEl.focus(), 300);
        } else {
            windowEl.classList.remove('scale-100', 'opacity-100', 'pointer-events-auto');
            windowEl.classList.add('scale-0', 'opacity-0', 'pointer-events-none');
            launcher.classList.remove('scale-0', 'opacity-0');
        }
    }

    function addMessage(text, isUser) {
        const div = document.createElement('div');
        if (isUser) {
            div.className = "flex items-end justify-end gap-3 animate-in fade-in slide-in-from-bottom-2";
            div.innerHTML = `
                <div class="flex flex-col items-end gap-1">
                    <div class="max-w-[280px] rounded-2xl rounded-tr-none px-4 py-3 text-sm font-medium text-white shadow-sm" style="background-color: ${PRIMARY_COLOR};">
                        <p>${text}</p>
                    </div>
                </div>
            `;
        } else {
            div.className = "flex items-end gap-3 animate-in fade-in slide-in-from-bottom-2";
            div.innerHTML = `
                <div class="h-8 w-8 shrink-0 rounded-full bg-cover bg-center border border-gray-100" style="background-image: url('assets/logo.png');"></div>
                <div class="flex flex-col gap-1">
                    <div class="max-w-[280px] rounded-2xl rounded-tl-none bg-[#f8f7f5] px-4 py-3 text-sm text-[#181611]">
                        <p>${text}</p>
                    </div>
                </div>
            `;
        }
        messagesEl.appendChild(div);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return div;
    }

    function addTypingIndicator() {
        const div = document.createElement('div');
        div.id = 'luxe-typing';
        div.className = "flex items-end gap-3 animate-pulse";
        div.innerHTML = `
            <div class="h-8 w-8 shrink-0 rounded-full bg-cover bg-center border border-gray-100" style="background-image: url('assets/logo.png');"></div>
            <div class="flex h-10 w-16 items-center gap-1 rounded-2xl rounded-tl-none bg-[#f8f7f5] px-4 py-3">
                <div class="h-2 w-2 rounded-full bg-gray-400"></div>
                <div class="h-2 w-2 rounded-full bg-gray-400"></div>
                <div class="h-2 w-2 rounded-full bg-gray-400"></div>
            </div>
        `;
        messagesEl.appendChild(div);
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function removeTypingIndicator() {
        const el = document.getElementById('luxe-typing');
        if (el) el.remove();
    }

    function setGeneratingState(isGenerating) {
        if (isGenerating) {
            sendBtn.classList.add('hidden');
            stopBtn.classList.remove('hidden');
            inputEl.disabled = true;
        } else {
            sendBtn.classList.remove('hidden');
            stopBtn.classList.add('hidden');
            inputEl.disabled = false;
            inputEl.focus();
        }
    }

    async function sendMessage() {
        const text = inputEl.value.trim();
        if (!text) return;

        inputEl.value = '';
        addMessage(text, true);
        addTypingIndicator();
        setGeneratingState(true);

        // Init AbortController
        abortController = new AbortController();

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text, sessionId: sessionId }),
                signal: abortController.signal
            });

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            removeTypingIndicator();

            // Create a message bubble that we will append to
            const botMsgContainer = document.createElement('div');
            botMsgContainer.className = "flex items-end gap-3 animate-in fade-in slide-in-from-bottom-2";
            botMsgContainer.innerHTML = `
                <div class="h-8 w-8 shrink-0 rounded-full bg-cover bg-center border border-gray-100" style="background-image: url('assets/logo.png');"></div>
                <div class="flex flex-col gap-1">
                    <div class="max-w-[280px] rounded-2xl rounded-tl-none bg-[#f8f7f5] px-4 py-3 text-sm text-[#181611]">
                        <p class="response-text"></p>
                    </div>
                </div>
            `;
            messagesEl.appendChild(botMsgContainer);
            const p = botMsgContainer.querySelector('.response-text');
            let fullText = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value);
                fullText += chunk;
                p.textContent = fullText;
                messagesEl.scrollTop = messagesEl.scrollHeight;
            }

        } catch (error) {
            removeTypingIndicator();
            if (error.name === 'AbortError') {
                addMessage("...Generation stopped.", false);
            } else {
                addMessage("Sorry, I'm having trouble connecting to the server.", false);
            }
        } finally {
            abortController = null;
            setGeneratingState(false);
        }
    }

    function stopGeneration() {
        if (abortController) {
            abortController.abort();
        }
    }

    launcher.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', toggleChat);
    sendBtn.addEventListener('click', sendMessage);
    stopBtn.addEventListener('click', stopGeneration);
    inputEl.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

})();
