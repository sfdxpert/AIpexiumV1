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
