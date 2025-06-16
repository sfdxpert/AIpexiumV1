import * as vscode from 'vscode';
import axios from 'axios';

export interface ChatContext {
	currentFile?: {
		fileName: string;
		language: string;
		content: string;
	};
	workspace?: {
		name?: string;
		folders: string[];
	};
	salesforce?: {
		connected: boolean;
		orgName?: string;
		username?: string;
	};
}

export interface AIResponse {
	content: string;
	suggestions?: string[];
	files?: Array<{
		name: string;
		content: string;
		type: string;
	}>;
}

export class AIService {
	private _context: vscode.ExtensionContext;
	private _apiKey: string | undefined;
	private _provider: string;
	private _baseUrl: string;

	constructor(context: vscode.ExtensionContext) {
		this._context = context;
		this._provider = this.getConfigValue('aipex.aiProvider') || 'openai';
		this._apiKey = this.getConfigValue('aipex.apiKey');
		this._baseUrl = this.getProviderBaseUrl();
	}

	private getConfigValue(key: string): string | undefined {
		return vscode.workspace.getConfiguration().get(key);
	}

	private getProviderBaseUrl(): string {
		switch (this._provider) {
			case 'openai':
				return 'https://api.openai.com/v1';
			case 'anthropic':
				return 'https://api.anthropic.com/v1';
			case 'azure':
				return this.getConfigValue('aipex.azureEndpoint') || '';
			default:
				return 'https://api.openai.com/v1';
		}
	}

	public async chat(message: string, context?: ChatContext): Promise<string> {
		try {
			if (!this._apiKey) {
				return this.handleMissingApiKey();
			}

			const systemPrompt = this.buildSystemPrompt(context);
			const response = await this.makeAPICall(message, systemPrompt);

			return response;
		} catch (error) {
			console.error('AI Service Error:', error);
			return this.handleError(error);
		}
	}

	public async generateApexClass(description: string): Promise<string> {
		const prompt = `Generate a complete Apex class based on this description: "${description}"

Requirements:
- Follow Salesforce best practices
- Include proper error handling
- Add comprehensive comments
- Use bulkified patterns where applicable
- Include a corresponding test class
- Follow naming conventions

Please provide:
1. The main Apex class
2. A test class with good coverage
3. Brief explanation of the implementation`;

		return await this.chat(prompt);
	}

	public async generateLWC(description: string): Promise<string> {
		const prompt = `Generate a complete Lightning Web Component based on this description: "${description}"

Requirements:
- Follow LWC best practices
- Include proper error handling
- Use Lightning Design System (SLDS)
- Include accessibility features
- Add comprehensive comments
- Use modern JavaScript patterns

Please provide:
1. JavaScript controller (.js)
2. HTML template (.html)
3. CSS styles (.css)
4. XML metadata (.js-meta.xml)
5. Brief explanation of the component structure`;

		return await this.chat(prompt);
	}

	public async generateTrigger(description: string): Promise<string> {
		const prompt = `Generate a complete Apex trigger based on this description: "${description}"

Requirements:
- Follow trigger best practices (one trigger per object)
- Use trigger handler pattern
- Include proper bulkification
- Add comprehensive error handling
- Include governor limit considerations
- Add unit tests

Please provide:
1. The trigger file
2. Trigger handler class
3. Test class with good coverage
4. Brief explanation of the trigger logic`;

		return await this.chat(prompt);
	}

	public async buildSOQL(description: string): Promise<string> {
		const prompt = `Build a SOQL query based on this description: "${description}"

Requirements:
- Use proper SOQL syntax
- Consider query optimization
- Include relevant fields and relationships
- Add LIMIT clauses where appropriate
- Consider security with WITH SECURITY_ENFORCED
- Explain the query logic

Please provide:
1. The SOQL query
2. Explanation of what it returns
3. Any performance considerations
4. Alternative query approaches if applicable`;

		return await this.chat(prompt);
	}

	public async explainCode(code: string, language?: string): Promise<string> {
		const prompt = `Please explain this ${language || 'Salesforce'} code in detail:

\`\`\`${language || ''}
${code}
\`\`\`

Please provide:
1. High-level overview of what the code does
2. Line-by-line explanation of key parts
3. Best practices being followed or violated
4. Potential improvements
5. Any Salesforce-specific considerations`;

		return await this.chat(prompt);
	}

	public async generateTests(code: string): Promise<string> {
		const prompt = `Generate comprehensive test cases for this Apex code:

\`\`\`apex
${code}
\`\`\`

Requirements:
- Achieve at least 95% code coverage
- Test positive and negative scenarios
- Include edge cases
- Use proper test data setup
- Follow Salesforce testing best practices
- Include assertions for expected behavior

Please provide:
1. Complete test class
2. Test data setup methods
3. Individual test methods for each scenario
4. Explanation of test coverage`;

		return await this.chat(prompt);
	}

	public async reviewCode(code: string, language?: string): Promise<string> {
		const prompt = `Please review this ${language || 'Salesforce'} code for:

\`\`\`${language || ''}
${code}
\`\`\`

Review criteria:
- Code quality and readability
- Performance considerations
- Security best practices
- Salesforce-specific best practices
- Governor limit considerations
- Error handling
- Maintainability

Please provide:
1. Overall assessment
2. Specific issues found
3. Recommended improvements
4. Security considerations
5. Performance optimization suggestions`;

		return await this.chat(prompt);
	}

	public async optimizeQuery(query: string): Promise<string> {
		const prompt = `Analyze and optimize this SOQL query:

\`\`\`soql
${query}
\`\`\`

Please provide:
1. Performance analysis
2. Optimization suggestions
3. Index considerations
4. Alternative query approaches
5. Optimized version of the query
6. Explanation of improvements`;

		return await this.chat(prompt);
	}

	private buildSystemPrompt(context?: ChatContext): string {
		let systemPrompt = `You are Aipex Assistant, an expert Salesforce development AI assistant integrated into Aipexium IDE (VS Code fork). You specialize in:

- Apex development (classes, triggers, batch jobs)
- Lightning Web Components (LWC)
- SOQL/SOSL queries
- Salesforce best practices
- Code optimization and review
- Test class generation
- Deployment guidance

Always provide:
- Complete, working code examples
- Comprehensive comments
- Best practice implementations
- Error handling
- Security considerations

Code Style Preferences:
- Use descriptive variable names
- Include proper error handling
- Follow Salesforce naming conventions
- Implement bulkification patterns
- Add comprehensive logging where appropriate`;

		if (context?.currentFile) {
			systemPrompt += `\n\nCurrent file context:
- File: ${context.currentFile.fileName}
- Language: ${context.currentFile.language}`;
		}

		if (context?.salesforce?.connected) {
			systemPrompt += `\n\nSalesforce context:
- Connected to org: ${context.salesforce.orgName || context.salesforce.username}
- Can deploy code directly to org`;
		}

		if (context?.workspace) {
			systemPrompt += `\n\nWorkspace: ${context.workspace.name || 'Unknown'}`;
		}

		return systemPrompt;
	}

	private async makeAPICall(message: string, systemPrompt: string): Promise<string> {
		switch (this._provider) {
			case 'openai':
				return await this.callOpenAI(message, systemPrompt);
			case 'anthropic':
				return await this.callAnthropic(message, systemPrompt);
			case 'azure':
				return await this.callAzureOpenAI(message, systemPrompt);
			default:
				throw new Error(`Unsupported AI provider: ${this._provider}`);
		}
	}

	private async callOpenAI(message: string, systemPrompt: string): Promise<string> {
		const response = await axios.post(
			`${this._baseUrl}/chat/completions`,
			{
				model: 'gpt-4',
				messages: [
					{ role: 'system', content: systemPrompt },
					{ role: 'user', content: message }
				],
				temperature: 0.7,
				max_tokens: 4000
			},
			{
				headers: {
					'Authorization': `Bearer ${this._apiKey}`,
					'Content-Type': 'application/json'
				}
			}
		);

		return response.data.choices[0].message.content;
	}

	private async callAnthropic(message: string, systemPrompt: string): Promise<string> {
		const response = await axios.post(
			`${this._baseUrl}/messages`,
			{
				model: 'claude-3-sonnet-20240229',
				max_tokens: 4000,
				system: systemPrompt,
				messages: [
					{ role: 'user', content: message }
				]
			},
			{
				headers: {
					'x-api-key': this._apiKey,
					'Content-Type': 'application/json',
					'anthropic-version': '2023-06-01'
				}
			}
		);

		return response.data.content[0].text;
	}

	private async callAzureOpenAI(message: string, systemPrompt: string): Promise<string> {
		const deploymentName = this.getConfigValue('aipex.azureDeploymentName');
		const apiVersion = this.getConfigValue('aipex.azureApiVersion') || '2023-12-01-preview';

		const response = await axios.post(
			`${this._baseUrl}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`,
			{
				messages: [
					{ role: 'system', content: systemPrompt },
					{ role: 'user', content: message }
				],
				temperature: 0.7,
				max_tokens: 4000
			},
			{
				headers: {
					'api-key': this._apiKey,
					'Content-Type': 'application/json'
				}
			}
		);

		return response.data.choices[0].message.content;
	}

	private handleMissingApiKey(): string {
		const setupInstructions = this.getSetupInstructions();

		// Show setup notification
		vscode.window.showWarningMessage(
			'AI API key not configured. Please set up your API key to use Aipex Assistant.',
			'Setup Now'
		).then(selection => {
			if (selection === 'Setup Now') {
				this.showApiKeySetup();
			}
		});

		return `🔑 **API Key Required**

To use Aipex Assistant, please configure your AI provider API key:

${setupInstructions}

Once configured, I'll be ready to help with your Salesforce development!`;
	}

	private getSetupInstructions(): string {
		switch (this._provider) {
			case 'openai':
				return `1. Go to Settings → Extensions → Aipex Assistant
2. Set your OpenAI API key
3. Get your API key from: https://platform.openai.com/api-keys`;

			case 'anthropic':
				return `1. Go to Settings → Extensions → Aipex Assistant
2. Set your Anthropic API key
3. Get your API key from: https://console.anthropic.com/`;

			case 'azure':
				return `1. Go to Settings → Extensions → Aipex Assistant
2. Set your Azure OpenAI API key and endpoint
3. Configure your deployment name`;

			default:
				return 'Please configure your AI provider settings.';
		}
	}

	private async showApiKeySetup(): Promise<void> {
		const apiKey = await vscode.window.showInputBox({
			prompt: `Enter your ${this._provider.toUpperCase()} API key`,
			password: true,
			placeHolder: 'sk-...'
		});

		if (apiKey) {
			await vscode.workspace.getConfiguration().update(
				'aipex.apiKey',
				apiKey,
				vscode.ConfigurationTarget.Global
			);

			this._apiKey = apiKey;

			vscode.window.showInformationMessage(
				'✅ API key saved! Aipex Assistant is now ready to use.'
			);
		}
	}

	private handleError(error: any): string {
		if (error.response?.status === 401) {
			return `🔑 **Authentication Error**

Your API key appears to be invalid. Please check your API key configuration in Settings → Extensions → Aipex Assistant.`;
		}

		if (error.response?.status === 429) {
			return `⏰ **Rate Limit Exceeded**

You've hit the rate limit for your API provider. Please wait a moment and try again.`;
		}

		if (error.response?.status === 403) {
			return `🚫 **Access Denied**

Your API key doesn't have permission to access this service. Please check your API key permissions.`;
		}

		if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
			return `🌐 **Connection Error**

Unable to connect to the AI service. Please check your internet connection and try again.`;
		}

		console.error('AI Service Error Details:', error);

		return `❌ **Error**

I encountered an error while processing your request. Please try again or check your configuration.

Error details: ${error.message || 'Unknown error'}`;
	}

	public async checkHealth(): Promise<boolean> {
		try {
			if (!this._apiKey) return false;

			const testResponse = await this.chat('Hello', {});
			return testResponse.length > 0;
		} catch (error) {
			return false;
		}
	}

	public getProviderInfo(): { provider: string; configured: boolean } {
		return {
			provider: this._provider,
			configured: !!this._apiKey
		};
	}
}
