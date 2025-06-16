#!/bin/bash

# Aipex Assistant Extension Setup Script
# Creates the complete folder structure for the extension

echo "🚀 Creating Aipex Assistant Extension structure..."

# Create main extension directory
mkdir -p extensions/aipex-assistant

# Navigate to extension directory
cd extensions/aipex-assistant

echo "📁 Creating directory structure..."

# Create main directories
mkdir -p src/webview
mkdir -p resources/icons
mkdir -p resources/templates
mkdir -p snippets
mkdir -p out

echo "📄 Creating main configuration files..."

# Create main configuration files (empty, ready for content)
touch package.json
touch tsconfig.json
touch README.md

echo "💻 Creating TypeScript source files..."

# Create TypeScript source files
touch src/extension.ts
touch src/chatProvider.ts
touch src/salesforceService.ts
touch src/aiService.ts
touch src/fileGenerator.ts

echo "🎨 Creating webview files..."

# Create webview files
touch src/webview/chat.html
touch src/webview/chat.css
touch src/webview/chat.js

echo "📋 Creating template files..."

# Create template files
touch resources/templates/apex-class.template
touch resources/templates/trigger.template
touch resources/templates/lwc-component.template

echo "🎯 Creating snippet files..."

# Create snippet files
touch snippets/apex.json
touch snippets/soql.json

echo "🖼️ Creating icon placeholders..."

# Create placeholder icon files (you can replace these with actual SVG icons)
cat > resources/icons/aipex-light.svg << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
  <path fill="#424242" d="M8 1L3 6v5l5 5 5-5V6L8 1z"/>
  <circle fill="#fff" cx="8" cy="8" r="3"/>
</svg>
EOF

cat > resources/icons/aipex-dark.svg << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">
  <path fill="#cccccc" d="M8 1L3 6v5l5 5 5-5V6L8 1z"/>
  <circle fill="#1e1e1e" cx="8" cy="8" r="3"/>
</svg>
EOF

echo "📝 Creating additional configuration files..."

# Create .gitignore
cat > .gitignore << 'EOF'
node_modules/
out/
*.vsix
.env
.DS_Store
Thumbs.db
EOF

# Create .eslintrc.json
cat > .eslintrc.json << 'EOF'
{
    "root": true,
    "parser": "@typescript-eslint/parser",
    "parserOptions": {
        "ecmaVersion": 6,
        "sourceType": "module"
    },
    "plugins": [
        "@typescript-eslint"
    ],
    "rules": {
        "@typescript-eslint/naming-convention": "warn",
        "@typescript-eslint/semi": "warn",
        "curly": "warn",
        "eqeqeq": "warn",
        "no-throw-literal": "warn",
        "semi": "off"
    },
    "ignorePatterns": [
        "out",
        "dist",
        "**/*.d.ts"
    ]
}
EOF

# Create .vscode/settings.json for development
mkdir -p .vscode
cat > .vscode/settings.json << 'EOF'
{
    "typescript.preferences.includePackageJsonAutoImports": "off"
}
EOF

# Create .vscode/launch.json for debugging
cat > .vscode/launch.json << 'EOF'
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Run Extension",
            "type": "extensionHost",
            "request": "launch",
            "args": [
                "--extensionDevelopmentPath=${workspaceFolder}"
            ],
            "outFiles": [
                "${workspaceFolder}/out/**/*.js"
            ],
            "preLaunchTask": "${workspaceFolder}/npm: watch"
        },
        {
            "name": "Extension Tests",
            "type": "extensionHost",
            "request": "launch",
            "args": [
                "--extensionDevelopmentPath=${workspaceFolder}",
                "--extensionTestsPath=${workspaceFolder}/out/test/suite/index"
            ],
            "outFiles": [
                "${workspaceFolder}/out/test/**/*.js"
            ],
            "preLaunchTask": "${workspaceFolder}/npm: watch"
        }
    ]
}
EOF

# Create .vscode/tasks.json
cat > .vscode/tasks.json << 'EOF'
{
    "version": "2.0.0",
    "tasks": [
        {
            "type": "npm",
            "script": "watch",
            "problemMatcher": "$tsc-watch",
            "isBackground": true,
            "presentation": {
                "reveal": "never"
            },
            "group": {
                "kind": "build",
                "isDefault": true
            }
        }
    ]
}
EOF

echo "✅ Folder structure created successfully!"

# Display the created structure
echo ""
echo "📂 Created structure:"
echo "extensions/aipex-assistant/"
find . -type f -name "*.ts" -o -name "*.js" -o -name "*.html" -o -name "*.css" -o -name "*.json" -o -name "*.md" -o -name "*.template" -o -name "*.svg" | sort

echo ""
echo "🎯 Next steps:"
echo "1. Copy the content from the artifacts into the respective files"
echo "2. Run: npm init -y (to create initial package.json, then replace with artifact content)"
echo "3. Run: npm install"
echo "4. Run: npm run compile"
echo ""

# Create a helpful copy guide
cat > COPY_GUIDE.md << 'EOF'
# 📋 Copy Guide for Aipex Assistant Extension

## Files to copy content into:

### Main Configuration
- `package.json` → Copy from "package.json - Extension Manifest" artifact
- `tsconfig.json` → Copy from "tsconfig.json - TypeScript Configuration" artifact
- `README.md` → Copy from "README.md - Extension Documentation" artifact

### TypeScript Source Files
- `src/extension.ts` → Copy from "extension.ts - Main Extension Entry Point" artifact
- `src/chatProvider.ts` → Copy from "chatProvider.ts - Chat Panel Provider" artifact
- `src/salesforceService.ts` → Copy from "salesforceService.ts - SFDX Integration Service" artifact
- `src/aiService.ts` → Copy from "aiService.ts - AI API Integration Service" artifact
- `src/fileGenerator.ts` → Copy from "fileGenerator.ts - Code Generation and File Management" artifact

### Webview Files
- `src/webview/chat.html` → Copy from "chat.html - Chat UI Interface" artifact
- `src/webview/chat.css` → Copy from "chat.css - VS Code Theme Styling" artifact
- `src/webview/chat.js` → Copy from "chat.js - Frontend Chat Logic" artifact

### Templates
- `resources/templates/apex-class.template` → Copy from "apex-class.template - Apex Class Template" artifact
- `resources/templates/trigger.template` → Copy from "trigger.template - Apex Trigger Template" artifact
- `resources/templates/lwc-component.template` → Copy from "lwc-component.template - Lightning Web Component Template" artifact

### Snippets
- `snippets/apex.json` → Copy from "apex.json - Apex Code Snippets" artifact
- `snippets/soql.json` → Copy from "soql.json - SOQL Query Snippets" artifact

## After copying all content:
1. Run: `npm install`
2. Run: `npm run compile`
3. Press F5 to test the extension in a new VS Code window
EOF

echo "📖 Created COPY_GUIDE.md with detailed instructions!"
echo "🎉 Setup complete! You can now copy the content from artifacts into the respective files."
