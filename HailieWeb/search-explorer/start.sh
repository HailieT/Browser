#!/bin/bash
# Hailie Net — double-click or run to launch!

# Load nvm if available
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && source "$NVM_DIR/nvm.sh"

# Also check for fnm
if command -v fnm &> /dev/null; then
  eval "$(fnm env)"
fi

DIR="$(dirname "$(readlink -f "$0" 2>/dev/null || realpath "$0")")"
cd "$DIR"

# Check if node is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed."
    echo "Install it from https://nodejs.org or via nvm/fnm."
    read -p "Press Enter to close..."
    exit 1
fi

# Install deps if needed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Start the server
node server.js &
SERVER_PID=$!

# Wait for the server to start
sleep 1

# Try to open in a standalone app window, fall back to default browser
if command -v google-chrome &> /dev/null; then
    google-chrome --app="http://localhost:3000" --class="HailieNet" --user-data-dir="$HOME/.hailie-net-browser" 2>/dev/null
elif command -v google-chrome-stable &> /dev/null; then
    google-chrome-stable --app="http://localhost:3000" --class="HailieNet" --user-data-dir="$HOME/.hailie-net-browser" 2>/dev/null
elif command -v chromium &> /dev/null; then
    chromium --app="http://localhost:3000" --class="HailieNet" --user-data-dir="$HOME/.hailie-net-browser" 2>/dev/null
elif command -v chromium-browser &> /dev/null; then
    chromium-browser --app="http://localhost:3000" --class="HailieNet" --user-data-dir="$HOME/.hailie-net-browser" 2>/dev/null
elif command -v open &> /dev/null; then
    # macOS
    open "http://localhost:3000"
elif command -v xdg-open &> /dev/null; then
    xdg-open "http://localhost:3000"
else
    echo "Open http://localhost:3000 in your browser."
fi

echo "Hailie Net is running at http://localhost:3000"
echo "Close this window or press Ctrl+C to stop."

# Keep running until killed
wait $SERVER_PID
