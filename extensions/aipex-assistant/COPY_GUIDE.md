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
