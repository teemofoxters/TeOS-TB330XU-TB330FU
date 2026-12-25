#!/usr/bin/env bash
set -euo pipefail

TEOS_OPT="$HOME/.local/opt/teos"
ICON_DIR="$HOME/.local/share/icons/teos"
APP_DIR="$HOME/.local/share/applications"
WP_DIR="$HOME/.local/share/teos/wallpapers"
EXT_ROOT="$HOME/.local/share/gnome-shell/extensions"
EXT_DIR="$EXT_ROOT/teos-theme-engine@teos"
RELEASE_BASE="https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/download/v1.0-beta3-update01"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

TAR_FILE="${1:-$HOME/teos-1.0-arm64.tar.gz}"
if [ ! -f "$TAR_FILE" ]; then
  echo "==> Downloading teos-1.0-arm64.tar.gz..."
  curl -fSL "$RELEASE_BASE/teos-1.0-arm64.tar.gz" -o "$TAR_FILE"
fi

echo "==> [1/6] Installing TeOS 1.0 Beta 3 SP1 Suite (Shell 2.0 + Browser + Notepad ARM64) into $TEOS_OPT ..."
mkdir -p "$TEOS_OPT" "$ICON_DIR" "$APP_DIR" "$WP_DIR" "$EXT_ROOT" "$EXT_DIR" \
  "$HOME/.local/bin" "$HOME/.local/share/teos" "$HOME/.local/share/themes" \
  "$HOME/.local/share/icons/hicolor/scalable/apps"

pkill -f "teos-shell" 2>/dev/null || true
rm -rf "$TEOS_OPT/runtime" "$TEOS_OPT/browser" "$TEOS_OPT/notepad" "$TEOS_OPT/shell" "$TEOS_OPT/asars" "$TEOS_OPT/extras"
tar -xzf "$TAR_FILE" -C "$TEOS_OPT"

for app in browser notepad shell; do
  mkdir -p "$TEOS_OPT/$app"
  cp -al "$TEOS_OPT/runtime/." "$TEOS_OPT/$app/"
  if [ "$app" != "shell" ]; then
    mv "$TEOS_OPT/$app/teos-shell" "$TEOS_OPT/$app/teos-$app"
  fi
  rm -rf "$TEOS_OPT/$app/resources"
  mkdir -p "$TEOS_OPT/$app/resources"
  cp "$TEOS_OPT/asars/$app.asar" "$TEOS_OPT/$app/resources/app.asar"
  chmod +x "$TEOS_OPT/$app/teos-$app"
done

# Store RELEASE.json metadata for TeOS Update Center
if [ -f "$TEOS_OPT/extras/RELEASE.json" ]; then
  cp "$TEOS_OPT/extras/RELEASE.json" "$TEOS_OPT/RELEASE.json"
  cp "$TEOS_OPT/extras/RELEASE.json" "$HOME/.local/share/teos/RELEASE.json"
fi

# Install all 4 GNOME Shell 46 extensions & Apple vector icon from archive
if [ -d "$TEOS_OPT/extras/extensions" ]; then
  cp -R "$TEOS_OPT/extras/extensions/." "$EXT_ROOT/"
elif [ -f "$TEOS_OPT/extras/extension.js" ]; then
  cp "$TEOS_OPT/extras/extension.js" "$EXT_DIR/extension.js"
  cp "$TEOS_OPT/extras/metadata.json" "$EXT_DIR/metadata.json"
fi
if [ -f "$TEOS_OPT/extras/apple-logo.svg" ]; then
  cp "$TEOS_OPT/extras/apple-logo.svg" "$HOME/.local/share/teos/apple-logo.svg"
fi
if [ -d "$TEOS_OPT/extras/start-icons" ]; then
  mkdir -p "$HOME/.local/share/teos/start-icons"
  cp -R "$TEOS_OPT/extras/start-icons/." "$HOME/.local/share/teos/start-icons/"
fi
if [ -d "$TEOS_OPT/extras/live" ]; then
  mkdir -p "$HOME/.local/share/teos/live"
  cp -R "$TEOS_OPT/extras/live/." "$HOME/.local/share/teos/live/"
fi

# Install TeOS-Windows81 icon theme from archive
if [ -d "$TEOS_OPT/extras/icons/TeOS-Windows81" ]; then
  rm -rf "$HOME/.local/share/icons/TeOS-Windows81"
  cp -R "$TEOS_OPT/extras/icons/TeOS-Windows81" "$HOME/.local/share/icons/TeOS-Windows81"
fi

echo "==> [2/6] Creating desktop launchers & icons..."
cat > "$ICON_DIR/teos-shell.svg" << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs>
  <rect width="128" height="128" rx="28" fill="url(#g)"/>
  <text x="64" y="78" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="800" font-size="48">TeOS</text>
</svg>
EOF

cat > "$ICON_DIR/teos-browser.svg" << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs>
  <rect width="128" height="128" rx="28" fill="url(#g)"/>
  <circle cx="64" cy="64" r="36" fill="none" stroke="#ffffff" stroke-width="8"/>
  <ellipse cx="64" cy="64" rx="18" ry="36" fill="none" stroke="#ffffff" stroke-width="6"/>
  <line x1="28" y1="64" x2="100" y2="64" stroke="#ffffff" stroke-width="6"/>
</svg>
EOF

cat > "$ICON_DIR/teos-notepad.svg" << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs>
  <rect width="128" height="128" rx="28" fill="url(#g)"/>
  <rect x="30" y="24" width="68" height="80" rx="10" fill="#ffffff"/>
  <line x1="44" y1="46" x2="84" y2="46" stroke="#ea580c" stroke-width="6" stroke-linecap="round"/>
  <line x1="44" y1="64" x2="84" y2="64" stroke="#ea580c" stroke-width="6" stroke-linecap="round"/>
  <line x1="44" y1="82" x2="68" y2="82" stroke="#ea580c" stroke-width="6" stroke-linecap="round"/>
</svg>
EOF

FLAGS="--no-sandbox --ozone-platform-hint=auto --enable-wayland-ime --wayland-text-input-version=3"
cat > "$APP_DIR/teos-shell.desktop" << EOF
[Desktop Entry]
Name=TeOS 1.0 Shell
Comment=TeOS 1.0 Shell 2.0 & GNOME Theme Engine
Exec=$TEOS_OPT/shell/teos-shell $FLAGS
Icon=$ICON_DIR/teos-shell.svg
Terminal=false
Type=Application
Categories=System;Settings;
StartupWMClass=teos-shell
EOF

cat > "$APP_DIR/teos-browser.desktop" << EOF
[Desktop Entry]
Name=TeOS Browser
Comment=TeOS Browser 1.0 X Remake
Exec=$TEOS_OPT/browser/teos-browser $FLAGS %U
Icon=$ICON_DIR/teos-browser.svg
Terminal=false
Type=Application
Categories=Network;WebBrowser;
StartupWMClass=teos-browser
EOF

cat > "$APP_DIR/teos-notepad.desktop" << EOF
[Desktop Entry]
Name=TeOS Notepad
Comment=TeOS Notepad 1.0 (X)
Exec=$TEOS_OPT/notepad/teos-notepad $FLAGS %F
Icon=$ICON_DIR/teos-notepad.svg
Terminal=false
Type=Application
Categories=Utility;TextEditor;
StartupWMClass=teos-notepad
EOF

echo "==> [3/6] Installing TeOS Update Center & TeOS Linux School..."
if command -v sudo >/dev/null 2>&1; then
  if ! python3 -c "import gi, markdown; gi.require_version('Gtk', '4.0'); gi.require_version('Adw', '1')" 2>/dev/null; then
    sudo apt-get update -qq >/dev/null 2>&1 || true
    sudo apt-get install -y python3-gi python3-markdown gir1.2-gtk-4.0 gir1.2-adw-1 || echo "WARN: GTK4/Adw runtime packages could not be installed automatically."
  fi
fi

if [ -d "$TEOS_OPT/extras/apps/update-center" ]; then
  UC_DIR="$HOME/.local/share/teos/update-center"
  mkdir -p "$UC_DIR"
  rm -rf "$UC_DIR"/*
  cp -R "$TEOS_OPT/extras/apps/update-center/." "$UC_DIR/"
  [ -f "$UC_DIR/asia.teos.UpdateCenter.svg" ] && install -m 644 "$UC_DIR/asia.teos.UpdateCenter.svg" "$HOME/.local/share/icons/hicolor/scalable/apps/asia.teos.UpdateCenter.svg"
  cat > "$HOME/.local/bin/teos-update-center" << 'EOF'
#!/bin/sh
exec /usr/bin/python3 "$HOME/.local/share/teos/update-center/update-center.py" "$@"
EOF
  chmod +x "$HOME/.local/bin/teos-update-center"
  cat > "$APP_DIR/asia.teos.UpdateCenter.desktop" << EOF
[Desktop Entry]
Type=Application
Name=TeOS Update Center
Comment=Check and install TeOS ARM64 updates
Exec="$HOME/.local/bin/teos-update-center"
Icon=asia.teos.UpdateCenter
Terminal=false
Categories=System;Settings;
StartupNotify=true
EOF
fi

if [ -d "$TEOS_OPT/extras/apps/linux-school" ]; then
  if [ -f "$TEOS_OPT/extras/apps/linux-school/install.sh" ]; then
    bash "$TEOS_OPT/extras/apps/linux-school/install.sh" || true
  fi
fi

update-desktop-database "$APP_DIR" 2>/dev/null || true

echo "==> [4/6] Installing community GTK3/GTK4 themes & icon packs..."
THEMES_TAR=""
if [ -f "$SCRIPT_DIR/teos-community-themes.tar.gz" ]; then
  THEMES_TAR="$SCRIPT_DIR/teos-community-themes.tar.gz"
elif [ -f "$HOME/teos-community-themes.tar.gz" ]; then
  THEMES_TAR="$HOME/teos-community-themes.tar.gz"
else
  echo "==> Downloading teos-community-themes.tar.gz..."
  if curl -fSL "$RELEASE_BASE/teos-community-themes.tar.gz" -o /tmp/teos-community-themes.tar.gz; then
    THEMES_TAR="/tmp/teos-community-themes.tar.gz"
  fi
fi
if [ -n "$THEMES_TAR" ] && [ -f "$THEMES_TAR" ]; then
  tar -xzf "$THEMES_TAR" -C "$HOME/.local/share/"
  [ "$THEMES_TAR" = "/tmp/teos-community-themes.tar.gz" ] && rm -f /tmp/teos-community-themes.tar.gz
fi

ICONS_TAR=""
if [ -f "$SCRIPT_DIR/teos-icon-sources.tar.gz" ]; then
  ICONS_TAR="$SCRIPT_DIR/teos-icon-sources.tar.gz"
elif [ -f "$HOME/teos-icon-sources.tar.gz" ]; then
  ICONS_TAR="$HOME/teos-icon-sources.tar.gz"
else
  echo "==> Downloading teos-icon-sources.tar.gz..."
  if curl -fSL "$RELEASE_BASE/teos-icon-sources.tar.gz" -o /tmp/teos-icon-sources.tar.gz; then
    ICONS_TAR="/tmp/teos-icon-sources.tar.gz"
  fi
fi
if [ -n "$ICONS_TAR" ] && [ -f "$ICONS_TAR" ]; then
  rm -rf /tmp/teos-icon-src && mkdir -p /tmp/teos-icon-src
  tar -xzf "$ICONS_TAR" -C /tmp/teos-icon-src
  [ "$ICONS_TAR" = "/tmp/teos-icon-sources.tar.gz" ] && rm -f /tmp/teos-icon-sources.tar.gz
  bash /tmp/teos-icon-src/WhiteSur-icon-theme/install.sh -d "$HOME/.local/share/icons" -n WhiteSur >/tmp/teos-ws-icon.log 2>&1 || true
  bash /tmp/teos-icon-src/Fluent-icon-theme/install.sh -d "$HOME/.local/share/icons" -n Fluent >/tmp/teos-fl-icon.log 2>&1 || true
  bash /tmp/teos-icon-src/Tela-circle-icon-theme/install.sh -d "$HOME/.local/share/icons" -n Tela-circle >/tmp/teos-tc-icon.log 2>&1 || true
  rm -rf /tmp/teos-icon-src
fi

echo "==> [5/6] Configuring GNOME Shell 46, neofetch & fastfetch ASCII art..."
mkdir -p "$HOME/.config/neofetch" "$HOME/.config/fastfetch"
cat > "$HOME/.config/neofetch/teos-ascii.txt" << 'EOF'
${c1}       ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
${c1}     ▄█▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀█▄
${c1}    ██   ${c2}████████╗███████╗${c1}        ██
${c1}    ██   ${c2}╚══██╔══╝██╔════╝${c1}        ██
${c1}    ██      ${c2}██║   █████╗  ${c1}        ██
${c1}    ██      ${c2}██║   ██╔══╝  ${c1}        ██
${c1}    ██      ${c2}██║   ███████╗${c1}        ██
${c1}    ██      ${c2}╚═╝   ╚══════╝${c1}        ██
${c1}    ██    ${c3}██████╗ ███████╗${c1}        ██
${c1}    ██   ${c3}██╔═══██╗██╔════╝${c1}        ██
${c1}    ██   ${c3}██║   ██║███████╗${c1}        ██
${c1}    ██   ${c3}██║   ██║╚════██║${c1}        ██
${c1}    ██   ${c3}╚██████╔╝███████║${c1}        ██
${c1}    ██    ${c3}╚═════╝ ╚══════╝${c1}        ██
${c1}     ▀█▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄█▀
${c2}      TeOS 1.0 Beta 3 SP1
EOF

cat > "$HOME/.config/fastfetch/teos-ascii.txt" << 'EOF'
       ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄
     ▄█▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀█▄
    ██   ████████╗███████╗        ██
    ██   ╚══██╔══╝██╔════╝        ██
    ██      ██║   █████╗          ██
    ██      ██║   ██╔══╝          ██
    ██      ██║   ███████╗        ██
    ██      ╚═╝   ╚══════╝        ██
    ██    ██████╗ ███████╗        ██
    ██   ██╔═══██╗██╔════╝        ██
    ██   ██║   ██║███████╗        ██
    ██   ██║   ██║╚════██║        ██
    ██   ╚██████╔╝███████║        ██
    ██    ╚═════╝ ╚══════╝        ██
     ▀█▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄█▀
      TeOS 1.0 Beta 3 SP1
EOF

if command -v neofetch >/dev/null 2>&1 && [ ! -f "$HOME/.config/neofetch/config.conf" ]; then
  neofetch --print_config > "$HOME/.config/neofetch/config.conf" 2>/dev/null || true
fi
if [ -f "$HOME/.config/neofetch/config.conf" ]; then
  sed -i '/# TEOS-NEOFETCH-START/,/# TEOS-NEOFETCH-END/d' "$HOME/.config/neofetch/config.conf" 2>/dev/null || true
  cat >> "$HOME/.config/neofetch/config.conf" << 'EOF'

# TEOS-NEOFETCH-START
image_backend="ascii"
image_source="$HOME/.config/neofetch/teos-ascii.txt"
ascii_colors=(6 4 7 6 4 7)
colors=(6 7 4 6 7 7)
# TEOS-NEOFETCH-END
EOF
fi

cat > "$HOME/.config/fastfetch/config.jsonc" << 'EOF'
{
  "$schema": "https://github.com/fastfetch-cli/fastfetch/raw/dev/doc/json_schema.json",
  "logo": {
    "type": "file",
    "source": "~/.config/fastfetch/teos-ascii.txt",
    "color": { "1": "cyan", "2": "blue" }
  }
}
EOF

export XDG_RUNTIME_DIR="/run/user/$(id -u)"
export DBUS_SESSION_BUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/bus"
if [ -S "$XDG_RUNTIME_DIR/bus" ]; then
  gsettings set org.gnome.shell disable-user-extensions false || true
  gsettings set org.gnome.shell enabled-extensions "['ubuntu-dock@ubuntu.com', 'ubuntu-appindicators@ubuntu.com', 'teos-theme-engine@teos', 'teos-blur-glass@teos', 'teos-desktop-chrome@teos', 'teos-metro-controls@teos']" || true
  python3 - << 'PYEOF'
import subprocess, ast
try:
    out = subprocess.check_output(['gsettings', 'get', 'org.gnome.shell', 'favorite-apps'], text=True).strip()
    favs = ast.literal_eval(out)
except Exception:
    favs = ['org.gnome.Nautilus.desktop']
teos_apps = ['teos-shell.desktop', 'teos-browser.desktop', 'teos-notepad.desktop', 'asia.teos.UpdateCenter.desktop']
merged = teos_apps + [f for f in favs if f not in teos_apps]
subprocess.run(['gsettings', 'set', 'org.gnome.shell', 'favorite-apps', repr(merged)], check=False)
PYEOF
fi

echo "==> [6/6] Rebranding OS identity to TeOS 1.0 Beta 3 SP1 (optional sudo, safe for GDM3/Ubuntu)..."
if command -v sudo >/dev/null 2>&1; then
  sudo bash -c "
    [ -f /etc/os-release ] && [ ! -f /etc/os-release.ubuntu-backup ] && cp -a /etc/os-release /etc/os-release.ubuntu-backup
    [ -f /etc/lsb-release ] && [ ! -f /etc/lsb-release.ubuntu-backup ] && cp -a /etc/lsb-release /etc/lsb-release.ubuntu-backup
    if [ -f '$TEOS_OPT/extras/teos-beta-logo-dark.png' ]; then
      for f in /usr/share/pixmaps/ubuntu-logo-text-dark.png /usr/share/pixmaps/ubuntu-logo-text.png; do
        [ -f \"\$f\" ] && [ ! -f \"\${f}.ubuntu-backup\" ] && cp -a \"\$f\" \"\${f}.ubuntu-backup\"
      done
      cp '$TEOS_OPT/extras/teos-beta-logo-dark.png' /usr/share/pixmaps/ubuntu-logo-text-dark.png
      cp '$TEOS_OPT/extras/teos-beta-logo-light.png' /usr/share/pixmaps/ubuntu-logo-text.png
    fi
    if [ -f '$TEOS_OPT/extras/tools/sync-branding.py' ] && [ -f '$TEOS_OPT/extras/RELEASE.json' ]; then
      python3 '$TEOS_OPT/extras/tools/sync-branding.py' '$TEOS_OPT/extras/RELEASE.json'
    else
      cat > /etc/os-release << 'OREF'
PRETTY_NAME=\"TeOS 1.0 Beta 3 SP1\"
NAME=\"TeOS\"
VERSION_ID=\"1.0\"
VERSION=\"1.0 Beta 3 SP1\"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL=\"https://github.com/teemofoxters/TeOS-TB330XU-TB330FU\"
UBUNTU_CODENAME=noble
LOGO=ubuntu-logo
OREF
    fi
    cat > /etc/lsb-release << 'LREF'
DISTRIB_ID=TeOS
DISTRIB_RELEASE=1.0
DISTRIB_CODENAME=noble
DISTRIB_DESCRIPTION=\"TeOS 1.0 Beta 3 SP1\"
LREF
  " || true
fi

echo "==> TeOS 1.0 Beta 3 ARM64 SP1 installed! Log out / reboot once to activate all 4 GNOME Shell 46 extensions."
