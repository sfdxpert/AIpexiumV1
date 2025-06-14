// VS Code API reference
const vscode = acquireVsCodeApi();

// DOM elements
const welcomeSection = document.getElementById('welcomeSection');
const messagesContainer = document.getElementById('messagesContainer');
const recentSection = document.getElementById('recentSection');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const typingIndicator = document.getElementById('typingIndicator');
const orgStatusBadge = document.getElementById('orgStatusBadge');
const orgName = document.getElementById('orgName');
const orgStatus = document.getElementById('orgStatus');
const quickActions = document.getElementById('quickActions');
const refreshBtn = document.getElementById('refreshBtn');
const recentTasks = document.getElementById('recentTasks');

// State management
let isWaitingForResponse = false;
let currentFiles = [];
let conversationHistory = [];
let recentTasksData = [];

// Initialize the chat interface
function initializeChat() {
	setupEventListeners();
	updateSendButtonState();
	requestOrgInfo();
	loadRecentTasks();

	// Auto-resize textarea
	autoResizeTextarea(messageInput);

	// Show welcome by default
	showWelcomeView();
}

function setupEventListeners() {
	// Send message on button click
	sendButton.addEventListener('click', sendMessage);

	// Send message on Enter (Shift+Enter for new line)
	messageInput.addEventListener('keydown', (e) => {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			sendMessage();
		}
	});

	// Update button state on input
	messageInput.addEventListener('input', () => {
		updateSendButtonState();
		autoResizeTextarea(messageInput);
	});

	// Quick action buttons
	document.querySelectorAll('.quick-btn').forEach(btn => {
		btn.addEventListener('click', (e) => {
			const action = e.currentTarget.dataset.action;
			handleQuickAction(action);
		});
	});

	// Refresh button
	refreshBtn.addEventListener('click', () => {
		refreshChat();
	});

	// Listen for messages from the extension
	window.addEventListener('message', handleExtensionMessage);
}

function sendMessage() {
	const message = messageInput.value.trim();
	if (!message || isWaitingForResponse) return;

	// Switch to chat view
	showChatView();

	// Add user message to chat
	addMessage({
		type: 'user',
		content: message,
		timestamp: new Date().toISOString()
	});

	// Add to conversation history
	conversationHistory.push({
		type: 'user',
		content: message,
		timestamp: new Date().toISOString()
	});

	// Clear input and update state
	messageInput.value = '';
	updateSendButtonState();
	setWaitingState(true);

	// Send to extension
	vscode.postMessage({
		type: 'sendMessage',
		message: message
	});
}

function showWelcomeView() {
	welcomeSection.style.display = 'flex';
	messagesContainer.style.display = 'none';
	recentSection.style.display = 'none';

	// Show recent tasks if we have any
	if (recentTasksData.length > 0) {
		showRecentTasks();
	}
}

function showChatView() {
	welcomeSection.style.display = 'none';
	messagesContainer.style.display = 'block';
	recentSection.style.display = 'none';
	messagesContainer.classList.add('active');
}

function showRecentTasks() {
	if (recentTasksData.length === 0) return;

	recentSection.style.display = 'block';
	renderRecentTasks();
}

function renderRecentTasks() {
	recentTasks.innerHTML = '';

	recentTasksData.forEach(task => {
		const taskElement = document.createElement('div');
		taskElement.className = 'recent-task';
		taskElement.innerHTML = `
            <div class="task-date">${formatTaskDate(task.timestamp)}</div>
            <div class="task-content">${truncateText(task.content, 100)}</div>
            <div class="task-tokens">Tokens: ${task.tokens || '0.0'}</div>
        `;

		taskElement.addEventListener('click', () => {
			messageInput.value = task.content;
			updateSendButtonState();
			messageInput.focus();
		});

		recentTasks.appendChild(taskElement);
	});
}

function addRecentTask(content, tokens = '0.0') {
	const task = {
		content: content,
		timestamp: new Date().toISOString(),
		tokens: tokens
	};

	// Add to beginning of array
	recentTasksData.unshift(task);

	// Keep only last 10 tasks
	recentTasksData = recentTasksData.slice(0, 10);

	// Save to storage
	saveRecentTasks();

	// Update UI if in welcome view
	if (welcomeSection.style.display !== 'none') {
		showRecentTasks();
	}
}

function loadRecentTasks() {
	// In a real implementation, you'd load from localStorage or extension storage
	// For now, we'll use sample data
	recentTasksData = [
		{
			content: "Create a trigger that updates account rating based on annual revenue",
			timestamp: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
			tokens: "15.2"
		},
		{
			content: "Generate a Lightning Web Component for opportunity management",
			timestamp: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
			tokens: "22.8"
		}
	];
}

function saveRecentTasks() {
	// In a real implementation, save to storage
	// vscode.setState({ recentTasks: recentTasksData });
}

function formatTaskDate(timestamp) {
	const date = new Date(timestamp);
	const now = new Date();
	const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

	if (diffDays === 0) {
		return `TODAY, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
	} else if (diffDays === 1) {
		return `YESTERDAY, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
	} else {
		return date.toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		}).toUpperCase();
	}
}

function truncateText(text, maxLength) {
	if (text.length <= maxLength) return text;
	return text.substring(0, maxLength) + '...';
}

function refreshChat() {
	// Reset to welcome view
	showWelcomeView();

	// Clear conversation history
	conversationHistory = [];
	messagesContainer.innerHTML = '';

	// Refresh org info
	requestOrgInfo();

	// Clear input
	messageInput.value = '';
	updateSendButtonState();
}

function addMessage(message) {
	// Ensure we're in chat view
	showChatView();

	const messageElement = createMessageElement(message);
	messagesContainer.appendChild(messageElement);
	scrollToBottom();

	// Add to conversation history
	conversationHistory.push(message);

	// Add to recent tasks if it's a user message
	if (message.type === 'user') {
		addRecentTask(message.content);
	}

	// Store files if present
	if (message.files && message.files.length > 0) {
		currentFiles = message.files;
		showFileActions(message.files);
	}
}

function createMessageElement(message) {
	const messageDiv = document.createElement('div');
	messageDiv.className = `message ${message.type}-message`;

	const avatar = document.createElement('div');
	avatar.className = 'message-avatar';

	if (message.type === 'ai') {
		avatar.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C8.686 2 6 4.686 6 8v1c-.552 0-1 .448-1 1v3c0 .552.448 1 1 1v1c0 3.314 2.686 6 6 6s6-2.686 6-6v-1c.552 0 1-.448 1-1v-3c0-.552-.448-1-1-1V8c0-3.314-2.686-6-6-6zm0 2c2.206 0 4 1.794 4 4v8c0 2.206-1.794 4-4 4s-4-1.794-4-4V8c0-2.206 1.794-4 4-4zm-2 6c-.552 0-1 .448-1 1s.448 1 1 1 1-.448 1-1-.448-1-1-1zm4 0c-.552 0-1 .448-1 1s.448 1 1 1 1-.448 1-1-.448-1-1-1zm-2 3c-.552 0-1 .448-1 1h2c0-.552-.448-1-1-1z"/>
            </svg>
        `;
	} else {
		avatar.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
        `;
	}

	const content = document.createElement('div');
	content.className = 'message-content';

	// Process content for markdown-like formatting
	const processedContent = processMessageContent(message.content);
	content.innerHTML = processedContent;

	// Add timestamp
	const timestamp = document.createElement('div');
	timestamp.className = 'message-timestamp';
	timestamp.textContent = formatTimestamp(message.timestamp);
	content.appendChild(timestamp);

	messageDiv.appendChild(avatar);
	messageDiv.appendChild(content);

	return messageDiv;
}

function updateSendButtonState() {
	const hasText = messageInput.value.trim() !== '';
	sendButton.disabled = !hasText || isWaitingForResponse;
}

function updateOrgInfo(orgInfo) {
	if (orgInfo.connected) {
		orgName.textContent = orgInfo.orgName || orgInfo.username || 'Connected';
		orgStatus.className = 'status-dot';
		orgStatusBadge.title = `Connected to ${orgInfo.orgName || 'Salesforce org'}`;
	} else {
		orgName.textContent = 'Not connected';
		orgStatus.className = 'status-dot disconnected';
		orgStatusBadge.title = 'Not connected to Salesforce org';
	}
}

function setWaitingState(waiting) {
	isWaitingForResponse = waiting;
	updateSendButtonState();

	if (waiting) {
		showTypingIndicator();
		sendButton.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 16 16" class="loading-spinner">
                <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2" opacity="0.3"/>
                <path d="M14 8a6 6 0 0 1-6 6" stroke="currentColor" stroke-width="2" fill="none"/>
            </svg>
        `;
	} else {
		hideTypingIndicator();
		sendButton.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M3.5 2L13.5 8 3.5 14v-4l8-2-8-2V2z"/>
            </svg>
        `;
	}
}

function showTypingIndicator() {
	typingIndicator.style.display = 'block';
}

function hideTypingIndicator() {
	typingIndicator.style.display = 'none';
}

function autoResizeTextarea(textarea) {
	textarea.style.height = 'auto';
	const newHeight = Math.min(textarea.scrollHeight, 120);
	textarea.style.height = newHeight + 'px';
}

function scrollToBottom() {
	setTimeout(() => {
		messagesContainer.scrollTop = messagesContainer.scrollHeight;
	}, 100);
}

function handleQuickAction(action) {
	if (isWaitingForResponse) return;

	let prompt = '';

	switch (action) {
		case 'create-apex':
			prompt = 'Create an Apex class that ';
			break;
		case 'create-lwc':
			prompt = 'Create a Lightning Web Component that ';
			break;
		case 'build-soql':
			prompt = 'Build a SOQL query to ';
			break;
		case 'deploy':
			// Direct action, no prompt needed
			setWaitingState(true);
			vscode.postMessage({
				type: 'quickAction',
				action: action
			});
			return;
	}

	if (prompt) {
		messageInput.value = prompt;
		messageInput.focus();

		// Set cursor at the end
		messageInput.setSelectionRange(messageInput.value.length, messageInput.value.length);
		updateSendButtonState();
		autoResizeTextarea(messageInput);
	}
}

function handleExtensionMessage(event) {
	const message = event.data;

	switch (message.type) {
		case 'addMessage':
			addMessage(message.message);
			setWaitingState(false);
			break;

		case 'showTyping':
			setWaitingState(true);
			break;

		case 'hideTyping':
			setWaitingState(false);
			break;

		case 'updateOrgInfo':
			updateOrgInfo(message.orgInfo);
			break;

		case 'showFiles':
			showGeneratedFiles(message.files);
			break;

		case 'error':
			addMessage({
				type: 'ai',
				content: `❌ Error: ${message.error}`,
				timestamp: new Date().toISOString()
			});
			setWaitingState(false);
			break;
	}
}

function requestOrgInfo() {
	vscode.postMessage({
		type: 'getOrgInfo'
	});
}

function processMessageContent(content) {
	// Convert basic markdown to HTML
	let processed = content
		// Code blocks
		.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
			const language = lang || '';
			return `<pre><code class="language-${language}">${escapeHtml(code.trim())}</code></pre>`;
		})
		// Inline code
		.replace(/`([^`]+)`/g, '<code>$1</code>')
		// Bold
		.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
		// Italic
		.replace(/\*(.*?)\*/g, '<em>$1</em>')
		// Line breaks
		.replace(/\n/g, '<br>');

	return processed;
}

function escapeHtml(text) {
	const div = document.createElement('div');
	div.textContent = text;
	return div.innerHTML;
}

function formatTimestamp(timestamp) {
	const date = new Date(timestamp);
	return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function showGeneratedFiles(files) {
	currentFiles = files;

	// Create a simple notification for now
	const notification = document.createElement('div');
	notification.className = 'file-notification';
	notification.innerHTML = `
        <div class="notification-content">
            <strong>📁 Generated ${files.length} file(s)</strong>
            <div class="notification-actions">
                <button onclick="openFiles()">📂 Open Files</button>
                <button onclick="deployFiles()">🚀 Deploy</button>
            </div>
        </div>
    `;

	// Add to the last AI message if exists
	const lastAiMessage = document.querySelector('.ai-message:last-child .message-content');
	if (lastAiMessage) {
		lastAiMessage.appendChild(notification);
	}
}

function showFileActions(files) {
	showGeneratedFiles(files);
}

function openFiles() {
	if (currentFiles.length > 0) {
		vscode.postMessage({
			type: 'openFile',
			filePath: currentFiles[0].path
		});
	}
}

function deployFiles() {
	vscode.postMessage({
		type: 'deployCode',
		deploymentType: 'Deploy Generated Files'
	});
}

// Add CSS for message styling
const additionalStyles = `
    .message {
        display: flex;
        gap: 12px;
        margin-bottom: 20px;
        animation: fadeIn 0.3s ease-in;
    }

    .user-message {
        flex-direction: row-reverse;
    }

    .message-avatar {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: var(--surface);
        border: 1px solid var(--border);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: var(--text-secondary);
    }

    .user-message .message-avatar {
        background: var(--accent);
        color: white;
        border-color: var(--accent);
    }

    .message-content {
        flex: 1;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        padding: var(--spacing-lg);
        max-width: calc(100% - 44px);
    }

    .user-message .message-content {
        background: var(--accent);
        color: white;
        border-color: var(--accent);
    }

    .message-content pre {
        background: var(--surface-hover);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        padding: var(--spacing-md);
        margin: var(--spacing-sm) 0;
        overflow-x: auto;
        font-family: 'Consolas', 'Monaco', monospace;
        font-size: var(--font-size-sm);
    }

    .message-content code {
        background: var(--surface-hover);
        padding: 2px 6px;
        border-radius: var(--radius-sm);
        font-family: 'Consolas', 'Monaco', monospace;
        font-size: 0.9em;
    }

    .message-timestamp {
        font-size: var(--font-size-xs);
        color: var(--text-tertiary);
        margin-top: var(--spacing-sm);
        opacity: 0.7;
    }

    .file-notification {
        margin-top: var(--spacing-md);
        padding: var(--spacing-md);
        background: var(--surface-hover);
        border: 1px solid var(--border-light);
        border-radius: var(--radius-md);
    }

    .notification-actions {
        display: flex;
        gap: var(--spacing-sm);
        margin-top: var(--spacing-sm);
    }

    .notification-actions button {
        background: var(--accent);
        color: white;
        border: none;
        padding: var(--spacing-xs) var(--spacing-sm);
        border-radius: var(--radius-sm);
        cursor: pointer;
        font-size: var(--font-size-xs);
        transition: all 0.2s ease;
    }

    .notification-actions button:hover {
        background: var(--accent-hover);
    }

    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }

    .loading-spinner {
        animation: spin 1s linear infinite;
    }

    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
`;

// Add the styles to the document
const style = document.createElement('style');
style.textContent = additionalStyles;
document.head.appendChild(style);

// Initialize when DOM is ready
if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initializeChat);
} else {
	initializeChat();
}
