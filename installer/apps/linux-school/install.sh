#!/bin/bash
set -Eeuo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
LIVE="$HOME/.local/share/teos/linux-school"

mkdir -p \
    "$LIVE" \
    "$HOME/.local/bin" \
    "$HOME/.local/share/applications" \
    "$HOME/.local/share/icons/hicolor/scalable/apps"

install -m 755 \
    "$DIR/linux-school.py" \
    "$LIVE/linux-school.py"

install -m 644 \
    "$DIR/teos-linux-school.svg" \
    "$HOME/.local/share/icons/hicolor/scalable/apps/teos-linux-school.svg"

install -m644 "$DIR/school-core.py" "$LIVE/school-core.py"

cat > "$HOME/.local/bin/teos-linux-school" <<'LAUNCH'
#!/bin/sh
exec /usr/bin/python3 "$HOME/.local/share/teos/linux-school/linux-school.py" "$@"
LAUNCH

chmod +x "$HOME/.local/bin/teos-linux-school"

cat > "$HOME/.local/share/applications/asia.teos.LinuxSchool.desktop" <<DESKTOP
[Desktop Entry]
Name=Linux School
Comment=Learn Linux with TeOS
Comment[ru]=Изучение Linux с TeOS
Exec="$HOME/.local/bin/teos-linux-school"
Icon=teos-linux-school
Terminal=false
Type=Application
Categories=Education;ComputerScience;
StartupNotify=true
DESKTOP

if command -v update-desktop-database >/dev/null; then
    update-desktop-database \
        "$HOME/.local/share/applications" || true
fi

echo "TeOS Linux School installed."

install -m 644 "$DIR/school-core.py" "$LIVE/school-core.py"
