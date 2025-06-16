import * as vscode from 'vscode';
import { SalesforceService } from './salesforceService';
import { AIService } from './aiService';
import { FileGenerator } from './fileGenerator';
import * as path from 'path';

export class ChatProvider implements vscode.WebviewViewProvider {
	private _view?: vscode.WebviewView;
	private _context: vscode.ExtensionContext;
	private _salesforceService: SalesforceService;
	private _aiService: AIService;
	private _fileGenerator: FileGenerator;

	constructor(
		context: vscode.ExtensionContext,
		salesforceService: SalesforceService,
		aiService: AIService,
		fileGenerator: FileGenerator
	) {
		this._context = context;
		this._salesforceService = salesforceService;
		this._aiService = aiService;
		this._fileGenerator = fileGenerator;
	}

	public resolveWebviewView(
		webviewView: vscode.WebviewView,
		context: vscode.WebviewViewResolveContext,
		_token: vscode.CancellationToken
	) {
		this._view = webviewView;

		webviewView.webview.options = {
			enableScripts: true,
			localResourceRoots: [
				this._context.extensionUri
			]
		};

		webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

		// Handle messages from the webview
		webviewView.webview.onDidReceiveMessage(
			async (data) => {
				switch (data.type) {
					case 'sendMessage':
						await this.handleUserMessage(data.message);
						break;
					case 'quickAction':
						await this.handleQuickAction(data.action, data.data);
						break;
					case 'getOrgInfo':
						await this.updateOrgInfo();
						break;
					case 'deployCode':
						await this.handleDeployment(data.deploymentType);
						break;
				}
			},
			undefined,
			this._context.subscriptions
		);

		// Initialize org info
		this.updateOrgInfo();
	}

	public show() {
		if (this._view) {
			this._view.show?.(true);
		}
	}

	public refresh() {
		if (this._view) {
			this._view.webview.html = this._getHtmlForWebview(this._view.webview);
			this.updateOrgInfo();
		}
	}

	public async handleQuickAction(action: string, data?: string, targetPath?: string) {
		if (!this._view) return;

		// Show typing indicator
		this._view.webview.postMessage({
			type: 'showTyping'
		});

		try {
			let response: string;
			let files: Array<{ name: string, content: string, path: string }> = [];

			switch (action) {
				case 'generate-apex':
				case 'create-apex':
					response = await this._aiService.generateApexClass(data || '');
					files = await this._fileGenerator.generateApexFiles(response, targetPath);
					break;

				case 'generate-lwc':
				case 'create-lwc':
					response = await this._aiService.generateLWC(data || '');
					files = await this._fileGenerator.generateLWCFiles(response, targetPath);
					break;

				case 'generate-trigger':
					response = await this._aiService.generateTrigger(data || '');
					files = await this._fileGenerator.generateTriggerFiles(response, targetPath);
					break;

				case 'build-soql':
					response = await this._aiService.buildSOQL(data || '');
					break;

				case 'deploy':
					response = await this.deployFiles();
					break;

				default:
					response = await this._aiService.chat(data || '');
			}

			// Hide typing indicator and show response
			this._view.webview.postMessage({
				type: 'hideTyping'
			});

			this._view.webview.postMessage({
				type: 'addMessage',
				message: {
					type: 'ai',
					content: response,
					files: files,
					timestamp: new Date().toISOString()
				}
			});

			// If files were generated, offer to open them
			if (files.length > 0) {
				this.showGeneratedFiles(files);
			}

		} catch (error) {
			this._view.webview.postMessage({
				type: 'hideTyping'
			});

			this._view.webview.postMessage({
				type: 'addMessage',
				message: {
					type: 'ai',
					content: `❌ Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
					timestamp: new Date().toISOString()
				}
			});

			console.error('Aipex Assistant Error:', error);
		}
	}

	public async handleUserMessage(message: string) {
		if (!this._view) return;

		// Add user message to chat
		this._view.webview.postMessage({
			type: 'addMessage',
			message: {
				type: 'user',
				content: message,
				timestamp: new Date().toISOString()
			}
		});

		// Show typing indicator
		this._view.webview.postMessage({
			type: 'showTyping'
		});

		try {
			// Get context about the current workspace
			const context = await this.gatherWorkspaceContext();

			// Send to AI service
			const response = await this._aiService.chat(message, context);

			// Hide typing and show response
			this._view.webview.postMessage({
				type: 'hideTyping'
			});

			this._view.webview.postMessage({
				type: 'addMessage',
				message: {
					type: 'ai',
					content: response,
					timestamp: new Date().toISOString()
				}
			});

		} catch (error) {
			this._view.webview.postMessage({
				type: 'hideTyping'
			});

			this._view.webview.postMessage({
				type: 'addMessage',
				message: {
					type: 'ai',
					content: `❌ I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}`,
					timestamp: new Date().toISOString()
				}
			});
		}
	}

	public async explainCode(code: string, language?: string) {
		if (!this._view) return;

		this._view.show?.(true);

		// Add user message
		this._view.webview.postMessage({
			type: 'addMessage',
			message: {
				type: 'user',
				content: `Please explain this ${language || 'code'}:\n\`\`\`${language || ''}\n${code}\n\`\`\``,
				timestamp: new Date().toISOString()
			}
		});

		await this.handleQuickAction('explain-code', code);
	}

	public async generateTests(code: string, fileName: string) {
		if (!this._view) return;

		this._view.show?.(true);

		const message = `Generate comprehensive test cases for this Apex class from ${fileName}:\n\`\`\`apex\n${code}\n\`\`\``;

		this._view.webview.postMessage({
			type: 'addMessage',
			message: {
				type: 'user',
				content: message,
				timestamp: new Date().toISOString()
			}
		});

		await this.handleQuickAction('generate-tests', code);
	}

	public async buildSOQL(description: string) {
		if (!this._view) return;

		this._view.show?.(true);

		this._view.webview.postMessage({
			type: 'addMessage',
			message: {
				type: 'user',
				content: `Build a SOQL query: ${description}`,
				timestamp: new Date().toISOString()
			}
		});

		await this.handleQuickAction('build-soql', description);
	}

	public async handleDeployment(deploymentType: string) {
		if (!this._view) return;

		this._view.show?.(true);

		this._view.webview.postMessage({
			type: 'addMessage',
			message: {
				type: 'user',
				content: `Deploy code: ${deploymentType}`,
				timestamp: new Date().toISOString()
			}
		});

		await this.handleQuickAction('deploy', deploymentType);
	}

	private async updateOrgInfo() {
		if (!this._view) return;

		try {
			const orgInfo = await this._salesforceService.getOrgInfo();
			this._view.webview.postMessage({
				type: 'updateOrgInfo',
				orgInfo: orgInfo
			});
		} catch (error) {
			this._view.webview.postMessage({
				type: 'updateOrgInfo',
				orgInfo: {
					connected: false,
					orgName: 'Not connected',
					username: null
				}
			});
		}
	}

	private async gatherWorkspaceContext() {
		const context: any = {};

		// Get current file info
		const activeEditor = vscode.window.activeTextEditor;
		if (activeEditor) {
			context.currentFile = {
				fileName: path.basename(activeEditor.document.fileName),
				language: activeEditor.document.languageId,
				content: activeEditor.document.getText()
			};
		}

		// Get workspace info
		context.workspace = {
			name: vscode.workspace.name,
			folders: vscode.workspace.workspaceFolders?.map(f => f.name) || []
		};

		// Get Salesforce org info
		try {
			context.salesforce = await this._salesforceService.getOrgInfo();
		} catch (error) {
			context.salesforce = { connected: false };
		}

		return context;
	}

	private async deployFiles(): Promise<string> {
		try {
			const result = await this._salesforceService.deployToOrg();
			return `✅ Deployment successful!\n\n${result}`;
		} catch (error) {
			return `❌ Deployment failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
		}
	}

	private async showGeneratedFiles(files: Array<{ name: string, content: string, path: string }>) {
		if (files.length === 1) {
			const openFile = await vscode.window.showInformationMessage(
				`✨ Generated ${files[0].name}`,
				'Open File', 'Deploy Now'
			);

			if (openFile === 'Open File') {
				const uri = vscode.Uri.file(files[0].path);
				await vscode.window.showTextDocument(uri);
			} else if (openFile === 'Deploy Now') {
				await this.handleDeployment('Deploy Generated Files');
			}
		} else {
			const action = await vscode.window.showInformationMessage(
				`✨ Generated ${files.length} files`,
				'Open Folder', 'Deploy All'
			);

			if (action === 'Open Folder') {
				const folderPath = path.dirname(files[0].path);
				const uri = vscode.Uri.file(folderPath);
				await vscode.commands.executeCommand('revealFileInOS', uri);
			} else if (action === 'Deploy All') {
				await this.handleDeployment('Deploy Generated Files');
			}
		}
	}

	private _getHtmlForWebview(webview: vscode.Webview) {
		const scriptUri = webview.asWebviewUri(
			vscode.Uri.joinPath(this._context.extensionUri, 'src', 'webview', 'chat.js')
		);
		const styleUri = webview.asWebviewUri(
			vscode.Uri.joinPath(this._context.extensionUri, 'src', 'webview', 'chat.css')
		);

		const nonce = this.getNonce();

		return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
    <title>Aipex Assistant</title>
    <link href="${styleUri}" rel="stylesheet">
</head>
<body>
    <div class="chat-container">
        <!-- Header -->
        <div class="chat-header">
            <div class="header-title">
                <span class="robot-icon">🤖</span>
                <h3>Aipex Assistant</h3>
            </div>
            <div class="org-info" id="orgInfo">
                <span class="org-status">●</span>
                <span id="orgName">Connecting...</span>
            </div>
        </div>

        <!-- Messages Area -->
        <div class="messages-container" id="messagesContainer">
            <div class="welcome-message">
                <div class="ai-message">
                    <div class="message-avatar">🤖</div>
                    <div class="message-content">
                        <p>Hi! I'm your Salesforce AI assistant. I can help you:</p>
                        <ul>
                            <li>🏗️ Generate Apex classes and triggers</li>
                            <li>⚡ Create Lightning Web Components</li>
                            <li>🔍 Build SOQL queries</li>
                            <li>🚀 Deploy to your Salesforce org</li>
                            <li>📖 Explain existing code</li>
                            <li>🧪 Generate comprehensive test classes</li>
                        </ul>
                        <p><strong>What would you like to build today?</strong></p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Quick Actions -->
        <div class="quick-actions">
            <button class="quick-btn" data-action="create-apex">📝 Create Apex Class</button>
            <button class="quick-btn" data-action="create-lwc">⚡ Create LWC</button>
            <button class="quick-btn" data-action="build-soql">🔍 Build SOQL</button>
            <button class="quick-btn" data-action="deploy">🚀 Deploy</button>
        </div>

        <!-- Input Area -->
        <div class="input-container">
            <div class="input-wrapper">
                <textarea
                    id="messageInput"
                    placeholder="Ask me to create Salesforce code, explain concepts, or help with development..."
                    rows="3"
                ></textarea>
                <button id="sendButton" class="send-btn">
                    <svg width="16" height="16" viewBox="0 0 16 16">
                        <path fill="currentColor" d="M15.854 7.354l-7-7a.5.5 0 0 0-.708.708L14.293 7H.5a.5.5 0 0 0 0 1h13.793l-6.147 6.146a.5.5 0 0 0 .708.708l7-7a.5.5 0 0 0 0-.708z"/>
                    </svg>
                </button>
            </div>
            <div class="input-hints">
                <span class="hint">💡 Try: "Create a trigger that updates account rating based on annual revenue"</span>
            </div>
        </div>
    </div>

    <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
	}

	private getNonce() {
		let text = '';
		const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
		for (let i = 0; i < 32; i++) {
			text += possible.charAt(Math.floor(Math.random() * possible.length));
		}
		return text;
	}
}
