import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { SalesforceService } from './salesforceService';
import { AIService } from './aiService';

export interface GeneratedFile {
	name: string;
	content: string;
	path: string;
	type: 'apex' | 'trigger' | 'lwc' | 'test' | 'metadata' | 'other';
}

export interface FileGenerationResult {
	files: GeneratedFile[];
	success: boolean;
	message: string;
}

export class FileGenerator {
	private _salesforceService: SalesforceService;
	private _aiService: AIService;

	constructor(salesforceService: SalesforceService, aiService: AIService) {
		this._salesforceService = salesforceService;
		this._aiService = aiService;
	}

	public async generateApexFiles(aiResponse: string, targetPath?: string): Promise<GeneratedFile[]> {
		const files: GeneratedFile[] = [];
		const codeBlocks = this.extractCodeBlocks(aiResponse);

		for (const block of codeBlocks) {
			if (this.isApexClass(block.content)) {
				const className = this.extractClassName(block.content);
				const isTest = this.isTestClass(block.content);

				const file = await this.createApexClassFile(
					className,
					block.content,
					targetPath,
					isTest
				);
				files.push(file);
			}
		}

		// If no files were generated from code blocks, try to parse the entire response
		if (files.length === 0) {
			const className = await this.promptForClassName('Apex');
			if (className) {
				const file = await this.createApexClassFile(
					className,
					this.cleanCodeContent(aiResponse),
					targetPath,
					false
				);
				files.push(file);
			}
		}

		return files;
	}

	public async generateLWCFiles(aiResponse: string, targetPath?: string): Promise<GeneratedFile[]> {
		const files: GeneratedFile[] = [];
		const codeBlocks = this.extractCodeBlocks(aiResponse);

		let componentName = await this.promptForComponentName();
		if (!componentName) return files;

		const lwcPath = targetPath || this.getLWCPath();
		const componentPath = path.join(lwcPath, componentName);

		// Ensure component directory exists
		if (!fs.existsSync(componentPath)) {
			fs.mkdirSync(componentPath, { recursive: true });
		}

		// Process code blocks
		for (const block of codeBlocks) {
			const file = this.createLWCFile(block, componentName, componentPath);
			if (file) {
				files.push(file);
			}
		}

		// Generate missing files with defaults
		const requiredFiles = ['js', 'html', 'css', 'js-meta.xml'];
		const existingTypes = files.map(f => this.getLWCFileType(f.name));

		for (const fileType of requiredFiles) {
			if (!existingTypes.includes(fileType)) {
				const defaultFile = this.createDefaultLWCFile(componentName, fileType, componentPath);
				if (defaultFile) {
					files.push(defaultFile);
				}
			}
		}

		return files;
	}

	public async generateTriggerFiles(aiResponse: string, targetPath?: string): Promise<GeneratedFile[]> {
		const files: GeneratedFile[] = [];
		const codeBlocks = this.extractCodeBlocks(aiResponse);

		for (const block of codeBlocks) {
			if (this.isTrigger(block.content)) {
				const triggerName = this.extractTriggerName(block.content);
				const file = await this.createTriggerFile(
					triggerName,
					block.content,
					targetPath
				);
				files.push(file);
			} else if (this.isApexClass(block.content)) {
				// Trigger handler class
				const className = this.extractClassName(block.content);
				const isTest = this.isTestClass(block.content);

				const file = await this.createApexClassFile(
					className,
					block.content,
					this.getApexPath(),
					isTest
				);
				files.push(file);
			}
		}

		return files;
	}

	private extractCodeBlocks(text: string): Array<{ content: string, language?: string }> {
		const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
		const blocks: Array<{ content: string, language?: string }> = [];
		let match;

		while ((match = codeBlockRegex.exec(text)) !== null) {
			blocks.push({
				language: match[1],
				content: match[2].trim()
			});
		}

		return blocks;
	}

	private isApexClass(content: string): boolean {
		return /\b(public|private|global)\s+(class|interface)\s+\w+/i.test(content);
	}

	private isTrigger(content: string): boolean {
		return /\btrigger\s+\w+\s+on\s+\w+/i.test(content);
	}

	private isTestClass(content: string): boolean {
		return content.includes('@IsTest') || content.toLowerCase().includes('test');
	}

	private extractClassName(content: string): string {
		const match = content.match(/\b(public|private|global)\s+(class|interface)\s+(\w+)/i);
		return match ? match[3] : 'GeneratedClass';
	}

	private extractTriggerName(content: string): string {
		const match = content.match(/\btrigger\s+(\w+)\s+on\s+(\w+)/i);
		return match ? match[1] : 'GeneratedTrigger';
	}

	private async createApexClassFile(
		className: string,
		content: string,
		targetPath?: string,
		isTest: boolean = false
	): Promise<GeneratedFile> {
		const cleanContent = this.cleanCodeContent(content);
		const fileName = `${className}.cls`;
		const filePath = targetPath || this.getApexPath();
		const fullPath = path.join(filePath, fileName);

		// Ensure directory exists
		if (!fs.existsSync(filePath)) {
			fs.mkdirSync(filePath, { recursive: true });
		}

		// Write file
		fs.writeFileSync(fullPath, cleanContent, 'utf8');

		// Create metadata file
		const metadataContent = this.generateApexMetadata(className);
		const metadataFileName = `${className}.cls-meta.xml`;
		const metadataPath = path.join(filePath, metadataFileName);
		fs.writeFileSync(metadataPath, metadataContent, 'utf8');

		return {
			name: fileName,
			content: cleanContent,
			path: fullPath,
			type: isTest ? 'test' : 'apex'
		};
	}

	private async createTriggerFile(
		triggerName: string,
		content: string,
		targetPath?: string
	): Promise<GeneratedFile> {
		const cleanContent = this.cleanCodeContent(content);
		const fileName = `${triggerName}.trigger`;
		const filePath = targetPath || this.getTriggerPath();
		const fullPath = path.join(filePath, fileName);

		// Ensure directory exists
		if (!fs.existsSync(filePath)) {
			fs.mkdirSync(filePath, { recursive: true });
		}

		// Write file
		fs.writeFileSync(fullPath, cleanContent, 'utf8');

		// Create metadata file
		const metadataContent = this.generateTriggerMetadata(triggerName);
		const metadataFileName = `${triggerName}.trigger-meta.xml`;
		const metadataPath = path.join(filePath, metadataFileName);
		fs.writeFileSync(metadataPath, metadataContent, 'utf8');

		return {
			name: fileName,
			content: cleanContent,
			path: fullPath,
			type: 'trigger'
		};
	}

	private createLWCFile(
		block: { content: string, language?: string },
		componentName: string,
		componentPath: string
	): GeneratedFile | null {
		let fileName: string;
		let fileType: 'lwc' | 'metadata';

		switch (block.language?.toLowerCase()) {
			case 'javascript':
			case 'js':
				fileName = `${componentName}.js`;
				fileType = 'lwc';
				break;
			case 'html':
				fileName = `${componentName}.html`;
				fileType = 'lwc';
				break;
			case 'css':
				fileName = `${componentName}.css`;
				fileType = 'lwc';
				break;
			case 'xml':
				fileName = `${componentName}.js-meta.xml`;
				fileType = 'metadata';
				break;
			default:
				// Try to detect file type from content
				if (block.content.includes('import') && block.content.includes('export')) {
					fileName = `${componentName}.js`;
					fileType = 'lwc';
				} else if (block.content.includes('<template>')) {
					fileName = `${componentName}.html`;
					fileType = 'lwc';
				} else if (block.content.includes('<?xml')) {
					fileName = `${componentName}.js-meta.xml`;
					fileType = 'metadata';
				} else {
					return null;
				}
		}

		const fullPath = path.join(componentPath, fileName);
		const cleanContent = this.cleanCodeContent(block.content);

		fs.writeFileSync(fullPath, cleanContent, 'utf8');

		return {
			name: fileName,
			content: cleanContent,
			path: fullPath,
			type: fileType
		};
	}

	private createDefaultLWCFile(
		componentName: string,
		fileType: string,
		componentPath: string
	): GeneratedFile | null {
		let fileName: string;
		let content: string;
		let type: 'lwc' | 'metadata';

		switch (fileType) {
			case 'js':
				fileName = `${componentName}.js`;
				content = this.getDefaultLWCJS(componentName);
				type = 'lwc';
				break;
			case 'html':
				fileName = `${componentName}.html`;
				content = this.getDefaultLWCHTML(componentName);
				type = 'lwc';
				break;
			case 'css':
				fileName = `${componentName}.css`;
				content = this.getDefaultLWCCSS();
				type = 'lwc';
				break;
			case 'js-meta.xml':
				fileName = `${componentName}.js-meta.xml`;
				content = this.getDefaultLWCMetadata(componentName);
				type = 'metadata';
				break;
			default:
				return null;
		}

		const fullPath = path.join(componentPath, fileName);
		fs.writeFileSync(fullPath, content, 'utf8');

		return {
			name: fileName,
			content: content,
			path: fullPath,
			type: type
		};
	}

	private getLWCFileType(fileName: string): string {
		const ext = path.extname(fileName);
		switch (ext) {
			case '.js': return 'js';
			case '.html': return 'html';
			case '.css': return 'css';
			case '.xml': return 'js-meta.xml';
			default: return 'other';
		}
	}

	private cleanCodeContent(content: string): string {
		// Remove markdown code block syntax
		content = content.replace(/^```\w*\n?/gm, '');
		content = content.replace(/```$/gm, '');

		// Trim whitespace but preserve formatting
		content = content.trim();

		return content;
	}

	private generateApexMetadata(className: string): string {
		return `<?xml version="1.0" encoding="UTF-8"?>
<ApexClass xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>60.0</apiVersion>
    <status>Active</status>
</ApexClass>`;
	}

	private generateTriggerMetadata(triggerName: string): string {
		return `<?xml version="1.0" encoding="UTF-8"?>
<ApexTrigger xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>60.0</apiVersion>
    <status>Active</status>
</ApexTrigger>`;
	}

	private getDefaultLWCJS(componentName: string): string {
		return `import { LightningElement } from 'lwc';

export default class ${this.toPascalCase(componentName)} extends LightningElement {
    // Component properties

    // Component methods

    // Lifecycle hooks
    connectedCallback() {
        // Component initialization
    }
}`;
	}

	private getDefaultLWCHTML(componentName: string): string {
		return `<template>
    <lightning-card title="${this.toTitleCase(componentName)}">
        <div class="slds-m-around_medium">
            <!-- Component content goes here -->
            <p>Hello from ${this.toTitleCase(componentName)}!</p>
        </div>
    </lightning-card>
</template>`;
	}

	private getDefaultLWCCSS(): string {
		return `/* Component-specific styles */
.container {
    padding: 1rem;
}`;
	}

	private getDefaultLWCMetadata(componentName: string): string {
		return `<?xml version="1.0" encoding="UTF-8"?>
<LightningComponentBundle xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>60.0</apiVersion>
    <isExposed>true</isExposed>
    <targets>
        <target>lightning__AppPage</target>
        <target>lightning__RecordPage</target>
        <target>lightning__HomePage</target>
    </targets>
</LightningComponentBundle>`;
	}

	private async promptForClassName(type: string): Promise<string | undefined> {
		return await vscode.window.showInputBox({
			prompt: `Enter the ${type} class name`,
			placeHolder: 'e.g., AccountHandler, ContactUtility',
			validateInput: (value: string) => {
				if (!value.trim()) {
					return 'Class name is required';
				}
				if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(value)) {
					return 'Invalid class name. Use only letters, numbers, and underscores.';
				}
				return null;
			}
		});
	}

	private async promptForComponentName(): Promise<string | undefined> {
		return await vscode.window.showInputBox({
			prompt: 'Enter the Lightning Web Component name',
			placeHolder: 'e.g., accountList, contactForm (camelCase)',
			validateInput: (value: string) => {
				if (!value.trim()) {
					return 'Component name is required';
				}
				if (!/^[a-z][a-zA-Z0-9]*$/.test(value)) {
					return 'Component name must start with lowercase letter and use camelCase';
				}
				return null;
			}
		});
	}

	private getWorkspaceRoot(): string {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		return workspaceFolders ? workspaceFolders[0].uri.fsPath : '';
	}

	private getApexPath(): string {
		const workspaceRoot = this.getWorkspaceRoot();
		return path.join(workspaceRoot, 'force-app', 'main', 'default', 'classes');
	}

	private getTriggerPath(): string {
		const workspaceRoot = this.getWorkspaceRoot();
		return path.join(workspaceRoot, 'force-app', 'main', 'default', 'triggers');
	}

	private getLWCPath(): string {
		const workspaceRoot = this.getWorkspaceRoot();
		return path.join(workspaceRoot, 'force-app', 'main', 'default', 'lwc');
	}

	private toPascalCase(str: string): string {
		return str.charAt(0).toUpperCase() + str.slice(1);
	}

	private toTitleCase(str: string): string {
		return str.replace(/([A-Z])/g, ' $1').replace(/^./, function (str) {
			return str.toUpperCase();
		}).trim();
	}

	public async validateGeneratedCode(files: GeneratedFile[]): Promise<{ valid: boolean, errors: string[] }> {
		const errors: string[] = [];

		for (const file of files) {
			try {
				if (file.type === 'apex' || file.type === 'trigger') {
					// Basic Apex syntax validation
					if (!this.validateApexSyntax(file.content)) {
						errors.push(`${file.name}: Invalid Apex syntax`);
					}
				} else if (file.type === 'lwc') {
					// Basic LWC validation
					if (file.name.endsWith('.js') && !this.validateLWCJS(file.content)) {
						errors.push(`${file.name}: Invalid LWC JavaScript`);
					}
				}
			} catch (error) {
				errors.push(`${file.name}: Validation error - ${error}`);
			}
		}

		return {
			valid: errors.length === 0,
			errors: errors
		};
	}

	private validateApexSyntax(content: string): boolean {
		// Basic syntax checks
		const requiredPatterns = [
			/\b(class|trigger)\s+\w+/i,  // Has class or trigger declaration
		];

		const forbiddenPatterns = [
			/\bSystem\.debug\s*\(\s*['"][^'"]*\$\{.*\}\s*['"]\s*\)/i,  // Template literals in debug
		];

		for (const pattern of requiredPatterns) {
			if (!pattern.test(content)) {
				return false;
			}
		}

		for (const pattern of forbiddenPatterns) {
			if (pattern.test(content)) {
				return false;
			}
		}

		return true;
	}

	private validateLWCJS(content: string): boolean {
		// Check for basic LWC structure
		return content.includes('LightningElement') && content.includes('export default');
	}
}
