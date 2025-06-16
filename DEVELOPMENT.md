# Aipexium Development Guide

## Quick Start

### 1. Development Mode (Fast iteration)
```bash
./dev-aipexium.sh
```
This starts the watch mode and opens the Electron app.

### 2. Manual Development
```bash
# Start watch mode in one terminal
npm run watch

# In another terminal (after initial build)
./scripts/code.sh  # Linux/Mac
./scripts/code.bat # Windows
```

### 3. One-time Build
```bash
./build-aipexium.sh
```

## Development Workflow

### Hot Reload Areas ⚡
- **Extensions**: Changes reflect immediately with F5 reload
- **CSS/Themes**: Hot reloads automatically
- **Configuration**: Usually requires restart

### Full Rebuild Required 🔄
- **Core TypeScript changes**: Requires npm run watch rebuild
- **Product.json changes**: Requires restart
- **Package.json changes**: Requires npm install + restart

### Testing Extensions
1. Open Aipexium
2. Ctrl+Shift+P → "Developer: Reload Window" (or F5)
3. Changes to extensions will be reflected immediately

## Salesforce-Specific Development

### Adding Salesforce Features
- Extensions go in: `extensions/`
- Core features go in: `src/vs/workbench/`
- Salesforce APIs integration: `src/vs/platform/`

### Key Files to Customize
- `src/vs/workbench/browser/parts/titlebar/` - Title bar branding
- `src/vs/workbench/contrib/welcome/` - Welcome screen
- `extensions/` - Add Salesforce-specific extensions

## Performance Tips
- Use `npm run watch` only when needed
- Test extensions with F5 reload instead of full restart
- Use Chrome DevTools (Help → Toggle Developer Tools)
