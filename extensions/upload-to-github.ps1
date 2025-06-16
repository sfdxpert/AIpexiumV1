# Safe GitHub Upload Script for Aipex Assistant Extension
# Run this from D:\sfdxpert\vscode> directory

Write-Host "🚀 Aipex Assistant GitHub Upload Script" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Step 1: Create backup of current extension
Write-Host "`n📦 Step 1: Creating backup of current extension..." -ForegroundColor Yellow

$backupDir = "D:\sfdxpert\aipex-assistant-backup-$(Get-Date -Format 'yyyy-MM-dd-HHmm')"
Write-Host "Creating backup at: $backupDir" -ForegroundColor Cyan

if (Test-Path "extensions\aipex-assistant") {
    Copy-Item -Path "extensions\aipex-assistant" -Destination $backupDir -Recurse
    Write-Host "✅ Backup created successfully!" -ForegroundColor Green
} else {
    Write-Host "❌ Extension directory not found at extensions\aipex-assistant" -ForegroundColor Red
    Write-Host "Please make sure you're in the correct directory and the extension exists." -ForegroundColor Red
    exit 1
}

# Step 2: Setup AIpexium repository
Write-Host "`n🔧 Step 2: Setting up AIpexium repository..." -ForegroundColor Yellow

$repoDir = "D:\sfdxpert\AIpexium"

# Check if repo already exists
if (Test-Path $repoDir) {
    Write-Host "Repository directory already exists at: $repoDir" -ForegroundColor Cyan
    $choice = Read-Host "Do you want to use existing directory? (y/n)"
    if ($choice -ne "y") {
        Write-Host "❌ Operation cancelled by user" -ForegroundColor Red
        exit 1
    }

    # Navigate to existing repo and pull latest
    Set-Location $repoDir
    Write-Host "Pulling latest changes..." -ForegroundColor Cyan
    git pull origin main 2>$null
    if ($LASTEXITCODE -ne 0) {
        git pull origin master 2>$null
    }
} else {
    # Clone the repository
    Write-Host "Cloning repository..." -ForegroundColor Cyan
    Set-Location "D:\sfdxpert"
    git clone https://github.com/sfdxpert/AIpexium.git

    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to clone repository. Please check:" -ForegroundColor Red
        Write-Host "  - Internet connection" -ForegroundColor Red
        Write-Host "  - Repository URL: https://github.com/sfdxpert/AIpexium" -ForegroundColor Red
        Write-Host "  - Git credentials/permissions" -ForegroundColor Red
        exit 1
    }

    Set-Location $repoDir
}

Write-Host "✅ Repository setup complete!" -ForegroundColor Green

# Step 3: Create proper directory structure
Write-Host "`n📁 Step 3: Creating directory structure..." -ForegroundColor Yellow

# Create extensions directory if it doesn't exist
if (!(Test-Path "extensions")) {
    New-Item -ItemType Directory -Path "extensions" -Force
    Write-Host "Created extensions directory" -ForegroundColor Cyan
}

# Step 4: Copy extension files safely
Write-Host "`n📋 Step 4: Copying extension files..." -ForegroundColor Yellow

$sourceDir = "D:\sfdxpert\vscode\extensions\aipex-assistant"
$targetDir = "extensions\aipex-assistant"

# Remove existing target if it exists (after confirming)
if (Test-Path $targetDir) {
    Write-Host "Target directory already exists: $targetDir" -ForegroundColor Yellow
    $overwrite = Read-Host "Overwrite existing extension? (y/n)"
    if ($overwrite -eq "y") {
        Remove-Item -Path $targetDir -Recurse -Force
        Write-Host "Removed existing extension directory" -ForegroundColor Cyan
    } else {
        Write-Host "❌ Operation cancelled to prevent overwriting" -ForegroundColor Red
        exit 1
    }
}

# Copy the extension
Copy-Item -Path $sourceDir -Destination $targetDir -Recurse
Write-Host "✅ Extension files copied successfully!" -ForegroundColor Green

# Step 5: Create/update README and other files
Write-Host "`n📝 Step 5: Creating repository files..." -ForegroundColor Yellow

# Create main README.md if it doesn't exist
if (!(Test-Path "README.md")) {
    @"
# 🤖 AIpexium - AI-Powered Salesforce IDE

AIpexium is a VS Code fork specifically designed for Salesforce development, featuring the powerful **Aipex Assistant** - an AI-powered development companion.

## ✨ Features

### 🚀 Aipex Assistant Extension
- **AI-Powered Code Generation**: Generate Apex classes, triggers, and Lightning Web Components
- **SOQL Query Builder**: Build optimized SOQL queries with natural language
- **Code Explanation**: Understand complex Salesforce code with detailed explanations
- **Test Generation**: Create comprehensive test classes automatically
- **Salesforce Integration**: Direct deployment to your Salesforce orgs

### 🛠️ Enhanced Salesforce Development
- Built-in SFDX support
- Salesforce-specific themes and snippets
- Optimized for Salesforce development workflows
- Modern VS Code fork with latest features

## 📦 Installation

### Built-in Extension
The Aipex Assistant comes pre-installed with AIpexium IDE.

### Manual Installation
\`\`\`bash
# Clone the repository
git clone https://github.com/sfdxpert/AIpexium.git

# Navigate to the extension
cd AIpexium/extensions/aipex-assistant

# Install dependencies
npm install

# Build the extension
npm run compile
\`\`\`

## 🚀 Getting Started

1. **Open AIpexium IDE**
2. **Click the 🤖 robot icon** in the Activity Bar
3. **Configure your AI provider** (OpenAI, Anthropic, or Azure)
4. **Connect to your Salesforce org**
5. **Start building with AI assistance!**

## 📚 Documentation

- [Extension Documentation](extensions/aipex-assistant/README.md)
- [Setup Guide](docs/setup.md)
- [API Configuration](docs/api-setup.md)

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Links

- [VS Code](https://code.visualstudio.com/)
- [Salesforce DX](https://developer.salesforce.com/tools/sfdxcli)
- [Salesforce Extensions for VS Code](https://marketplace.visualstudio.com/items?itemName=salesforce.salesforcedx-vscode)

---

**Made with ❤️ for the Salesforce Developer Community**
"@ | Out-File -FilePath "README.md" -Encoding UTF8
    Write-Host "Created main README.md" -ForegroundColor Cyan
}

# Create .gitignore if it doesn't exist
if (!(Test-Path ".gitignore")) {
    @"
# Node modules
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Build outputs
out/
dist/
*.vsix

# VS Code
.vscode/settings.json
.vscode/launch.json
.vscode/extensions.json

# Environment files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# OS files
.DS_Store
Thumbs.db

# Logs
logs
*.log

# Temporary files
tmp/
temp/

# Salesforce
.sfdx/
.localdevserver/
deploy/

# IDE
.idea/
*.swp
*.swo
*~
"@ | Out-File -FilePath ".gitignore" -Encoding UTF8
    Write-Host "Created .gitignore" -ForegroundColor Cyan
}

# Step 6: Git operations
Write-Host "`n🔄 Step 6: Git operations..." -ForegroundColor Yellow

# Check git status
Write-Host "Current git status:" -ForegroundColor Cyan
git status

# Add files
Write-Host "`nAdding files to git..." -ForegroundColor Cyan
git add .

# Check if there are changes to commit
$changes = git status --porcelain
if ($changes) {
    Write-Host "`nFiles ready to commit:" -ForegroundColor Cyan
    git status --short

    # Get commit message
    $defaultMessage = "Add Aipex Assistant extension with modern Cline-inspired UI"
    $commitMessage = Read-Host "Enter commit message (or press Enter for default): '$defaultMessage'"
    if ([string]::IsNullOrWhiteSpace($commitMessage)) {
        $commitMessage = $defaultMessage
    }

    # Commit
    Write-Host "`nCommitting changes..." -ForegroundColor Cyan
    git commit -m $commitMessage

    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Changes committed successfully!" -ForegroundColor Green

        # Push to GitHub
        $push = Read-Host "Push to GitHub now? (y/n)"
        if ($push -eq "y") {
            Write-Host "Pushing to GitHub..." -ForegroundColor Cyan
            git push origin main 2>$null
            if ($LASTEXITCODE -ne 0) {
                git push origin master 2>$null
            }

            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ Successfully pushed to GitHub!" -ForegroundColor Green
            } else {
                Write-Host "❌ Failed to push. You may need to:" -ForegroundColor Red
                Write-Host "  - Set up GitHub authentication (Personal Access Token)" -ForegroundColor Red
                Write-Host "  - Check branch name (main vs master)" -ForegroundColor Red
                Write-Host "  - Run: git push origin main" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "❌ Commit failed" -ForegroundColor Red
    }
} else {
    Write-Host "No changes to commit" -ForegroundColor Yellow
}

# Step 7: Summary and next steps
Write-Host "`n🎉 Upload Complete!" -ForegroundColor Green
Write-Host "===================" -ForegroundColor Green
Write-Host "Repository location: $repoDir" -ForegroundColor Cyan
Write-Host "Backup location: $backupDir" -ForegroundColor Cyan
Write-Host "GitHub URL: https://github.com/sfdxpert/AIpexium" -ForegroundColor Cyan

Write-Host "`n📋 Next Steps:" -ForegroundColor Yellow
Write-Host "1. Visit your GitHub repository to verify the upload" -ForegroundColor White
Write-Host "2. Add collaborators if needed" -ForegroundColor White
Write-Host "3. Set up GitHub Pages for documentation (optional)" -ForegroundColor White
Write-Host "4. Create releases for distribution" -ForegroundColor White

Write-Host "`n🔧 Development Commands:" -ForegroundColor Yellow
Write-Host "cd $repoDir/extensions/aipex-assistant" -ForegroundColor White
Write-Host "npm install          # Install dependencies" -ForegroundColor White
Write-Host "npm run compile      # Build extension" -ForegroundColor White
Write-Host "npm run watch        # Watch for changes" -ForegroundColor White

Write-Host "`n✅ Your Aipex Assistant extension is now on GitHub!" -ForegroundColor Green
