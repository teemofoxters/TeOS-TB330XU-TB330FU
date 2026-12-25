import json
import os
import platform
import re
import sys
from pathlib import Path

release = json.loads(Path(sys.argv[1]).read_text())
beta = int(release["beta"])
build = int(release.get("build", 0))
update = int(release.get("update", 0))
sp = int(release.get("sp", 0))
hotfix = int(release.get("hotfix", 0))
arch = str(release.get("architecture") or platform.machine()).lower()
is_arm = arch in ("aarch64", "arm64", "armv7l", "armv8l")

if is_arm:
    if sp > 0:
        name = f"TeOS 1.0 Beta {beta} SP{sp}"
    else:
        name = f"TeOS 1.0 Beta {beta}"
        if build:
            name += f" Build {build:02d}"
        if update:
            name += f" Update {update:02d}"
else:
    name = f"TeOS 1.0 PC Beta {beta} Build {build:02d}"
    if update:
        name += f" Update {update:02d}"

if hotfix:
    name += " Hotfix"

path = Path("/etc/os-release")
original = path.read_text()

values = {
    "NAME": "TeOS",
    "PRETTY_NAME": name,
    "VERSION": name.removeprefix("TeOS "),
    "TEOS_RELEASE_TAG": release["tag"],
    "TEOS_BETA": str(beta),
    "TEOS_BUILD": f"{build:02d}",
    "TEOS_UPDATE": f"{update:02d}",
    "TEOS_SP": str(sp),
    "TEOS_HOTFIX": str(hotfix),
}

for key, value in values.items():
    line = f"{key}={json.dumps(value)}"
    pattern = rf"^{re.escape(key)}=.*$"

    if re.search(pattern, original, re.M):
        original = re.sub(
            pattern, lambda _: line, original, flags=re.M
        )
    else:
        original += "\n" + line

tmp = path.with_name(".teos-os-release.tmp")
tmp.write_text(original.rstrip() + "\n")
tmp.chmod(0o644)
os.replace(tmp, path)

print("System branding:", name)
