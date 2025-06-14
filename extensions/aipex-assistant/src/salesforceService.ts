import * as vscode from 'vscode';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs';

const execAsync = promisify(exec);

export interface OrgInfo {
	connected: boolean;
	orgName?: string;
	username?: string;
	orgId?: string;
	instanceUrl?: string;
	accessToken?: string;
	alias?: string;
}

export interface MetadataType {
	name: string;
	members: string[];
}

export interface DeployResult {
	success: boolean;
	message: string;
	details?: any;
}

export class SalesforceService {
	private _context: vscode.ExtensionContext;
	private _currentOrg: OrgInfo | null = null;
	private _sfdxPath: string = 'sfdx';

	constructor(context: vscode.ExtensionContext) {
		this._context = context;
	}

	public async initialize(): Promise<void> {
		try {
			// Check if SFDX CLI is available
			await this.checkSfdxCli();

			// Auto-detect current org if project exists
			if (this.isInSalesforceProject()) {
				await this.detectCurrentOrg();
			}
		} catch (error) {
			console.warn('SFDX CLI not available or no Salesforce project detected');
		}
	}

	public async checkSfdxCli(): Promise<boolean> {
		try {
			const { stdout } = await execAsync('sfdx --version');
			console.log('SFDX CLI version:', stdout.trim());
			return true;
		} catch (error) {
			// Try sf CLI as fallback
			try {
				const { stdout } = await execAsync('sf --version');
				this._sfdxPath = 'sf';
				console.log('SF CLI version:', stdout.trim());
				return true;
			} catch (sfError) {
				throw new Error('Neither SFDX nor SF CLI is installed or available in PATH');
			}
		}
	}

	public isInSalesforceProject(): boolean {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		if (!workspaceFolders) return false;

		return workspaceFolders.some(folder => {
			const sfdxProjectPath = path.join(folder.uri.fsPath, 'sfdx-project.json');
			return fs.existsSync(sfdxProjectPath);
		});
	}

	public async getProjectConfig(): Promise<any> {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		if (!workspaceFolders) return null;

		for (const folder of workspaceFolders) {
			const sfdxProjectPath = path.join(folder.uri.fsPath, 'sfdx-project.json');
			if (fs.existsSync(sfdxProjectPath)) {
				const content = fs.readFileSync(sfdxProjectPath, 'utf8');
				return JSON.parse(content);
			}
		}
		return null;
	}

	public async detectCurrentOrg(): Promise<void> {
		try {
			const command = this._sfdxPath === 'sf'
				? 'sf org display --json'
				: 'sfdx force:org:display --json';

			const { stdout } = await execAsync(command, { cwd: this.getWorkspaceRoot() });
			const result = JSON.parse(stdout);

			if (result.status === 0 && result.result) {
				this._currentOrg = {
					connected: true,
					orgName: result.result.connectedStatus === 'Connected' ?
						(result.result.orgName || result.result.username) : undefined,
					username: result.result.username,
					orgId: result.result.orgId,
					instanceUrl: result.result.instanceUrl,
					accessToken: result.result.accessToken,
					alias: result.result.alias
				};
			} else {
				this._currentOrg = { connected: false };
			}
		} catch (error) {
			this._currentOrg = { connected: false };
			console.warn('Could not detect current org:', error);
		}
	}

	public async getOrgInfo(): Promise<OrgInfo> {
		if (!this._currentOrg) {
			await this.detectCurrentOrg();
		}
		return this._currentOrg || { connected: false };
	}

	public async isConnectedToOrg(): Promise<boolean> {
		const orgInfo = await this.getOrgInfo();
		return orgInfo.connected;
	}

	public async connectToOrg(): Promise<boolean> {
		try {
			// Show org connection options
			const option = await vscode.window.showQuickPick([
				{
					label: '🌐 Authorize Production/Developer Org',
					description: 'Connect to a production or developer edition org',
					detail: 'auth:web:login'
				},
				{
					label: '🏖️ Authorize Sandbox',
					description: 'Connect to a sandbox org',
					detail: 'auth:web:login --setdefaultdevhubusername'
				},
				{
					label: '⚡ Use Existing Alias',
					description: 'Set an existing org as default',
					detail: 'config:set'
				}
			], {
				placeHolder: 'Choose how to connect to Salesforce'
			});

			if (!option) return false;

			if (option.detail === 'config:set') {
				return await this.setDefaultOrg();
			} else {
				return await this.authorizeOrg(option.detail.includes('sandbox'));
			}
		} catch (error) {
			vscode.window.showErrorMessage(`Failed to connect to org: ${error}`);
			return false;
		}
	}

	private async authorizeOrg(isSandbox: boolean = false): Promise<boolean> {
		try {
			const alias = await vscode.window.showInputBox({
				prompt: 'Enter an alias for this org',
				placeHolder: 'e.g., myorg, devhub, mysandbox'
			});

			if (!alias) return false;

			const sandboxFlag = isSandbox ? ' --instanceurl https://test.salesforce.com' : '';
			const command = this._sfdxPath === 'sf'
				? `sf org login web --alias ${alias}${sandboxFlag} --setdefaultusername`
				: `sfdx force:auth:web:login --alias ${alias}${sandboxFlag} --setdefaultusername`;

			vscode.window.showInformationMessage('Opening browser for Salesforce authentication...');

			await execAsync(command, { cwd: this.getWorkspaceRoot() });

			// Refresh org info
			await this.detectCurrentOrg();

			vscode.window.showInformationMessage(`✅ Successfully connected to ${alias}`);
			return true;
		} catch (error) {
			throw new Error(`Authentication failed: ${error}`);
		}
	}

	private async setDefaultOrg(): Promise<boolean> {
		try {
			// Get list of authorized orgs
			const orgs = await this.getAuthorizedOrgs();

			if (orgs.length === 0) {
				vscode.window.showWarningMessage('No authorized orgs found. Please authorize an org first.');
				return false;
			}

			const selectedOrg = await vscode.window.showQuickPick(
				orgs.map(org => ({
					label: `${org.alias || org.username}`,
					description: org.username,
					detail: `${org.orgId} - ${org.instanceUrl}`,
					org: org
				})),
				{
					placeHolder: 'Select org to set as default'
				}
			);

			if (!selectedOrg) return false;

			const command = this._sfdxPath === 'sf'
				? `sf config set target-org ${selectedOrg.org.alias || selectedOrg.org.username}`
				: `sfdx force:config:set defaultusername=${selectedOrg.org.alias || selectedOrg.org.username}`;

			await execAsync(command, { cwd: this.getWorkspaceRoot() });

			// Refresh org info
			await this.detectCurrentOrg();

			vscode.window.showInformationMessage(`✅ Set ${selectedOrg.label} as default org`);
			return true;
		} catch (error) {
			throw new Error(`Failed to set default org: ${error}`);
		}
	}

	public async getAuthorizedOrgs(): Promise<any[]> {
		try {
			const command = this._sfdxPath === 'sf'
				? 'sf org list --json'
				: 'sfdx force:org:list --json';

			const { stdout } = await execAsync(command);
			const result = JSON.parse(stdout);

			if (result.status === 0 && result.result) {
				return [
					...(result.result.nonScratchOrgs || []),
					...(result.result.scratchOrgs || [])
				];
			}
			return [];
		} catch (error) {
			console.error('Failed to get authorized orgs:', error);
			return [];
		}
	}

	public async deployToOrg(sourcePath?: string): Promise<DeployResult> {
		try {
			if (!await this.isConnectedToOrg()) {
				throw new Error('Not connected to any Salesforce org');
			}

			const deployPath = sourcePath || this.getDefaultSourcePath();

			if (!deployPath || !fs.existsSync(deployPath)) {
				throw new Error('No source files found to deploy');
			}

			// Show deployment confirmation
			const confirm = await vscode.window.showWarningMessage(
				`Deploy source to ${this._currentOrg?.orgName || 'current org'}?`,
				{ modal: true },
				'Deploy', 'Cancel'
			);

			if (confirm !== 'Deploy') {
				return { success: false, message: 'Deployment cancelled by user' };
			}

			// Execute deployment
			const command = this._sfdxPath === 'sf'
				? `sf project deploy start --source-dir "${deployPath}" --json`
				: `sfdx force:source:deploy --sourcepath "${deployPath}" --json`;

			vscode.window.showInformationMessage('🚀 Deploying to Salesforce...');

			const { stdout } = await execAsync(command, {
				cwd: this.getWorkspaceRoot(),
				timeout: 120000 // 2 minute timeout
			});

			const result = JSON.parse(stdout);

			if (result.status === 0 && result.result) {
				const deployResult = result.result;

				if (deployResult.success) {
					vscode.window.showInformationMessage('✅ Deployment successful!');
					return {
						success: true,
						message: `Successfully deployed ${deployResult.numberComponentsDeployed} components`,
						details: deployResult
					};
				} else {
					const errors = deployResult.details?.componentFailures || [];
					const errorMessage = errors.map((e: any) => `${e.fullName}: ${e.problem}`).join('\n');

					vscode.window.showErrorMessage('❌ Deployment failed');
					return {
						success: false,
						message: `Deployment failed:\n${errorMessage}`,
						details: deployResult
					};
				}
			} else {
				throw new Error('Unexpected deployment result format');
			}
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : 'Unknown deployment error';
			vscode.window.showErrorMessage(`❌ Deployment failed: ${errorMessage}`);
			return {
				success: false,
				message: errorMessage
			};
		}
	}

	public async retrieveMetadata(types: string[]): Promise<any> {
		try {
			if (!await this.isConnectedToOrg()) {
				throw new Error('Not connected to any Salesforce org');
			}

			const typeString = types.join(',');
			const command = this._sfdxPath === 'sf'
				? `sf project retrieve start --metadata ${typeString} --json`
				: `sfdx force:source:retrieve --metadata ${typeString} --json`;

			const { stdout } = await execAsync(command, { cwd: this.getWorkspaceRoot() });
			const result = JSON.parse(stdout);

			return result;
		} catch (error) {
			throw new Error(`Failed to retrieve metadata: ${error}`);
		}
	}

	public async runApexTests(className?: string): Promise<any> {
		try {
			if (!await this.isConnectedToOrg()) {
				throw new Error('Not connected to any Salesforce org');
			}

			const testFlag = className ? `--classnames ${className}` : '--testlevel RunLocalTests';
			const command = this._sfdxPath === 'sf'
				? `sf apex run test ${testFlag} --result-format json --code-coverage --json`
				: `sfdx force:apex:test:run ${testFlag} --resultformat json --codecoverage --json`;

			const { stdout } = await execAsync(command, {
				cwd: this.getWorkspaceRoot(),
				timeout: 300000 // 5 minute timeout for tests
			});

			const result = JSON.parse(stdout);
			return result;
		} catch (error) {
			throw new Error(`Failed to run tests: ${error}`);
		}
	}

	public async describeOrg(): Promise<any> {
		try {
			if (!await this.isConnectedToOrg()) {
				throw new Error('Not connected to any Salesforce org');
			}

			const command = this._sfdxPath === 'sf'
				? 'sf org display --json'
				: 'sfdx force:org:display --json';

			const { stdout } = await execAsync(command, { cwd: this.getWorkspaceRoot() });
			const result = JSON.parse(stdout);

			return result.result;
		} catch (error) {
			throw new Error(`Failed to describe org: ${error}`);
		}
	}

	public async executeApex(apexCode: string): Promise<any> {
		try {
			if (!await this.isConnectedToOrg()) {
				throw new Error('Not connected to any Salesforce org');
			}

			// Create temporary file for apex code
			const tempFile = path.join(this.getWorkspaceRoot(), '.temp_apex.apex');
			fs.writeFileSync(tempFile, apexCode);

			const command = this._sfdxPath === 'sf'
				? `sf apex run --file "${tempFile}" --json`
				: `sfdx force:apex:execute --apexcodefile "${tempFile}" --json`;

			try {
				const { stdout } = await execAsync(command, { cwd: this.getWorkspaceRoot() });
				const result = JSON.parse(stdout);
				return result;
			} finally {
				// Clean up temp file
				if (fs.existsSync(tempFile)) {
					fs.unlinkSync(tempFile);
				}
			}
		} catch (error) {
			throw new Error(`Failed to execute Apex: ${error}`);
		}
	}

	private getWorkspaceRoot(): string {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		return workspaceFolders ? workspaceFolders[0].uri.fsPath : '';
	}

	private getDefaultSourcePath(): string {
		const workspaceRoot = this.getWorkspaceRoot();

		// Try common source paths
		const commonPaths = [
			'force-app/main/default',
			'src',
			'force-app'
		];

		for (const relativePath of commonPaths) {
			const fullPath = path.join(workspaceRoot, relativePath);
			if (fs.existsSync(fullPath)) {
				return fullPath;
			}
		}

		return workspaceRoot;
	}
}
