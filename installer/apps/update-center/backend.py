import hashlib
import json
import platform
import re
import shutil
import subprocess
import tempfile
import urllib.request

from pathlib import Path
from datetime import datetime

REPO = "teemofoxters/TeOS-TB330XU-TB330FU"
GITHUB = f"https://github.com/{REPO}"
API = f"https://api.github.com/repos/{REPO}/releases?per_page=100"

RELEASE_CANDIDATES = (
    Path.home() / ".local/opt/teos/RELEASE.json",
    Path.home() / ".local/share/teos/RELEASE.json",
    Path.home() / "TeOS-PC/beta2-pc-r2/RELEASE.json",
)
DATA = Path.home() / ".local/share/teos/update-center-data"

ARCH = platform.machine().lower()
IS_ARM = ARCH in ("aarch64", "arm64", "armv7l", "armv8l")
IS_PC = ARCH in ("x86_64", "amd64")


def release_file():
    for candidate in RELEASE_CANDIDATES:
        if candidate.is_file():
            return candidate
    return RELEASE_CANDIDATES[0]


def version(tag, arch=None):
    target = (arch or ("ARM" if IS_ARM else "PC")).upper()
    value = str(tag or "")

    if target == "ARM":
        if "-pc-" in value:
            return None
        match = re.fullmatch(
            r"v?1\.0-beta\.?(\d+)"
            r"(?:-build(\d+))?"
            r"(?:-update(\d+))?(?:-hotfix(\d*))?",
            value,
        )
        if not match:
            return None
        beta, build, update, hotfix = match.groups()
        return (
            int(beta),
            int(build or 0),
            int(update or 0),
            int(hotfix or 1) if hotfix is not None else 0,
        )

    match = re.fullmatch(
        r"v?1\.0-pc-beta\.(\d+)-build(\d+)"
        r"(?:-update(\d+))?(?:-hotfix(\d*))?",
        value,
    )
    if not match:
        return None
    beta, build, update, hotfix = match.groups()
    return (
        int(beta),
        int(build),
        int(update or 0),
        int(hotfix or 1) if hotfix is not None else 0,
    )


def installed():
    try:
        data = json.loads(release_file().read_text())
        return data.get("tag") or data.get("version")
    except (OSError, ValueError):
        return None


def request(url):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "TeOS-UpdateCenter/2.0",
            "Accept": "application/vnd.github+json",
        },
    )
    return urllib.request.urlopen(req, timeout=30)


def assets(release):
    tag = release.get("tag_name", "")

    if not version(tag):
        raise RuntimeError("Unsupported release tag.")

    if not (IS_PC or IS_ARM):
        raise RuntimeError(
            "Installation is currently supported only on x86_64 and ARM64."
        )

    files = release.get("assets", [])

    if IS_ARM:
        archive = [
            a for a in files
            if re.fullmatch(
                r"teos-(?:1\.0|arm-[a-z0-9.-]+)-arm64\.tar\.gz",
                a.get("name", ""),
            )
        ]
        installer = [
            a for a in files
            if re.fullmatch(
                r"install-teos(?:-[a-z0-9.-]+)?\.sh",
                a.get("name", ""),
            )
        ]
    else:
        archive = [
            a for a in files
            if re.fullmatch(
                r"teos-pc-[a-z0-9.-]+-x64\.tar\.gz",
                a.get("name", ""),
            )
        ]
        installer = [
            a for a in files
            if re.fullmatch(
                r"install-teos-[a-z0-9.-]+\.sh",
                a.get("name", ""),
            )
        ]

    checksums = [
        a for a in files
        if a.get("name") == "SHA256SUMS"
    ]

    if not (
        len(archive) == 1
        and len(installer) == 1
        and len(checksums) == 1
    ):
        raise RuntimeError("Required update assets are missing.")

    return checksums + archive + installer


def download(release, progress):
    current = version(installed())
    target = version(release.get("tag_name"))

    if not current or not target or target <= current:
        raise RuntimeError("Invalid update transition.")

    files = assets(release)
    tag = release["tag_name"]

    DATA.mkdir(parents=True, exist_ok=True)
    directory = Path(tempfile.mkdtemp(prefix="update-", dir=DATA))

    total = sum(int(a["size"]) for a in files)

    if shutil.disk_usage(DATA).free < total * 3:
        raise RuntimeError("Not enough free disk space.")

    done = 0

    for asset in files:
        name = asset["name"]
        url = asset["browser_download_url"]
        expected = f"{GITHUB}/releases/download/{tag}/{name}"

        if url != expected:
            raise RuntimeError("Unexpected asset URL.")

        target_file = directory / name

        with request(url) as response:
            with target_file.open("xb") as output:
                while True:
                    chunk = response.read(262144)
                    if not chunk:
                        break
                    output.write(chunk)
                    done += len(chunk)
                    if done > total:
                        raise RuntimeError("Unexpected download size.")
                    progress(
                        done / max(total, 1),
                        f"Downloading · {name}",
                    )

        if target_file.stat().st_size != int(asset["size"]):
            raise RuntimeError("Incomplete download.")

    progress(1, "Verifying SHA-256…")

    checksums = {}
    for line in (directory / "SHA256SUMS").read_text().splitlines():
        match = re.fullmatch(
            r"([a-fA-F0-9]{64})\s+\*?(.+)",
            line.strip(),
        )
        if match:
            name = match.group(2).removeprefix("./")
            checksums[name] = match.group(1).lower()

    for asset in files[1:]:
        name = asset["name"]
        with (directory / name).open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if checksums.get(name) != digest:
            raise RuntimeError(f"SHA-256 verification failed: {name}")

    return directory, files[2]["name"], files[1]["name"]


def install(directory, installer, tag, archive=None):
    # Keep administrator prompts in a real terminal.
    # Never pipe passwords or automatic yes responses.
    directory = Path(directory)
    result = directory / "installation-result"
    wrapper = directory / "run-installation.sh"

    wrapper.write_text(
        '#!/bin/bash\n'
        'cd -- "$(dirname "$0")"\n'
        'if [ -n "${2:-}" ]; then\n'
        '  bash "$1" "$2"\n'
        'else\n'
        '  bash "$1"\n'
        'fi\n'
        'STATUS=$?\n'
        'printf "%s\\n" "$STATUS" > installation-result\n'
        'echo "Installer exit code: $STATUS"\n'
        'read -rp "Press Enter to close..."\n'
        'exit "$STATUS"\n'
    )
    wrapper.chmod(0o700)

    command = ["/bin/bash", str(wrapper), installer]
    if archive and IS_ARM:
        command.append(archive)

    if shutil.which("kgx"):
        args = ["kgx", "--"] + command
    elif shutil.which("gnome-terminal"):
        args = ["gnome-terminal", "--wait", "--"] + command
    elif shutil.which("ptyxis"):
        args = ["ptyxis", "--new-window", "--"] + command
    elif shutil.which("x-terminal-emulator"):
        args = ["x-terminal-emulator", "-e"] + command
    else:
        raise RuntimeError("No supported terminal emulator found.")

    subprocess.Popen(args)
    return result


def record(tag, status):
    DATA.mkdir(parents=True, exist_ok=True)
    with (DATA / "history.jsonl").open("a") as stream:
        stream.write(json.dumps({
            "tag": tag,
            "status": status,
            "date": datetime.now().isoformat(),
        }) + "\n")
