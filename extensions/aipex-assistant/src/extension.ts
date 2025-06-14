import * as vscode from 'vscode';
import { ChatProvider } from './chatProvider';
import { SalesforceService } from './salesforceService';
import { AIService } from './aiService';
import { FileGenerator } from './fileGenerator';
import * as path from 'path';
import * as fs from 'fs';

export function activate(context: vscode.ExtensionContext) {
	console.log('🚀 Aipex Assistant is now active!');

	// Initialize services
	const salesforceService = new SalesforceService(context);
	const aiService = new AIService(context);
	const fileGenerator = new FileGenerator(salesforceService, aiService);
	const chatProvider = new ChatProvider(context, salesforceService, aiService, fileGenerator);

	// Check if this is a Salesforce project
	const hasSfdxProject = checkForSfdxProject();
	vscode.commands.executeCommand('setContext', 'aipex.hasSfdxProject', hasSfdxProject);

	// Register chat view provider
	const chatViewProvider = vscode.window.registerWebviewViewProvider(
		'aipex.chatView',
		chatProvider,
		{
			webviewOptions: {
				retainContextWhenHidden: true
			}
		}
	);

	// Register commands
	const commands = [
		// Main chat command
		vscode.commands.registerCommand('aipex.openChat', () => {
			chatProvider.show();
		}),

		// Code generation commands
		vscode.commands.registerCommand('aipex.generateApex', async (uri?: vscode.Uri) => {
			await handleGenerateApex(uri, chatProvider, fileGenerator);
		}),

		vscode.commands.registerCommand('aipex.generateLWC', async (uri?: vscode.Uri) => {
			await handleGenerateLWC(uri, chatProvider, fileGenerator);
		}),

		vscode.commands.registerCommand('aipex.generateTrigger', async (uri?: vscode.Uri) => {
			await handleGenerateTrigger(uri, chatProvider, fileGenerator);
		}),

		vscode.commands.registerCommand('aipex.generateTests', async () => {
			await handleGenerateTests(chatProvider, fileGenerator);
		}),

		// Analysis commands
		vscode.commands.registerCommand('aipex.explainCode', async () => {
			await handleExplainCode(chatProvider);
		}),

		// SOQL builder
		vscode.commands.registerCommand('aipex.buildSOQL', async () => {
			await handleBuildSOQL(chatProvider);
		}),

		// Deployment
		vscode.commands.registerCommand('aipex.deployCode', async () => {
			await handleDeploy(salesforceService, chatProvider);
		}),

		// Refresh
		vscode.commands.registerCommand('aipex.refresh', () => {
			chatProvider.refresh();
		})
	];

	// Register all commands and providers
	context.subscriptions.push(chatViewProvider, ...commands);

	// Initialize services
	salesforceService.initialize();

	// Show welcome message for first-time users
	showWelcomeMessage(context);

	// Watch for sfdx-project.json changes
	watchForProjectChanges(context);
}

function checkForSfdxProject(): boolean {
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders) return false;

	return workspaceFolders.some(folder => {
		const sfdxProjectPath = path.join(folder.uri.fsPath, 'sfdx-project.json');
		return fs.existsSync(sfdxProjectPath);
	});
}

async function handleGenerateApex(uri: vscode.Uri | undefined, chatProvider: ChatProvider, fileGenerator: FileGenerator) {
	const description = await vscode.window.showInputBox({
		prompt: 'Describe the Apex class you want to create',
		placeHolder: 'e.g., "A utility class to handle contact deduplication with error handling"',
		validateInput: (value: string) => {
			return value.length < 10 ? 'Please provide a more detailed description' : null;
		}
	});

	if (description) {
		const targetFolder = uri || await selectTargetFolder('classes');
		if (targetFolder) {
			await chatProvider.handleQuickAction('generate-apex', description, targetFolder.fsPath);
		}
	}
}

async function handleGenerateLWC(uri: vscode.Uri | undefined, chatProvider: ChatProvider, fileGenerator: FileGenerator) {
	const description = await vscode.window.showInputBox({
		prompt: 'Describe the Lightning Web Component you want to create',
		placeHolder: 'e.g., "A data table component to display and edit account records"',
		validateInput: (value: string) => {
			return value.length < 10 ? 'Please provide a more detailed description' : null;
		}
	});

	if (description) {
		const targetFolder = uri || await selectTargetFolder('lwc');
		if (targetFolder) {
			await chatProvider.handleQuickAction('generate-lwc', description, targetFolder.fsPath);
		}
	}
}

async function handleGenerateTrigger(uri: vscode.Uri | undefined, chatProvider: ChatProvider, fileGenerator: FileGenerator) {
	// First ask for the object
	const objectName = await vscode.window.showInputBox({
		prompt: 'Which Salesforce object is this trigger for?',
		placeHolder: 'e.g., Account, Contact, Opportunity'
	});

	if (!objectName) return;

	const description = await vscode.window.showInputBox({
		prompt: `Describe what the ${objectName} trigger should do`,
		placeHolder: 'e.g., "Prevent deletion if there are related opportunities"'
	});

	if (description) {
		const targetFolder = uri || await selectTargetFolder('triggers');
		if (targetFolder) {
			const fullDescription = `Create a trigger for ${objectName} that ${description}`;
			await chatProvider.handleQuickAction('generate-trigger', fullDescription, targetFolder.fsPath);
		}
	}
}

async function handleGenerateTests(chatProvider: ChatProvider, fileGenerator: FileGenerator) {
	const editor = vscode.window.activeTextEditor;
	if (!editor) {
		vscode.window.showWarningMessage('Please open an Apex class file to generate tests for');
		return;
	}

	const document = editor.document;
	if (document.languageId !== 'apex') {
		vscode.window.showWarningMessage('Please open an Apex class file to generate tests');
		return;
	}

	const code = document.getText();
	await chatProvider.generateTests(code, document.fileName);
}

async function handleExplainCode(chatProvider: ChatProvider) {
	const editor = vscode.window.activeTextEditor;
	if (!editor) {
		vscode.window.showWarningMessage('Please select some code to explain');
		return;
	}

	const selection = editor.selection;
	const selectedText = editor.document.getText(selection);

	if (!selectedText.trim()) {
		vscode.window.showWarningMessage('Please select some code to explain');
		return;
	}

	await chatProvider.explainCode(selectedText, editor.document.languageId);
}

async function handleBuildSOQL(chatProvider: ChatProvider) {
	const description = await vscode.window.showInputBox({
		prompt: 'Describe the data you want to query',
		placeHolder: 'e.g., "Get all accounts with annual revenue over 1 million and their contacts"'
	});

	if (description) {
		await chatProvider.buildSOQL(description);
	}
}

async function handleDeploy(salesforceService: SalesforceService, chatProvider: ChatProvider) {
	const isConnected = await salesforceService.isConnectedToOrg();
	if (!isConnected) {
		const connect = await vscode.window.showWarningMessage(
			'Not connected to a Salesforce org. Connect now?',
			'Connect', 'Cancel'
		);

		if (connect === 'Connect') {
			await salesforceService.connectToOrg();
		}
		return;
	}

	// Show deployment options
	const option = await vscode.window.showQuickPick([
		{ label: '🚀 Deploy All Changes', description: 'Deploy all local changes to the org' },
		{ label: '📁 Deploy This File', description: 'Deploy only the current file' },
		{ label: '📋 Deploy Selected Files', description: 'Choose specific files to deploy' }
	], {
		placeHolder: 'Choose deployment option'
	});

	if (option) {
		await chatProvider.handleDeployment(option.label);
	}
}

async function selectTargetFolder(type: string): Promise<vscode.Uri | undefined> {
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders) return undefined;

	// Try to find the appropriate folder (force-app/main/default/classes, etc.)
	for (const folder of workspaceFolders) {
		const defaultPath = path.join(folder.uri.fsPath, 'force-app', 'main', 'default', type);
		if (fs.existsSync(defaultPath)) {
			return vscode.Uri.file(defaultPath);
		}
	}

	// Fall back to workspace root
	return workspaceFolders[0].uri;
}

function showWelcomeMessage(context: vscode.ExtensionContext) {
	const hasShownWelcome = context.globalState.get('aipex.hasShownWelcome', false);

	if (!hasShownWelcome) {
		vscode.window.showInformationMessage(
			'🤖 Welcome to Aipex Assistant! Your AI-powered Salesforce development companion.',
			'Open Assistant', 'Learn More'
		).then(selection => {
			if (selection === 'Open Assistant') {
				vscode.commands.executeCommand('aipex.openChat');
			} else if (selection === 'Learn More') {
				vscode.env.openExternal(vscode.Uri.parse('https://aipexium.com/assistant'));
			}
		});

		context.globalState.update('aipex.hasShownWelcome', true);
	}
}

function watchForProjectChanges(context: vscode.ExtensionContext) {
	const watcher = vscode.workspace.createFileSystemWatcher('**/sfdx-project.json');

	watcher.onDidCreate(() => {
		vscode.commands.executeCommand('setContext', 'aipex.hasSfdxProject', true);
		vscode.window.showInformationMessage('📦 Salesforce project detected! Aipex Assistant is ready to help.');
	});

	watcher.onDidDelete(() => {
		vscode.commands.executeCommand('setContext', 'aipex.hasSfdxProject', false);
	});

	context.subscriptions.push(watcher);
}

export function deactivate() {
	console.log('👋 Aipex Assistant deactivated');
}
