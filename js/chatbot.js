/* ════════════════════════════════════════
   KE · AI Business Chatbot — chatbot.js
   Updated for backend API integration
   Uses SSE streaming from /api/chat
═══════════════════════════════════════ */

// ── Configuration ──
const API_BASE = window.__ENV?.API_BASE_URL || `${window.location.origin}/api`;
const CHAT_API = `${API_BASE}/chat`;
const CONVERSATIONS_API = `${API_BASE}/chat/conversations`;
const MODELS_API = `${API_BASE}/chat/models`;

// ── State ──
let currentConversationId = null;
let chatHistory = []; // Array of { role: 'user'|'assistant', content: string }
let isStreaming = false;
let streamBuffer = '';
let micRecognition = null;
let isMicActive = false;
let historyPanelOpen = false;
let attachedFile = null;   // File object when user selects a file

// Add at the top of chatbot.js after the configuration section
function checkAccessLevel() {
    const token = localStorage.getItem('ess_token');
    if (!token) return false;
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        if (accessLevel === 'standard') {
            // Redirect Standard users away from chatbot page
            window.location.href = 'GEI.html';
            return false;
        }
        return true;
    } catch (e) {
        return false;
    }
}


// Add this function to check access level and hide/show nav items
function applyAccessLevelRestrictions() {
    const token = localStorage.getItem('ess_token');
    if (!token) return;
    
    // Decode JWT to get access_level
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        
        // Elements to hide for Standard users
        const proOnlyNavItems = [
            { selector: '.nav-item[onclick*="SNA.html"], .ns-item[href*="SNA.html"]', name: 'SNA' },
            { selector: '.nav-item[onclick*="chatbot.html"], .ns-item[href*="chatbot.html"]', name: 'Chatbot' },
        ];
        
        // For kumu_eda.html - hide EDA and Looker sections for Standard users
        if (window.location.pathname.includes('kumu_eda.html')) {
            const edaSection = document.getElementById('section-eda');
            const lookerSection = document.getElementById('section-looker');
            if (accessLevel === 'standard') {
                if (edaSection) edaSection.style.display = 'none';
                if (lookerSection) lookerSection.style.display = 'none';
            }
        }
        
        // Hide nav items for Standard users
        if (accessLevel === 'standard') {
            proOnlyNavItems.forEach(item => {
                document.querySelectorAll(item.selector).forEach(el => {
                    el.style.display = 'none';
                });
            });
        }
        
        // Store access level for other checks
        window.userAccessLevel = accessLevel;
        
    } catch (e) {
        console.error('Failed to decode token:', e);
    }
}

/* ─────────────── AUTH TOKEN ─────────────── */
function getAuthToken() {
    return localStorage.getItem('ess_token') 
        || localStorage.getItem('authToken') 
        || localStorage.getItem('token') 
        || sessionStorage.getItem('authToken') 
        || sessionStorage.getItem('token') 
        || '';
}

// Check if user is authenticated
function isAuthenticated() {
    const token = getAuthToken();
    return !!token;
}

// Redirect to login if not authenticated
function requireAuth() {
    //if (!isAuthenticated()) {
    //   window.location.href = 'index.html';
    //    return false;
    //}
    return true;
}

function handleFileSelect(input) {
    const file = input.files[0];
    if (!file) return;
    attachedFile = file;
    document.getElementById('file-preview').style.display = 'flex';
    document.getElementById('file-preview-name').textContent =
        file.name.length > 28 ? file.name.substring(0, 25) + '...' : file.name;
    document.getElementById('attach-btn').classList.add('has-file');
    // Reset input so same file can be re-selected
    input.value = '';
}

function clearAttachment() {
    attachedFile = null;
    document.getElementById('file-preview').style.display = 'none';
    document.getElementById('attach-btn').classList.remove('has-file');
}


/* ─────────────── USER PROFILE SYNC ─────────────── */
async function loadUserData() {
    if (!isAuthenticated()) return;
    
    try {
        const token = getAuthToken();
        const response = await fetch(`${API_BASE}/user/profile`, {
            credentials: 'include',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            const { user, profile } = data;
            
            // Update history panel
            const avatarEl = document.getElementById('chat-user-avatar');
            const nameEl = document.getElementById('chat-username');
            
            if (nameEl) nameEl.textContent = user.fullName;
            if (avatarEl) {
                if (profile.avatarSrc) {
                    avatarEl.innerHTML = `<img src="${profile.avatarSrc}" alt="User avatar" style="width:100%;height:100%;object-fit:cover;">`;
                } else {
                    avatarEl.textContent = user.fullName.charAt(0).toUpperCase();
                }
            }
            
            // Store for message avatars
            window._currentUserAvatar = profile.avatarSrc || '';
            window._currentUserName = user.fullName;
        }
    } catch (error) {
        console.warn('Could not load user profile from server, using localStorage fallback');
        loadUserDataFromLocalStorage();
    }
}

function loadUserDataFromLocalStorage() {
    const name = localStorage.getItem('profileName') || 'Entrepreneur';
    const avatar = localStorage.getItem('profileAvatar') || '';
    const gender = localStorage.getItem('profileGender') || 'Male';
    
    let avatarUrl = avatar;
    if (!avatarUrl) {
        avatarUrl = gender.toLowerCase() === 'female' 
            ? 'images/woman_profile.jpg' 
            : 'images/man_profile.jpg';
    }
    
    const avatarEl = document.getElementById('chat-user-avatar');
    const nameEl = document.getElementById('chat-username');
    if (nameEl) nameEl.textContent = name;
    if (avatarEl) {
        if (avatarUrl) {
            avatarEl.innerHTML = `<img src="${avatarUrl}" alt="User avatar" style="width:100%;height:100%;object-fit:cover;">`;
        } else {
            avatarEl.textContent = name.charAt(0).toUpperCase();
        }
    }
    
    window._currentUserAvatar = avatarUrl;
    window._currentUserName = name;
}

/* ─────────────── LOAD CONVERSATIONS ─────────────── */
async function loadConversations() {
    if (!isAuthenticated()) return;
    
    const token = getAuthToken();
    
    try {
        const response = await fetch(CONVERSATIONS_API, {
            credentials: 'include',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const conversations = await response.json();
            renderConversationList(conversations);
        }
    } catch (error) {
        console.error('Error loading conversations:', error);
    }
}

function renderConversationList(conversations) {
    const list = document.getElementById('chat-history');
    
    // Clear existing dynamic items (keep any static ones if needed)
    list.innerHTML = '';
    
    if (conversations.length === 0) {
        list.innerHTML = '<div class="ch-item" style="opacity:0.5;pointer-events:none;"><div class="ch-title">No conversations yet</div></div>';
        return;
    }
    
    conversations.forEach(conv => {
        const item = document.createElement('div');
        item.className = 'ch-item';
        item.dataset.id = conv.id;   // ← add this
        if (conv.id === currentConversationId) {
            item.classList.add('active');
        }
        
        const timeAgo = getTimeAgo(new Date(conv.updated_at));
        
        item.innerHTML = `
            <div class="ch-title">${escapeHtml(conv.title)}</div>
            <div class="ch-time">${timeAgo}</div>
        `;
        
        item.onclick = () => loadConversation(conv.id);
        
        // Add delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'ch-delete-btn';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = 'Delete conversation';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            deleteConversation(conv.id, item);
        };
        item.appendChild(deleteBtn);
        
        list.appendChild(item);
    });
}

async function loadConversation(convId) {
    if (!isAuthenticated()) return;
    
    const token = getAuthToken();
    
    try {
        const response = await fetch(`${CONVERSATIONS_API}/${convId}/messages`, {
            credentials: 'include',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            currentConversationId = convId;
            
            // Clear messages and rebuild
            document.getElementById('messages').innerHTML = '';
            document.getElementById('chat-welcome').style.display = 'none';
            
            // Rebuild chat history array
            chatHistory = [];
            
            data.messages.forEach(msg => {
                appendUserMsgWithoutHistory(msg.user_message, msg.created_at);
                appendBotMsgWithoutHistory(msg.bot_response, msg.created_at);
                chatHistory.push({ role: 'user', content: msg.user_message });
                chatHistory.push({ role: 'assistant', content: msg.bot_response });
            });
            
            // Update active state in list
            document.querySelectorAll('.ch-item').forEach(el => el.classList.remove('active'));
            document.querySelector(`.ch-item[data-id="${convId}"]`)?.classList.add('active');
            
            scrollBottom();
        }
    } catch (error) {
        console.error('Error loading conversation:', error);
    }
}

async function deleteConversation(convId, element) {
    if (!confirm('Delete this conversation?')) return;
    if (!isAuthenticated()) return;
    
    const token = getAuthToken();
    
    try {
        const response = await fetch(`${CONVERSATIONS_API}/${convId}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            element.remove();
            if (currentConversationId === convId) {
                newChat();
            }
        }
    } catch (error) {
        console.error('Error deleting conversation:', error);
    }
}

/* ─────────────── CHAT FUNCTIONS ─────────────── */
function newChat() {
    document.getElementById('messages').innerHTML = '';
    document.getElementById('chat-welcome').style.display = 'flex';
    document.getElementById('chat-input').value = '';
    currentConversationId = null;
    chatHistory = [];
    
    // Update active state
    document.querySelectorAll('.ch-item').forEach(el => el.classList.remove('active'));
}

async function sendSuggestion(btn) {
    const text = btn.querySelector('.sg-text').textContent;
    document.getElementById('chat-welcome').style.display = 'none';
    appendUserMsg(text);
    chatHistory.push({ role: 'user', content: text });
    
    await streamBotResponse(text);
}

async function sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if ((!text && !attachedFile) || isStreaming) return;

    if (containsKhmer(text)) {
        input.classList.add('khmer-text');
    } else {
        input.classList.remove('khmer-text');
    }

    const fileToSend = attachedFile;
    input.value = '';
    input.style.height = 'auto';
    document.getElementById('chat-welcome').style.display = 'none';

    // Clear attachment UI before sending
    if (fileToSend) clearAttachment();

    const displayText = fileToSend
        ? (text ? `${text} [Attached: ${fileToSend.name}]` : `[Attached: ${fileToSend.name}]`)
        : text;

    appendUserMsg(displayText);
    chatHistory.push({ role: 'user', content: displayText });

    if (fileToSend) {
        await streamBotResponseMultimodal(text, fileToSend);
    } else {
        await streamBotResponse(text);
    }
}

async function streamBotResponse(userMessage) {
    if (!isAuthenticated()) return;
    
    isStreaming = true;
    const token = getAuthToken();
    
    // Show typing indicator
    showTyping();
    
    try {
        const response = await fetch(CHAT_API, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                message: userMessage,
                history: chatHistory.slice(0, -1), // Don't include the last user message (it's the current one)
                conversation_id: currentConversationId,
                stream: true
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        // Remove typing indicator
        removeTyping();
        
        // Create bot message container
        const msgs = document.getElementById('messages');
        const row = document.createElement('div');
        row.className = 'msg-row bot';
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        row.innerHTML = `
            <div class="msg-avatar">
                <img src="images/KEbot.png" alt="KE">
            </div>
            <div class="msg-content">
                <div class="msg-bubble" id="streaming-bubble"></div>
                <div class="msg-time">${now}</div>
            </div>`;
        msgs.appendChild(row);
        
        const bubble = row.querySelector('#streaming-bubble');
        bubble.removeAttribute('id');
        bubble.classList.add('streaming-active');
        
        let fullResponse = '';
        let convId = currentConversationId;
        
        // Read SSE stream
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            
            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                const data = line.slice(6).trim();
                if (!data) continue;
                
                try {
                    const parsed = JSON.parse(data);
                    
                    if (parsed.error) {
                        bubble.innerHTML += `<span style="color:red">Error: ${escapeHtml(parsed.error)}</span>`;
                        break;
                    }
                    
                    if (parsed.done) {
                        if (parsed.conversation_id) {
                            convId = parsed.conversation_id;
                        }
                        break;
                    }
                    
                    if (parsed.token) {
                        fullResponse += parsed.token;
                        bubble.innerHTML = md2html(fullResponse);
                        scrollBottom();
                        
                        if (parsed.conversation_id && !convId) {
                            convId = parsed.conversation_id;
                        }
                    }
                } catch (e) {
                    // Skip malformed JSON
                }
            }
        }
        
        bubble.classList.remove('streaming-active');
        currentConversationId = convId;
        
        // Add to history
        chatHistory.push({ role: 'assistant', content: fullResponse });
        
        // Reload conversation list to show updated titles
        loadConversations();
        
    } catch (error) {
        removeTyping();
        appendBotMsg(`⚠️ Error: ${escapeHtml(error.message)}. Please try again.`);
        console.error('Stream error:', error);
    } finally {
        isStreaming = false;
    }
}



async function streamBotResponseMultimodal(text, file) {
    if (!isAuthenticated()) return;
    isStreaming = true;
    const token = getAuthToken();
    showTyping();

    try {
        const formData = new FormData();
        formData.append('message', text || '');
        formData.append('history_json', JSON.stringify(chatHistory.slice(0, -1)));
        formData.append('conversation_id', currentConversationId || '');
        formData.append('file', file, file.name);

        const response = await fetch(`${API_BASE}/chat/multimodal`, {
            method: 'POST',
            credentials: 'include', 
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData,
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || `HTTP ${response.status}`);
        }

        removeTyping();

        const msgs = document.getElementById('messages');
        const row = document.createElement('div');
        row.className = 'msg-row bot';
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        row.innerHTML = `
            <div class="msg-avatar">
                <img src="images/KEbot.png" alt="KE">
            </div>
            <div class="msg-content">
                <div class="msg-bubble" id="streaming-bubble"></div>
                <div class="msg-time">${now}</div>
            </div>`;
        msgs.appendChild(row);

        const bubble = row.querySelector('#streaming-bubble');
        bubble.removeAttribute('id');
        bubble.classList.add('streaming-active');

        let fullResponse = '';
        let convId = currentConversationId;

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                const data = line.slice(6).trim();
                if (!data) continue;
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.error) {
                        bubble.innerHTML += `<span style="color:red">Error: ${escapeHtml(parsed.error)}</span>`;
                        break;
                    }
                    if (parsed.done) {
                        if (parsed.conversation_id) convId = parsed.conversation_id;
                        break;
                    }
                    if (parsed.token) {
                        fullResponse += parsed.token;
                        bubble.innerHTML = md2html(fullResponse);
                        scrollBottom();
                        if (parsed.conversation_id && !convId) convId = parsed.conversation_id;
                    }
                } catch (e) { /* skip malformed */ }
            }
        }

        bubble.classList.remove('streaming-active');
        currentConversationId = convId;
        chatHistory.push({ role: 'assistant', content: fullResponse });
        loadConversations();

    } catch (error) {
        removeTyping();
        appendBotMsg(`⚠️ Error: ${escapeHtml(error.message)}. Please try again.`);
        console.error('Multimodal stream error:', error);
    } finally {
        isStreaming = false;
    }
}


/* ─────────────── MESSAGE HELPERS ─────────────── */
function appendUserMsg(text, timestamp = null) {
    const msgs = document.getElementById('messages');
    const now = timestamp 
        ? new Date(timestamp).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const row = document.createElement('div');
    row.className = 'msg-row user';

    const hasKhmer = containsKhmer(text);
    const khmerClass = hasKhmer ? ' khmer-text' : '';

    // Detect [Attached: filename] pattern and render as a pill
    const attachMatch = text.match(/\[Attached: (.+?)\]$/);
    let displayHTML = '';
    if (attachMatch) {
        const msgPart = text.replace(/\s*\[Attached: .+?\]$/, '').trim();
        const fileName = attachMatch[1];
        displayHTML = `
            ${msgPart ? `<div class="msg-bubble${khmerClass}">${escapeHtml(msgPart)}</div>` : ''}
            <div class="msg-attachment-pill">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                ${escapeHtml(fileName)}
            </div>`;
    } else {
        displayHTML = `<div class="msg-bubble${khmerClass}">${escapeHtml(text)}</div>`;
    }

    row.innerHTML = `
        <div class="msg-avatar">${getUserAvatarHTML()}</div>
        <div class="msg-content">
            ${displayHTML}
            <div class="msg-time">${now}</div>
        </div>`;
    msgs.appendChild(row);
    scrollBottom();
}

// Used when loading history (doesn't add to chatHistory array)
function appendUserMsgWithoutHistory(text, timestamp = null) {
    appendUserMsg(text, timestamp);
}

function appendBotMsg(text, timestamp = null) {
    const msgs = document.getElementById('messages');
    const now = timestamp 
        ? new Date(timestamp).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const row = document.createElement('div');
    row.className = 'msg-row bot';
    
    const hasKhmer = containsKhmer(text);
    const khmerClass = hasKhmer ? ' khmer-text' : '';
    
    row.innerHTML = `
        <div class="msg-avatar">
            <img src="images/KEbot.png" alt="KE">
        </div>
        <div class="msg-content">
            <div class="msg-bubble${khmerClass}">${md2html(text)}</div>
            <div class="msg-time">${now}</div>
        </div>`;
    msgs.appendChild(row);
    scrollBottom();
}

function appendBotMsgWithoutHistory(text, timestamp = null) {
    appendBotMsg(text, timestamp);
}

/* ─────────────── UI HELPERS ─────────────── */
function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { 
        e.preventDefault(); 
        sendMessage(); 
    }
}

function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 130) + 'px';
    
    if (containsKhmer(el.value)) {
        el.style.fontFamily = "'Noto Sans Khmer', 'Poppins', sans-serif";
    } else {
        el.style.fontFamily = "'Poppins', sans-serif";
    }
}

function toggleHistoryPanel() {
    const panel = document.getElementById('historyPanel');
    const btn   = document.getElementById('history-toggle-btn');

    if (window.innerWidth <= 768) {
        // Mobile: slide in/out as overlay
        const isOpen = panel.classList.contains('open');
        if (isOpen) {
            panel.classList.remove('open');
            document.getElementById('sidebarOverlay').classList.remove('active');
            historyPanelOpen = false;
        } else {
            panel.classList.add('open');
            document.getElementById('sidebarOverlay').classList.add('active');
            historyPanelOpen = true;
        }
    } else {
        // Desktop: collapse/expand with CSS transition
        historyPanelOpen = !historyPanelOpen;
        panel.classList.toggle('collapsed', !historyPanelOpen);
        btn.classList.toggle('panel-closed', !historyPanelOpen);
    }
}

function openMobileSidebar() {
    document.getElementById('navSidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('active');
}

function closeMobileSidebar() {
    document.getElementById('navSidebar').classList.remove('open');
    document.getElementById('historyPanel').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
    historyPanelOpen = false;
}

function selectChat(el) {
    document.querySelectorAll('.ch-item').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
}

function searchChats(val) {
    document.querySelectorAll('.ch-item').forEach(item => {
        const t = item.querySelector('.ch-title')?.textContent.toLowerCase() || '';
        item.style.display = !val || t.includes(val.toLowerCase()) ? '' : 'none';
    });
}

function clearChat() {
    if (!confirm('Clear this conversation? This will start a new chat.')) return;
    newChat();
}

function showTyping() {
    const msgs = document.getElementById('messages');
    const row = document.createElement('div');
    row.className = 'msg-row bot'; 
    row.id = 'typing-row';
    row.innerHTML = `
        <div class="msg-avatar">
            <img src="images/KEbot.png" alt="KE">
        </div>
        <div class="msg-content">
            <div class="typing-bubble">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        </div>`;
    msgs.appendChild(row);
    scrollBottom();
}

function removeTyping() {
    const t = document.getElementById('typing-row');
    if (t) t.remove();
}

function scrollBottom() {
    const b = document.getElementById('chat-body');
    setTimeout(() => { b.scrollTop = b.scrollHeight; }, 50);
}

/* ─────────────── VOICE INPUT ─────────────── */
function toggleMic() {
    if (isMicActive) { stopMic(); return; }
    startMic();
}

function startMic() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.');
        return;
    }
    micRecognition = new SpeechRecognition();
    micRecognition.lang = 'en-US';
    micRecognition.continuous = false;
    micRecognition.interimResults = true;
    
    const input = document.getElementById('chat-input');
    micRecognition.onresult = (e) => {
        let transcript = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
            transcript += e.results[i][0].transcript;
        }
        input.value = transcript;
        autoResize(input);
    };
    
    micRecognition.onend = () => { stopMic(); };
    micRecognition.onerror = () => { stopMic(); };
    micRecognition.start();
    
    isMicActive = true;
    document.getElementById('mic-btn').classList.add('recording');
    document.getElementById('mic-toast').classList.add('visible');
}

function stopMic() {
    if (micRecognition) { 
        micRecognition.stop(); 
        micRecognition = null; 
    }
    isMicActive = false;
    document.getElementById('mic-btn').classList.remove('recording');
    document.getElementById('mic-toast').classList.remove('visible');
}

/* ─────────────── UTILITY FUNCTIONS ─────────────── */
function containsKhmer(text) {
    return /[\u1780-\u17FF]/.test(text);
}

function getUserAvatarHTML() {
    const avatarUrl = window._currentUserAvatar;
    const name = window._currentUserName || 'E';
    if (avatarUrl) {
        return `<img src="${avatarUrl}" alt="User">`;
    }
    return name.charAt(0).toUpperCase();
}

function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function md2html(text) {
    if (!text) return '';
    return text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\n\n/g, '</p><p style="margin-top:8px">')
        .replace(/\n/g, '<br>')
        .replace(/^/, '<p>').replace(/$/, '</p>');
}

function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
}

/* ─────────────── INITIALIZATION ─────────────── */
window.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    if (!requireAuth()) return;
    // Check access - Standard users cannot access chatbot
    if (!checkAccessLevel()) return;
    
    // Load user data
    await loadUserData();
    
    // Load conversations from server
    await loadConversations();
    
    // Auto-close history panel on mobile
    if (window.innerWidth <= 768) {
        document.getElementById('historyPanel').classList.remove('open');
        historyPanelOpen = false;
    } else {
        historyPanelOpen = true;
    }
    
    // Listen for storage changes (profile updates)
    window.addEventListener('storage', (e) => {
        if (e.key === 'authToken') {
            if (!e.newValue) {
                window.location.href = 'index.html';
            }
        }
        if (e.key === 'profileName' || e.key === 'profileAvatar' || e.key === 'profileGender') {
            loadUserData();
        }
    });
    
    console.log('[Chatbot] Ready ✅ | API:', CHAT_API);
});

// Add this function to check access level and hide/show nav items
function applyAccessLevelRestrictions() {
    const token = localStorage.getItem('ess_token');
    if (!token) return;
    
    // Decode JWT to get access_level
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const accessLevel = payload.accessLevel || 'standard';
        
        // Elements to hide for Standard users
        const proOnlyNavItems = [
            { selector: '.nav-item[onclick*="SNA.html"], .ns-item[href*="SNA.html"]', name: 'SNA' },
            { selector: '.nav-item[onclick*="chatbot.html"], .ns-item[href*="chatbot.html"]', name: 'Chatbot' },
        ];
        
        // For kumu_eda.html - hide EDA and Looker sections for Standard users
        if (window.location.pathname.includes('kumu_eda.html')) {
            const edaSection = document.getElementById('section-eda');
            const lookerSection = document.getElementById('section-looker');
            if (accessLevel === 'standard') {
                if (edaSection) edaSection.style.display = 'none';
                if (lookerSection) lookerSection.style.display = 'none';
            }
        }
        
        // Hide nav items for Standard users
        if (accessLevel === 'standard') {
            proOnlyNavItems.forEach(item => {
                document.querySelectorAll(item.selector).forEach(el => {
                    el.style.display = 'none';
                });
            });
        }
        
        // Store access level for other checks
        window.userAccessLevel = accessLevel;
        
    } catch (e) {
        console.error('Failed to decode token:', e);
    }
}

// Call on page load
document.addEventListener('DOMContentLoaded', applyAccessLevelRestrictions);