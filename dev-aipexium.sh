#!/bin/bash
echo "🚀 Starting Aipexium in development mode..."

# Kill any existing watch processes
pkill -f "npm run watch" 2>/dev/null || true

echo "📦 Starting watch mode..."
npm run watch &
WATCH_PID=$!

echo "⏱️  Waiting for initial build (30 seconds)..."
sleep 30

echo "🖥️  Starting Electron app..."
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" || "$OSTYPE" == "win32" ]]; then
    ./scripts/code.bat
else
    ./scripts/code.sh
fi

# Clean up on exit
trap "kill $WATCH_PID 2>/dev/null" EXIT
