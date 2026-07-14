#!/bin/bash
# Creates a desktop launcher for Hailie Net (Linux only)

DIR="$(dirname "$(readlink -f "$0" 2>/dev/null || realpath "$0")")"
ICON="$DIR/public/images/android-chrome-512x512.png"
DESKTOP_FILE="$HOME/.local/share/applications/HailieNet.desktop"

cat > "$DESKTOP_FILE" << EOF
[Desktop Entry]
Name=Hailie Net
Comment=Your personal web search engine
Exec=bash -c 'cd "$DIR" && ./start.sh'
Terminal=false
Type=Application
Icon=$ICON
Categories=Network;WebBrowser;
StartupNotify=true
StartupWMClass=HailieNet
EOF

chmod +x "$DESKTOP_FILE"

# Also copy to Desktop if it exists
if [ -d "$HOME/Desktop" ]; then
    cp "$DESKTOP_FILE" "$HOME/Desktop/HailieNet.desktop"
    chmod +x "$HOME/Desktop/HailieNet.desktop"
    echo "Launcher added to your Desktop."
fi

echo "Hailie Net has been added to your app menu."
echo "Search for 'Hailie Net' in your application launcher."
