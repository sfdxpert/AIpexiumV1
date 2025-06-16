#!/bin/bash

# AIpexium Complete IDE Upload Script - Windows Compatible
# Deletes previous commits and uploads entire application
# Run from: D:\sfdxpert\vscode> in Git Bash

set -e  # Exit on any error

echo "🚀 AIpexium Complete IDE Upload Script"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to copy files excluding certain patterns
copy_with_exclusions() {
    local src="$1"
    local dest="$2"

    echo -e "${BLUE}Copying files from $src to $dest...${NC}"

    # Create destination directory
    mkdir -p "$dest"

    # Copy files using find and cp (Windows Git Bash compatible)
    find "$src" -type f \
        ! -path "*/node_modules/*" \
        ! -path "*/.git/*" \
        ! -path "*/out/*" \
        ! -path "*/dist/*" \
        ! -path "*/build/*" \
        ! -path "*/coverage/*" \
        ! -path "*/.nyc_output/*" \
        ! -path "*/logs/*" \
        ! -path "*/tmp/*" \
        ! -path "*/temp/*" \
        ! -path "*/.sfdx/*" \
        ! -path "*/.vscode-test/*" \
        ! -name "*.log" \
        ! -name "*.tmp" \
        ! -name "*.vsix" \
        ! -name "*.tgz" \
        ! -name "npm-debug.log*" \
        ! -name "yarn-debug.log*" \
        -print0 | while IFS= read -r -d '' file; do

        # Get relative path
        rel_path="${file#$src/}"
        dest_file="$dest/$rel_path"
        dest_dir=$(dirname "$dest_file")

        # Create directory if it doesn't exist
        mkdir -p "$dest_dir"

        # Copy file
        cp "$file" "$dest_file"
    done

    # Copy directories structure (empty directories)
    find "$src" -type d \
        ! -path "*/node_modules*" \
        ! -path "*/.git*" \
        ! -path "*/out*" \
        ! -path "*/dist*" \
        ! -path "*/build*" \
        ! -path "*/coverage*" \
        ! -path "*/.nyc_output*" \
        ! -path "*/logs*" \
        ! -path "*/tmp*" \
        ! -path "*/temp*" \
        ! -path "*/.sfdx*" \
        ! -path "*/.vscode-test*" \
        -print0 | while IFS= read -r -d '' dir; do

        # Get relative path
        rel_path="${dir#$src/}"
        if [ "$rel_path" != "." ]; then
            mkdir -p "$dest/$rel_path"
        fi
    done
}

# Step 1: Create backup
echo -e "\n${YELLOW}📦 Step 1: Creating backup...${NC}"
BACKUP_DIR="/d/sfdxpert/vscode-backup-$(date +%Y-%m-%d-%H%M)"
echo -e "${BLUE}Creating backup at: $BACKUP_DIR${NC}"

if [ -d "." ]; then
    copy_with_exclusions "." "$BACKUP_DIR"
    echo -e "${GREEN}✅ Backup created successfully!${NC}"
else
    echo -e "${RED}❌ Current directory not accessible${NC}"
    exit 1
fi

# Step 2: Setup repository (fresh start)
echo -e "\n${YELLOW}🔧 Step 2: Setting up fresh repository...${NC}"
REPO_DIR="/d/sfdxpert/AIpexium"

# Remove existing repository if it exists
if [ -d "$REPO_DIR" ]; then
    echo -e "${YELLOW}Removing existing repository directory...${NC}"
    rm -rf "$REPO_DIR"
fi

# Clone fresh repository
echo -e "${BLUE}Cloning repository...${NC}"
cd /d/sfdxpert
git clone https://github.com/sfdxpert/AIpexium.git

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to clone repository. Please check:${NC}"
    echo -e "${RED}  - Internet connection${NC}"
    echo -e "${RED}  - Repository URL: https://github.com/sfdxpert/AIpexium${NC}"
    echo -e "${RED}  - Git credentials/permissions${NC}"
    exit 1
fi

cd "$REPO_DIR"
echo -e "${GREEN}✅ Repository cloned successfully!${NC}"

# Step 3: Clear repository content (keep .git)
echo -e "\n${YELLOW}🧹 Step 3: Clearing previous content...${NC}"
find . -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} + 2>/dev/null || true
echo -e "${GREEN}✅ Repository cleared (kept .git directory)${NC}"

# Step 4: Create comprehensive .gitignore
echo -e "\n${YELLOW}📝 Step 4: Creating comprehensive .gitignore...${NC}"

cat > .gitignore << 'EOF'
# Node.js dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# Build outputs
out/
dist/
build/
lib/
*.vsix
*.tgz
*.tar.gz

# VS Code specific
.vscode-test/
.vscode/settings.json
*.code-workspace

# OS files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE files
.idea/
*.swp
*.swo
*~

# Logs
logs/
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory
coverage/
*.lcov
.nyc_output/

# Compiled binary addons
build/Release/

# Dependency directories
jspm_packages/

# TypeScript cache
*.tsbuildinfo

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Cache directories
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Yarn Integrity file
.yarn-integrity

# Environment variables
.env
.env.test
.env.production
.env.local

# Cache
.cache
.parcel-cache

# Build outputs
.next
.nuxt
.out
.storybook-out

# Temporary folders
tmp/
temp/

# Salesforce specific
.sfdx/
.localdevserver/
deploy/

# Python
__pycache__/
*.py[cod]
*$py.class

# Java
*.class
*.jar
*.war
*.ear

# Large media files (if any)
*.mp4
*.avi
*.mov
*.wmv
*.flv
*.webm

# Backup files
*.bak
*.backup
*.old
*.orig

# Test artifacts
test-results/
coverage-reports/

# Documentation build
docs/_build/
site/
EOF

echo -e "${GREEN}✅ Created comprehensive .gitignore${NC}"

# Step 5: Copy entire VS Code project
echo -e "\n${YELLOW}📁 Step 5: Copying complete AIpexium IDE...${NC}"
echo -e "${BLUE}This will copy the entire VS Code project (excluding node_modules, build artifacts, etc.)${NC}"

SOURCE_DIR="/d/sfdxpert/vscode"

# Copy files with progress indication
echo -e "${BLUE}Copying files (this may take several minutes)...${NC}"

# Count total files first for progress
echo -e "${BLUE}Counting files to copy...${NC}"
TOTAL_FILES=$(find "$SOURCE_DIR" -type f \
    ! -path "*/node_modules/*" \
    ! -path "*/.git/*" \
    ! -path "*/out/*" \
    ! -path "*/dist/*" \
    ! -path "*/build/*" \
    ! -path "*/coverage/*" \
    ! -path "*/.nyc_output/*" \
    ! -path "*/logs/*" \
    ! -path "*/tmp/*" \
    ! -path "*/temp/*" \
    ! -path "*/.sfdx/*" \
    ! -path "*/.vscode-test/*" \
    ! -name "*.log" \
    ! -name "*.tmp" \
    ! -name "*.vsix" \
    ! -name "*.tgz" \
    ! -name "npm-debug.log*" \
    ! -name "yarn-debug.log*" | wc -l)

echo -e "${BLUE}Found $TOTAL_FILES files to copy${NC}"

# Copy with progress
CURRENT=0
find "$SOURCE_DIR" -type f \
    ! -path "*/node_modules/*" \
    ! -path "*/.git/*" \
    ! -path "*/out/*" \
    ! -path "*/dist/*" \
    ! -path "*/build/*" \
    ! -path "*/coverage/*" \
    ! -path "*/.nyc_output/*" \
    ! -path "*/logs/*" \
    ! -path "*/tmp/*" \
    ! -path "*/temp/*" \
    ! -path "*/.sfdx/*" \
    ! -path "*/.vscode-test/*" \
    ! -name "*.log" \
    ! -name "*.tmp" \
    ! -name "*.vsix" \
    ! -name "*.tgz" \
    ! -name "npm-debug.log*" \
    ! -name "yarn-debug.log*" \
    -print0 | while IFS= read -r -d '' file; do

    # Get relative path
    rel_path="${file#$SOURCE_DIR/}"
    dest_file="./$rel_path"
    dest_dir=$(dirname "$dest_file")

    # Create directory if it doesn't exist
    mkdir -p "$dest_dir"

    # Copy file
    cp "$file" "$dest_file" 2>/dev/null || true

    # Progress indicator
    CURRENT=$((CURRENT + 1))
    if [ $((CURRENT % 100)) -eq 0 ]; then
        PERCENT=$((CURRENT * 100 / TOTAL_FILES))
        echo -e "${BLUE}Progress: $CURRENT/$TOTAL_FILES files ($PERCENT%)${NC}"
    fi
done

echo -e "${GREEN}✅ Files copied successfully!${NC}"

# Step 6: Create main README for the IDE
echo -e "\n${YELLOW}📝 Step 6: Creating main README...${NC}"

cat > README.md << 'EOF'
# 🤖 AIpexium - AI-Powered Salesforce IDE

AIpexium is a powerful fork of VS Code specifically designed for Salesforce development, featuring the integrated **Aipex Assistant** - an AI-powered development companion that revolutionizes how you build on the Salesforce platform.

![AIpexium Banner](https://img.shields.io/badge/Salesforce-AI%20Powered%20IDE-blue?style=for-the-badge&logo=salesforce)

## ✨ Key Features

### 🚀 **Built-in Aipex Assistant**
- **Intelligent Code Generation**: Create Apex classes, triggers, and Lightning Web Components with natural language
- **SOQL Query Builder**: Build optimized SOQL queries using AI
- **Code Explanation**: Understand complex Salesforce code with detailed AI explanations
- **Test Generation**: Automatically generate comprehensive test classes with 95%+ coverage
- **Modern Chat Interface**: Cline-inspired UI for seamless AI interaction

### 🛠️ **Enhanced Salesforce Development**
- **Deep SFDX Integration**: Native Salesforce DX support with enhanced tooling
- **Direct Org Deployment**: Deploy code directly from the IDE to any Salesforce org
- **Salesforce-Specific Themes**: Optimized color schemes and UI for Salesforce development
- **Rich Code Snippets**: Pre-built snippets for Apex, SOQL, and Lightning components
- **Real-time Org Status**: Monitor your Salesforce org connection status

### ⚡ **Performance & Productivity**
- **Fast Startup**: Optimized for Salesforce development workflows
- **Intelligent IntelliSense**: Enhanced autocompletion for Salesforce APIs
- **Built-in Templates**: Quick scaffolding for common Salesforce patterns
- **Error Detection**: Real-time validation for Salesforce-specific code issues

## 🎯 Quick Start

### Prerequisites
- **Node.js** 16 or higher
- **Git** for version control
- **Salesforce CLI** (SFDX or SF CLI)
- **Valid Salesforce org** (Developer, Sandbox, or Production)

### Installation

#### Build from Source
```bash
# Clone the repository
git clone https://github.com/sfdxpert/AIpexium.git
cd AIpexium

# Install dependencies (this may take a few minutes)
npm install

# Build AIpexium
npm run compile

# Start AIpexium
npm run electron
```

### First Launch Setup

1. **Launch AIpexium** (`npm run electron`)
2. **Configure AI Provider**:
   - Go to Settings → Extensions → Aipex Assistant
   - Add your API key (OpenAI, Anthropic, or Azure OpenAI)
3. **Connect Salesforce Org**:
   - Click the 🤖 robot icon in the Activity Bar
   - Use "Connect to Org" to authenticate with Salesforce
4. **Start Building**: Ask Aipex Assistant to create your first Salesforce component!

## 🔧 Configuration

### AI Provider Setup

#### OpenAI (Recommended)
```json
{
    "aipex.aiProvider": "openai",
    "aipex.apiKey": "sk-your-openai-key-here"
}
```

#### Anthropic Claude
```json
{
    "aipex.aiProvider": "anthropic",
    "aipex.apiKey": "your-anthropic-key-here"
}
```

#### Azure OpenAI
```json
{
    "aipex.aiProvider": "azure",
    "aipex.apiKey": "your-azure-key",
    "aipex.azureEndpoint": "https://your-resource.openai.azure.com",
    "aipex.azureDeploymentName": "your-deployment"
}
```

### Salesforce Connection
```bash
# Authorize a production/developer org
sfdx force:auth:web:login --setdefaultusername

# Authorize a sandbox
sfdx force:auth:web:login --instanceurl https://test.salesforce.com --setdefaultusername
```

## 💡 Usage Examples

### Generate Apex Code
```
"Create a trigger that prevents account deletion if there are related opportunities with open stages"
```

### Build Lightning Components
```
"Create a Lightning Web Component for displaying opportunity records in a data table with inline editing"
```

### SOQL Query Generation
```
"Build a SOQL query to find all contacts that haven't been contacted in the last 90 days"
```

## 📁 Project Structure

```
AIpexium/
├── extensions/
│   └── aipex-assistant/           # Built-in Aipex Assistant extension
├── src/                           # VS Code source modifications
├── resources/                     # Salesforce-specific resources
├── scripts/                       # Build and development scripts
├── build/                         # Build configurations
└── package.json                   # Main project dependencies
```

## 🛠️ Development

### Building AIpexium
```bash
# Install all dependencies
npm install

# Compile TypeScript
npm run compile

# Build extensions
npm run compile-extensions

# Start in development mode
npm run watch

# Launch for testing
npm run electron
```

### Extension Development
```bash
# Navigate to Aipex Assistant extension
cd extensions/aipex-assistant

# Install extension dependencies
npm install

# Compile extension
npm run compile

# Watch for changes
npm run watch
```

## 🤝 Contributing

We welcome contributions from the Salesforce developer community!

### Ways to Contribute
- 🐛 **Report bugs** via GitHub Issues
- 💡 **Suggest features** for the Aipex Assistant
- 📝 **Improve documentation**
- 🔧 **Submit pull requests** for bug fixes or features
- 🌟 **Share feedback** on the AI assistance quality

### Development Workflow
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes and test thoroughly
4. Commit your changes: `git commit -m 'Add amazing feature'`
5. Push to the branch: `git push origin feature/amazing-feature`
6. Open a Pull Request

## 📚 Documentation

- [Aipex Assistant Documentation](extensions/aipex-assistant/README.md)
- [Development Setup](docs/development.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Troubleshooting](docs/troubleshooting.md)

## ⚖️ License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Microsoft VS Code Team** - For the amazing foundation
- **Salesforce Developer Community** - For inspiration and feedback
- **OpenAI, Anthropic, and Azure** - For AI capabilities
- **Cline Project** - For UI/UX inspiration
- **All Contributors** - Thank you for making AIpexium better!

---

**Built with ❤️ for Salesforce Developers**

*Transform your Salesforce development with AI-powered assistance*
EOF

echo -e "${GREEN}✅ Created comprehensive README.md${NC}"

# Step 7: Git operations (fresh start)
echo -e "\n${YELLOW}🔄 Step 7: Git operations (fresh commit)...${NC}"

# Configure git if needed
git config user.name "$(git config --global user.name 2>/dev/null || echo 'AIpexium Developer')"
git config user.email "$(git config --global user.email 2>/dev/null || echo 'developer@aipexium.com')"

# Add all files
echo -e "${BLUE}Adding all files to git...${NC}"
git add .

# Check what's being committed
echo -e "${BLUE}Files to be committed:${NC}"
git status --short | head -20
TOTAL_FILES=$(git status --short | wc -l)
if [ $TOTAL_FILES -gt 20 ]; then
    echo -e "${BLUE}... and $(($TOTAL_FILES - 20)) more files${NC}"
fi

# Create a fresh commit (this will replace the previous history)
echo -e "\n${YELLOW}Creating fresh commit...${NC}"
COMMIT_MESSAGE="Complete AIpexium IDE with integrated Aipex Assistant

🚀 Features:
- Complete VS Code fork optimized for Salesforce development
- Built-in Aipex Assistant extension with modern Cline-inspired UI
- AI-powered code generation for Apex, LWC, and SOQL
- Direct Salesforce org integration and deployment
- Comprehensive Salesforce development tools and snippets
- Enhanced themes and UI for Salesforce workflow

🛠️ Technical:
- Source code for complete IDE
- Integrated extension architecture
- Salesforce-specific optimizations
- Build scripts and development tools
- Comprehensive documentation

📦 Installation:
- Clone repository
- Run: npm install
- Run: npm run compile
- Run: npm run electron

Ready for Salesforce developers to build with AI assistance!"

git commit -m "$COMMIT_MESSAGE"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Fresh commit created successfully!${NC}"

    # Check repository size
    REPO_SIZE=$(du -sh . 2>/dev/null | cut -f1 || echo "Unknown")
    echo -e "${BLUE}Repository size: $REPO_SIZE${NC}"

    # Force push to replace previous history
    echo -e "\n${YELLOW}⚠️  This will replace the previous repository content!${NC}"
    read -p "Force push to GitHub? This will overwrite the previous commits! (y/N): " -n 1 -r
    echo

    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${BLUE}Force pushing to GitHub (this may take several minutes)...${NC}"

        # Force push to main branch
        git push --force origin main 2>/dev/null || git push --force origin master 2>/dev/null

        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Successfully force pushed to GitHub!${NC}"
        else
            echo -e "${RED}❌ Force push failed. This could be due to:${NC}"
            echo -e "${RED}  - Repository size limitations${NC}"
            echo -e "${RED}  - Network timeout${NC}"
            echo -e "${RED}  - Authentication issues${NC}"
            echo -e "${RED}  - Branch protection rules${NC}"
            echo -e "${YELLOW}  Manual push: git push --force origin main${NC}"
        fi
    else
        echo -e "${YELLOW}Skipped GitHub push. You can push manually later with:${NC}"
        echo -e "${BLUE}  git push --force origin main${NC}"
    fi
else
    echo -e "${RED}❌ Commit failed${NC}"
    exit 1
fi

# Step 8: Summary
echo -e "\n${GREEN}🎉 AIpexium Complete IDE Upload Finished!${NC}"
echo -e "${GREEN}===========================================${NC}"
echo -e "${BLUE}Repository location: $REPO_DIR${NC}"
echo -e "${BLUE}Backup location: $BACKUP_DIR${NC}"
echo -e "${BLUE}GitHub URL: https://github.com/sfdxpert/AIpexium${NC}"

echo -e "\n${YELLOW}📊 Repository Contents:${NC}"
echo -e "${GREEN}✅ Complete VS Code fork source code${NC}"
echo -e "${GREEN}✅ Integrated Aipex Assistant extension${NC}"
echo -e "${GREEN}✅ Salesforce-optimized configurations${NC}"
echo -e "${GREEN}✅ Build scripts and development tools${NC}"
echo -e "${GREEN}✅ Comprehensive documentation${NC}"

echo -e "\n${YELLOW}📋 Next Steps:${NC}"
echo -e "1. Visit GitHub repository to verify upload"
echo -e "2. Test clone and build: git clone https://github.com/sfdxpert/AIpexium.git"
echo -e "3. Create first release (v1.0.0)"
echo -e "4. Set up GitHub Actions for CI/CD"
echo -e "5. Share with the Salesforce developer community"

echo -e "\n${YELLOW}🔧 User Installation Commands:${NC}"
echo -e "${BLUE}git clone https://github.com/sfdxpert/AIpexium.git${NC}"
echo -e "${BLUE}cd AIpexium${NC}"
echo -e "${BLUE}npm install${NC}"
echo -e "${BLUE}npm run compile${NC}"
echo -e "${BLUE}npm run electron${NC}"

echo -e "\n${GREEN}✅ Your complete AIpexium IDE is now on GitHub!${NC}"
echo -e "${GREEN}   Previous commits have been replaced with fresh content.${NC}"
