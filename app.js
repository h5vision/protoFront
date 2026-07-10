document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const sidebar = document.getElementById('sidebar');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');
    const openSidebarBtn = document.getElementById('openSidebarBtn');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatContainer = document.getElementById('chatContainer');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const messagesWrapper = document.getElementById('messagesWrapper');
    const suggestionCards = document.querySelectorAll('.suggestion-card');
    const newChatBtn = document.getElementById('newChatBtn');

    // Sidebar Toggle
    closeSidebarBtn.addEventListener('click', () => {
        sidebar.classList.add('closed');
    });

    openSidebarBtn.addEventListener('click', () => {
        sidebar.classList.remove('closed');
        if (window.innerWidth <= 768) {
            sidebar.classList.add('open');
        }
    });

    // Auto-resize textarea
    messageInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
        
        // Enable/disable send button
        if (this.value.trim().length > 0) {
            sendBtn.removeAttribute('disabled');
        } else {
            sendBtn.setAttribute('disabled', 'true');
        }
    });

    // Handle pressing Enter to send (Shift+Enter for new line)
    messageInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (this.value.trim().length > 0) {
                sendMessage();
            }
        }
    });

    // Send Button Click
    sendBtn.addEventListener('click', () => {
        if (messageInput.value.trim().length > 0) {
            sendMessage();
        }
    });

    // Suggestion Cards Click
    suggestionCards.forEach(card => {
        card.addEventListener('click', () => {
            const primaryText = card.querySelector('.primary').innerText;
            messageInput.value = primaryText;
            messageInput.dispatchEvent(new Event('input'));
            sendMessage();
        });
    });

    // New Chat Button
    newChatBtn.addEventListener('click', () => {
        messagesWrapper.innerHTML = '';
        messagesWrapper.style.display = 'none';
        welcomeScreen.style.display = 'flex';
        messageInput.value = '';
        messageInput.style.height = 'auto';
        sendBtn.setAttribute('disabled', 'true');
    });

    // Send Message Function
    async function sendMessage() {
        const text = messageInput.value.trim();
        if (!text) return;

        // Hide welcome screen if it's the first message
        if (welcomeScreen.style.display !== 'none') {
            welcomeScreen.style.display = 'none';
            messagesWrapper.style.display = 'flex';
        }

        // Add User Message
        appendMessage('user', text);
        
        // Reset input
        messageInput.value = '';
        messageInput.style.height = 'auto';
        sendBtn.setAttribute('disabled', 'true');
        
        // Scroll to bottom
        scrollToBottom();

        // Add Loading Indicator
        const loadingId = addTypingIndicator();
        scrollToBottom();

        try {
            const response = await fetch('/test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // Remove loading indicator
            removeTypingIndicator(loadingId);
            
            // JSON 응답 구조에 따라 데이터 추출 (예: data.reply, data.response, data.message 등)
            const responseText = data.reply || data.response || data.message || JSON.stringify(data);
            appendMessage('assistant', responseText);
            scrollToBottom();

        } catch (error) {
            removeTypingIndicator(loadingId);
            appendMessage('assistant', '죄송합니다. 서버와 통신 중 오류가 발생했습니다. (FastAPI 백엔드가 연결되어 있는지 확인해주세요.)');
            scrollToBottom();
        }
    }

    // Append Message to UI
    function appendMessage(role, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        
        if (role === 'user') {
            avatarDiv.innerHTML = '<i class="ph ph-user"></i>';
        } else {
            avatarDiv.innerHTML = '<i class="ph-fill ph-sparkle"></i>';
        }

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Simple markdown parsing for the mock response
        if (role === 'assistant') {
            contentDiv.innerHTML = parseMarkdown(content);
        } else {
            contentDiv.textContent = content;
        }

        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(contentDiv);
        
        messagesWrapper.appendChild(messageDiv);
    }

    // Add Typing Indicator
    function addTypingIndicator() {
        const id = 'typing-' + Date.now();
        const messageDiv = document.createElement('div');
        messageDiv.className = `message assistant`;
        messageDiv.id = id;
        
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <i class="ph-fill ph-sparkle"></i>
            </div>
            <div class="message-content" style="background-color: transparent;">
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;
        
        messagesWrapper.appendChild(messageDiv);
        return id;
    }

    // Remove Typing Indicator
    function removeTypingIndicator(id) {
        const element = document.getElementById(id);
        if (element) {
            element.remove();
        }
    }

    // Scroll to Bottom
    function scrollToBottom() {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    // Simple Markdown Parser for Mock Responses
    function parseMarkdown(text) {
        // Convert code blocks
        text = text.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
        // Convert inline code
        text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
        // Convert bold
        text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        // Convert newlines to paragraphs
        const paragraphs = text.split('\n\n').filter(p => p.trim() !== '');
        return paragraphs.map(p => {
            if (p.startsWith('<pre>')) return p;
            return `<p>${p.replace(/\n/g, '<br>')}</p>`;
        }).join('');
    }

    // Mock Response Generator
    function generateMockResponse(text) {
        if (text.includes('FastAPI') || text.includes('파이썬')) {
            return `FastAPI 백엔드와 연동하는 기본적인 코드는 다음과 같습니다:\n\n\`\`\`python\nfrom fastapi import FastAPI\nfrom pydantic import BaseModel\nfrom fastapi.middleware.cors import CORSMiddleware\n\napp = FastAPI()\n\napp.add_middleware(\n    CORSMiddleware,\n    allow_origins=["*"],\n    allow_methods=["*"],\n    allow_headers=["*"],\n)\n\nclass ChatRequest(BaseModel):\n    message: str\n\n@app.post("/api/chat")\nasync def chat(request: ChatRequest):\n    # 여기에 AI 모델 추론 로직 추가\n    return {"reply": f"'{request.message}'에 대한 AI의 답변입니다."}\n\`\`\`\n\n이 코드를 실행하려면 \`uvicorn main:app --reload\` 명령어를 사용하세요.`;
        } else if (text.includes('안녕')) {
            return '안녕하세요! 저는 AI 어시스턴트입니다. 무엇을 도와드릴까요?';
        } else {
            return `말씀하신 "${text}"에 대한 처리를 준비 중입니다. 현재는 데모 버전이므로 실제 API가 연결되면 더 정확한 답변을 드릴 수 있습니다!`;
        }
    }
});
