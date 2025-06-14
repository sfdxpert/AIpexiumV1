# 🤖 Aipex Assistant Extension

**AI-Powered Salesforce Development Assistant for Aipexium IDE**

Transform your Salesforce development workflow with intelligent code generation, expert guidance, and seamless org integration. Aipex Assistant is built specifically for Aipexium IDE (VS Code fork) and provides comprehensive Salesforce development assistance.

![Aipex Assistant Demo](https://img.shields.io/badge/Salesforce-AI%20Assistant-blue?style=for-the-badge&logo=salesforce)

## ✨ Features

### 🏗️ **Intelligent Code Generation**
- **Apex Classes**: Generate complete, best-practice Apex classes with error handling
- **Lightning Web Components**: Create modern LWC with HTML, CSS, JS, and metadata
- **Triggers**: Build bulkified triggers with proper handler patterns
- **Test Classes**: Generate comprehensive test coverage (95%+ coverage)
- **SOQL Queries**: Build optimized queries with security considerations

### 🚀 **Seamless Salesforce Integration**
- **Auto-detect SFDX Projects**: Automatically recognizes Salesforce project structure
- **Org Connection**: Connect to any Salesforce org (Production, Sandbox, Developer)
- **Direct Deployment**: Deploy generated code directly to your org
- **Real-time Org Status**: Monitor connection status in the sidebar

### 🧠 **AI-Powered Assistance**
- **Code Explanation**: Understand complex Salesforce code with detailed explanations
- **Best Practice Guidance**: Get recommendations following Salesforce standards
- **Security Analysis**: Ensure your code follows security best practices
- **Performance Optimization**: Optimize queries and code for governor limits

### 🎨 **Modern Developer Experience**
- **VS Code Native**: Fully integrated with VS Code's UI and themes
- **Smart Snippets**: Pre-built code snippets for common Salesforce patterns
- **Quick Actions**: One-click access to common development tasks
- **File Management**: Automatic file organization in proper SFDX structure

## 📦 Installation

### Built-in Extension (Recommended)
Aipex Assistant ships built-in with Aipexium IDE - no installation required!

### Manual Installation (Development)
```bash
# Clone the repository
git clone https://github.com/aipexium/aipex-assistant.git

# Navigate to extension directory
cd extensions/aipex-assistant

# Install dependencies
npm install

# Build the extension
npm run compile

# Start development mode
npm run watch
```

## ⚙️ Configuration

### 1. **AI Provider Setup**
Configure your preferred AI provider in Settings → Extensions → Aipex Assistant:

#### OpenAI (Recommended)
```json
{
    "aipex.aiProvider": "openai",
    "aipex.apiKey": "your-openai-api-key"
}
```

#### Anthropic Claude
```json
{
    "aipex.aiProvider": "anthropic",
    "aipex.apiKey": "your-anthropic-api-key"
}
```

#### Azure OpenAI
```json
{
    "aipex.aiProvider": "azure",
    "aipex.apiKey": "your-azure-api-key",
    "aipex.azureEndpoint": "https://your-resource.openai.azure.com",
    "aipex.azureDeploymentName": "your-deployment-name"
}
```

### 2. **Salesforce Connection**
- Open a Salesforce SFDX project
- Click the robot icon in the Activity Bar
- Use quick actions to connect to your org
- Or run: `sfdx force:auth:web:login` in terminal

### 3. **Extension Settings**
```json
{
    "aipex.autoDetectOrg": true,
    "aipex.generateTests": true,
    "aipex.codingStyle": "enterprise"
}
```

## 🎯 Usage

### **Getting Started**
1. **Open Aipex Assistant**: Click the 🤖 robot icon in the Activity Bar
2. **Connect to Salesforce**: Use the "Connect to Org" quick action
3. **Start Building**: Ask Aipex to create code or explain concepts

### **Quick Actions**
| Action | Description |
|--------|-------------|
| 📝 **Create Apex Class** | Generate a new Apex class with best practices |
| ⚡ **Create LWC** | Build a Lightning Web Component |
| 🔍 **Build SOQL** | Construct optimized SOQL queries |
| 🚀 **Deploy** | Deploy code to your Salesforce org |

### **Example Prompts**
```
"Create a trigger that prevents account deletion if there are related opportunities"

"Build a Lightning Web Component for displaying opportunity records in a data table"

"Generate a SOQL query to find all contacts with no activity in the last 90 days"

"Create a batch job to update account ratings based on annual revenue"
```

### **Code Explanation**
1. Select any Apex code
2. Right-click → "Explain Selected Code"
3. Get detailed explanations with best practice recommendations

### **Test Generation**
1. Open an Apex class
2. Command Palette → "Aipex: Generate Test Class"
3. Get comprehensive test coverage automatically

## 🔧 Commands

| Command | Description | Shortcut |
|---------|-------------|----------|
| `aipex.openChat` | Open Aipex Assistant | `Ctrl+Shift+A` |
| `aipex.generateApex` | Generate Apex Class | - |
| `aipex.generateLWC` | Generate Lightning Component | - |
| `aipex.explainCode` | Explain Selected Code | - |
| `aipex.generateTests` | Generate Test Class | - |
| `aipex.buildSOQL` | Build SOQL Query | - |
| `aipex.deployCode` | Deploy to Org | - |

## 📁 Project Structure

```
extensions/aipex-assistant/
├── package.json                 # Extension manifest
├── tsconfig.json               # TypeScript configuration
├── src/
│   ├── extension.ts            # Main extension entry
│   ├── chatProvider.ts         # Chat panel provider
│   ├── salesforceService.ts    # SFDX integration
│   ├── aiService.ts            # AI API integration
│   ├── fileGenerator.ts        # Code generation
│   └── webview/
│       ├── chat.html           # Chat UI
│       ├── chat.css            # Styling
│       └── chat.js             # Frontend logic
├── resources/
│   ├── icons/                  # Extension icons
│   └── templates/              # Code templates
└── snippets/
    ├── apex.json               # Apex snippets
    └── soql.json               # SOQL snippets
```

## 🎨 Customization

### **Custom Templates**
Create your own code templates in `resources/templates/`:

```apex
// resources/templates/custom-class.template
public class {{CLASS_NAME}} {
    // Your custom template
}
```

### **Custom Snippets**
Add your own snippets to `snippets/apex.json`:

```json
{
    "My Custom Pattern": {
        "prefix": "mypattern",
        "body": [
            "// Your custom code pattern"
        ],
        "description": "My custom description"
    }
}
```

## 🛠️ Development

### **Prerequisites**
- Node.js 16+
- TypeScript 4.9+
- VS Code 1.74+

### **Building**
```bash
npm install
npm run compile
npm run watch  # For development
```

### **Testing**
```bash
npm run test
```

### **Contributing**
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📋 Requirements

### **System Requirements**
- Aipexium IDE (VS Code 1.74+)
- Node.js 16+ (for SFDX CLI)
- SFDX CLI or SF CLI

### **Salesforce Requirements**
- Valid Salesforce org (any edition)
- SFDX project structure
- Appropriate org permissions

### **AI Provider Requirements**
- API key from supported provider (OpenAI, Anthropic, or Azure)
- Internet connection for AI services

## 🔍 Troubleshooting

### **Common Issues**

#### "API Key Not Configured"
- Go to Settings → Extensions → Aipex Assistant
- Set your AI provider API key
- Restart the extension

#### "SFDX CLI Not Found"
```bash
# Install SFDX CLI
npm install -g @salesforce/cli

# Or install SF CLI
npm install -g @salesforce/cli@latest
```

#### "Not Connected to Org"
- Run `sfdx force:org:list` to check authorized orgs
- Use "Connect to Org" quick action
- Or run `sfdx force:auth:web:login`

#### "Deployment Failed"
- Check org permissions
- Verify code syntax
- Review deployment errors in output panel

### **Performance Tips**
- Use specific prompts for better results
- Connect to a developer org for testing
- Keep API keys secure and rotate regularly

## 📚 Resources

### **Documentation**
- [Salesforce DX Developer Guide](https://developer.salesforce.com/docs/atlas.en-us.sfdx_dev.meta/sfdx_dev/)
- [Lightning Web Components Guide](https://developer.salesforce.com/docs/component-library/overview/components)
- [Apex Developer Guide](https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/)

### **Community**
- [Aipexium Community](https://community.aipexium.com)
- [Salesforce Trailblazer Community](https://trailblazers.salesforce.com)
- [Stack Overflow - Salesforce](https://stackoverflow.com/questions/tagged/salesforce)

### **Training**
- [Salesforce Trailhead](https://trailhead.salesforce.com)
- [Aipexium Learning Center](https://learn.aipexium.com)

## 📄 License

This extension is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## 🤝 Support

### **Getting Help**
- 📧 Email: support@aipexium.com
- 💬 Community: [community.aipexium.com](https://community.aipexium.com)
- 🐛 Issues: [GitHub Issues](https://github.com/aipexium/aipex-assistant/issues)

### **Feature Requests**
Have an idea for a new feature? We'd love to hear it!
- Create an issue on GitHub
- Join our community discussions
- Contact our team directly

---

**Made with ❤️ by the Aipexium Team**

*Aipex Assistant - Your AI-powered Salesforce development companion*
