#!/usr/bin/python3

import gi
import json
import platform
import threading
import urllib.request
import re

from pathlib import Path
from datetime import datetime

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")

from gi.repository import Gtk, Adw, Gdk, GLib, Gio

BASE = Path(__file__).resolve().parent
REPO = "teemofoxters/TeOS-TB330XU-TB330FU"
API = f"https://api.github.com/repos/{REPO}/releases?per_page=100"

import sys
if str(BASE) not in sys.path:
    sys.path.insert(0, str(BASE))
import backend

ARCH = platform.machine().lower()

if ARCH in ("x86_64", "amd64", "i386", "i686"):
    DEVICE = "PC"
elif ARCH in ("aarch64", "arm64", "armv7l", "armv8l"):
    DEVICE = "ARM"
else:
    DEVICE = "Unknown"

CSS = """
.tos-preview {
    background-color: #101114;
    color: #f5f5f5;
}

.tos-sidebar {
    background-color: #191b20;
    padding: 16px;
}

.tos-content {
    background-color: #101114;
    padding: 30px;
}

.tos-card {
    background-color: #1c1e23;
    border: 1px solid #30333a;
    border-radius: 20px;
    padding: 20px;
}

.tos-title {
    font-size: 32px;
    font-weight: 800;
    color: #ffffff;
}

.tos-heading {
    font-size: 19px;
    font-weight: 700;
    color: #ffffff;
}

.tos-muted {
    color: #aaaaaa;
    font-size: 13px;
}

.tos-orange {
    color: #ff912f;
}

.tos-button {
    background-image: none;
    background-color: #c6530b;
    border: none;
    border-radius: 11px;
    color: white;
    box-shadow: none;
    min-height: 44px;
    padding: 4px 18px;
    font-weight: 700;
}

.tos-button:hover {
    background-color: #ff8a20;
}

.tos-button:disabled {
    opacity: 0.5;
}

.tos-nav {
    background-image: none;
    background-color: transparent;
    border: none;
    border-radius: 9px;
    color: #eeeeee;
    box-shadow: none;
    min-height: 42px;
}

.tos-nav:hover {
    background-color: #303030;
}

.tos-nav:checked {
    background-color: #403126;
    color: #ff9a42;
}

.tos-preview-badge {
    color: #ffad65;
    background-color: #382a20;
    border-radius: 8px;
    padding: 6px 10px;
    font-weight: 700;
}

.tos-progress progress {
    background-color: #f57b13;
}
"""

def label(text, css=None, align=0):
    widget = Gtk.Label(
        label=text,
        xalign=align,
        wrap=True
    )

    if css:
        widget.add_css_class(css)

    return widget

def column(spacing=12):
    return Gtk.Box(
        orientation=Gtk.Orientation.VERTICAL,
        spacing=spacing
    )

def card():
    box = column(14)
    box.add_css_class("tos-card")
    return box

def image(name, size=20):
    widget = Gtk.Image.new_from_icon_name(name)
    widget.set_pixel_size(size)
    return widget

def logo(size=64):
    widget = Gtk.Image.new_from_file(
        str(BASE / "asia.teos.UpdateCenter.svg")
    )
    widget.set_pixel_size(size)
    widget.set_size_request(size, size)
    return widget

def button(text, callback):
    widget = Gtk.Button(label=text)
    widget.add_css_class("tos-button")
    widget.connect("clicked", callback)
    return widget

def row_info(name, value):
    row = Gtk.Box(spacing=12)
    left = label(name, "tos-muted")
    left.set_hexpand(True)

    right = label(value, align=1)
    row.append(left)
    row.append(right)
    return row

def version(tag, arch=None):
    return backend.version(tag, arch=arch)

def installed_tag():
    return backend.installed() or "Unknown"


def render_markdown(view, content):
    import markdown
    from html.parser import HTMLParser

    buffer = view.get_buffer()
    buffer.set_text("")

    table = buffer.get_tag_table()

    styles = {
        "md-h1": {"scale": 1.65, "weight": 700,
                  "pixels_above_lines": 16,
                  "pixels_below_lines": 8},
        "md-h2": {"scale": 1.35, "weight": 700,
                  "pixels_above_lines": 12,
                  "pixels_below_lines": 6},
        "md-h3": {"scale": 1.15, "weight": 700,
                  "pixels_above_lines": 8},
        "md-bold": {"weight": 700},
        "md-italic": {"style": 2},
        "md-code": {"family": "monospace",
                    "background": "#303030",
                    "foreground": "#ffad65"},
        "md-link": {"foreground": "#ff912f",
                    "underline": 1},
        "md-quote": {"foreground": "#aaaaaa",
                     "left_margin": 18},
        "md-strike": {"strikethrough": True}
    }

    for name, props in styles.items():
        if not table.lookup(name):
            buffer.create_tag(name, **props)

    class Renderer(HTMLParser):
        def __init__(self):
            super().__init__()
            self.active = []
            self.lists = []
            self.pre = False
            self.ignored = 0

        def write(self, text):
            end = buffer.get_end_iter()

            tags = list(dict.fromkeys(
                style for _, style in self.active
            ))

            if tags:
                buffer.insert_with_tags_by_name(
                    end, text, *tags
                )
            else:
                buffer.insert(end, text)

        def newline(self, count=1):
            if not buffer.get_char_count():
                return

            text = buffer.get_text(
                buffer.get_start_iter(),
                buffer.get_end_iter(),
                True
            )

            existing = len(text) - len(text.rstrip("\n"))

            if existing < count:
                self.write("\n" * (count - existing))

        def handle_starttag(self, tag, attrs):
            if tag in ("script", "style"):
                self.ignored += 1
                return

            if self.ignored:
                return

            attrs = dict(attrs)

            mapping = {
                "h1": "md-h1",
                "h2": "md-h2",
                "h3": "md-h3",
                "h4": "md-h3",
                "h5": "md-h3",
                "h6": "md-h3",
                "strong": "md-bold",
                "b": "md-bold",
                "em": "md-italic",
                "i": "md-italic",
                "code": "md-code",
                "pre": "md-code",
                "a": "md-link",
                "blockquote": "md-quote",
                "del": "md-strike",
                "s": "md-strike"
            }

            if tag in ("p", "h1", "h2", "h3",
                       "h4", "h5", "h6",
                       "blockquote", "pre"):
                self.newline(2)

            if tag == "pre":
                self.pre = True

            if tag in ("ul", "ol"):
                self.newline()
                self.lists.append([tag, 0])

            if tag == "li":
                self.newline()

                prefix = "• "

                if self.lists:
                    item = self.lists[-1]
                    item[1] += 1

                    if item[0] == "ol":
                        prefix = f"{item[1]}. "

                self.write(
                    "  " * max(0, len(self.lists) - 1)
                    + prefix
                )

            if tag == "br":
                self.write("\n")

            if tag == "hr":
                self.newline(2)
                self.write("────────────────────────")
                self.newline(2)

            if tag == "img":
                self.write(attrs.get("alt", "[Image]"))

            if tag in mapping:
                self.active.append((tag, mapping[tag]))

        def handle_endtag(self, tag):
            if tag in ("script", "style"):
                self.ignored = max(0, self.ignored - 1)
                return

            if self.ignored:
                return

            for index in range(len(self.active) - 1, -1, -1):
                if self.active[index][0] == tag:
                    self.active.pop(index)
                    break

            if tag == "pre":
                self.pre = False

            if tag in ("ul", "ol") and self.lists:
                self.lists.pop()

            if tag in ("p", "h1", "h2", "h3",
                       "h4", "h5", "h6",
                       "pre", "blockquote", "ul", "ol"):
                self.newline(2)

            if tag == "li":
                self.newline()

        def handle_data(self, data):
            if self.ignored:
                return

            if self.pre:
                self.write(data)
            elif data.strip():
                self.write(re.sub(r"\s+", " ", data))
            elif data and "\n" not in data:
                self.write(" ")

    html = markdown.markdown(
        content,
        extensions=["fenced_code", "sane_lists"]
    )

    parser = Renderer()
    parser.feed(html)
    parser.close()



def teos_current_release():
    try:
        data = json.loads(backend.release_file().read_text())

        beta = int(data["beta"])
        build = int(data.get("build", 0))
        update = int(data.get("update", 0))
        sp = int(data.get("sp", 0))

        if sp:
            text = f"Beta {beta} SP{sp}"
        else:
            text = f"Beta {beta}"
            if build:
                text += f" Build {build:02d}"
            if update:
                text += f" Update {update:02d}"

        if data.get("hotfix"):
            text += " Hotfix"

        return text
    except Exception:
        return "Unknown version"

class Center(Adw.Application):

    def __init__(self):
        super().__init__(
            application_id="asia.teos.UpdateCenter"
        )

        self.win = None
        self.channel = "Auto"
        self.installed = installed_tag()
        self.busy = False
        self.release = None
        self.events = []

    def do_activate(self):
        if self.win:
            self.win.present()
            return

        Adw.StyleManager.get_default().set_color_scheme(
            Adw.ColorScheme.FORCE_DARK
        )

        provider = Gtk.CssProvider()
        provider.load_from_data(CSS.encode())

        Gtk.StyleContext.add_provider_for_display(
            Gdk.Display.get_default(),
            provider,
            Gtk.STYLE_PROVIDER_PRIORITY_USER + 100
        )

        self.win = Adw.ApplicationWindow(
            application=self
        )
        self.win.set_title("TeOS Update Center")
        self.win.set_default_size(980, 720)
        self.win.set_size_request(760, 520)
        self.win.add_css_class("tos-preview")

        toolbar = Adw.ToolbarView()

        header = Adw.HeaderBar()

        title = Gtk.Box(spacing=9)
        title.append(logo(26))
        title.append(label("TeOS Update Center"))

        header.set_title_widget(title)

        preview = label("2.0", "tos-preview-badge")
        header.pack_start(preview)

        toolbar.add_top_bar(header)

        layout = Gtk.Box()

        sidebar = column(10)
        sidebar.add_css_class("tos-sidebar")
        sidebar.set_size_request(190, -1)

        sidebar.append(label("UPDATE CENTER", "tos-muted"))

        self.stack = Gtk.Stack()
        self.stack.set_hexpand(True)
        self.stack.set_vexpand(True)

        self.stack.set_transition_type(
            Gtk.StackTransitionType.CROSSFADE
        )
        self.stack.set_transition_duration(180)

        self.nav = {}
        group = None

        for name, text, icon in (
            ("updates", "Updates", "software-update-available-symbolic"),
            ("history", "History", "document-open-recent-symbolic"),
            ("settings", "Settings", "emblem-system-symbolic"),
            ("about", "About", "help-about-symbolic")
        ):
            nav = Gtk.ToggleButton()
            nav.add_css_class("tos-nav")

            if group:
                nav.set_group(group)
            else:
                group = nav

            content = Gtk.Box(spacing=10)
            content.append(image(icon))
            content.append(label(text))
            nav.set_child(content)

            nav.connect(
                "toggled",
                self.navigate,
                name
            )

            sidebar.append(nav)
            self.nav[name] = nav

        spacer = Gtk.Box()
        spacer.set_vexpand(True)
        sidebar.append(spacer)

        sidebar.append(Gtk.Separator())
        sidebar.append(label("Device channel", "tos-muted"))

        self.device_label = label(
            f"{DEVICE} · {ARCH}", "tos-orange"
        )

        sidebar.append(self.device_label)
        sidebar.append(
            label("Automatic detection", "tos-muted")
        )

        layout.append(sidebar)
        layout.append(self.stack)

        self.stack.add_named(
            self.updates_page(), "updates"
        )
        self.stack.add_named(
            self.history_page(), "history"
        )
        self.stack.add_named(
            self.settings_page(), "settings"
        )
        self.stack.add_named(
            self.about_page(), "about"
        )

        self.nav["updates"].set_active(True)

        toolbar.set_content(layout)
        self.win.set_content(toolbar)
        self.win.present()
        GLib.idle_add(self.check)

    def page(self, title, subtitle):
        box = column(20)
        box.add_css_class("tos-content")
        box.append(label(title, "tos-title"))
        box.append(label(subtitle, "tos-muted"))

        scroll = Gtk.ScrolledWindow()
        scroll.set_policy(
            Gtk.PolicyType.NEVER,
            Gtk.PolicyType.AUTOMATIC
        )
        scroll.set_child(box)

        return scroll, box

    def navigate(self, widget, name):
        if widget.get_active():
            self.stack.set_visible_child_name(name)

    def updates_page(self):
        scroll, box = self.page(
            "System updates",
            "Cumulative releases · Desktop Evolution"
        )

        system = card()
        hero = Gtk.Box(spacing=18)
        hero.append(logo(76))

        details = column(5)
        details.set_hexpand(True)

        brand = Gtk.Label(xalign=0)
        brand.set_markup(
            '<span size="xx-large" weight="bold">'
            'Te<span foreground="#ff7900">OS</span> 1.0'
            '</span>'
        )

        details.append(brand)
        details.append(
            label("Desktop Evolution", "tos-muted")
        )
        self.installed_label = label(self.installed or "Unknown", "tos-muted")
        details.append(
            self.installed_label
        )

        hero.append(details)
        system.append(hero)
        system.append(Gtk.Separator())
        system.append(row_info("Architecture", ARCH))
        system.append(row_info("Detected platform", DEVICE))

        box.append(system)

        status = card()

        status_row = Gtk.Box(spacing=14)

        self.status_icon = image(
            "software-update-available-symbolic", 38
        )
        self.status_icon.add_css_class("tos-orange")

        status_row.append(self.status_icon)

        status_text = column(5)
        status_text.set_hexpand(True)

        self.status = label(
            "Ready to check", "tos-heading"
        )
        self.description = label(
            "Check the official TeOS release channel.",
            "tos-muted"
        )

        status_text.append(self.status)
        status_text.append(self.description)
        status_row.append(status_text)

        status.append(status_row)

        self.spinner = Gtk.Spinner()
        self.spinner.set_visible(False)
        status.append(self.spinner)

        self.check_button = button(
            "Check for updates", self.check
        )
        status.append(self.check_button)

        box.append(status)

        self.release_card = card()
        self.release_card.set_visible(False)

        self.release_title = label("", "tos-heading")
        self.release_card.append(self.release_title)

        self.notes = Gtk.TextView(
            editable=False,
            cursor_visible=False,
            wrap_mode=Gtk.WrapMode.WORD_CHAR
        )

        notes_scroll = Gtk.ScrolledWindow()
        notes_scroll.set_min_content_height(150)
        notes_scroll.set_child(self.notes)

        self.release_card.append(notes_scroll)

        self.install_button = button(
            "Download and install",
            self.preview_install
        )

        self.release_card.append(self.install_button)
        box.append(self.release_card)

        self.progress = Gtk.ProgressBar()
        self.progress.add_css_class("tos-progress")
        self.progress.set_show_text(True)
        self.progress.set_visible(False)
        box.append(self.progress)

        footer = Gtk.Box(spacing=8)
        footer.append(image("security-high-symbolic"))
        footer.append(
            label(
                "SHA-256 verified system updates",
                "tos-muted"
            )
        )
        box.append(footer)

        return scroll

    def history_page(self):
        scroll, box = self.page(
            "Update history",
            "System update activity."
        )

        self.history_box = column(12)
        import backend
        try:
            entries = (backend.DATA / "history.jsonl").read_text().splitlines()[-50:]
        except OSError:
            entries = []
        for line in reversed(entries):
            try:
                entry = json.loads(line)
                item = card()
                item.append(label(f"{entry['status']} · {entry['tag']}", "tos-heading"))
                item.append(label(entry.get("date", ""), "tos-muted"))
                self.history_box.append(item)
            except (ValueError, KeyError):
                continue
        if not entries:
            self.history_box.append(label("No installations yet.", "tos-muted"))

        box.append(self.history_box)
        return scroll

    def log(self, text):
        item = card()
        item.append(label(text, "tos-heading"))
        item.append(
            label(
                datetime.now().strftime("%d.%m.%Y %H:%M"),
                "tos-muted"
            )
        )
        self.history_box.prepend(item)

    def settings_page(self):
        scroll, box = self.page(
            "Settings",
            "Manage your update channel."
        )

        channels = card()
        channels.append(label("Update channel", "tos-heading"))

        channels.append(
            label(
                "Auto selects the channel matching "
                "your device architecture.",
                "tos-muted"
            )
        )

        group = None

        for name, title in (
            ("Auto", "Automatic detection"),
            ("PC", "PC — x86 / x86_64"),
            ("ARM", "ARM — ARM64 / ARM")
        ):
            option = Gtk.CheckButton(label=title)

            if group:
                option.set_group(group)
            else:
                group = option

            option.connect(
                "toggled", self.channel_changed, name
            )

            channels.append(option)

            if name == "Auto":
                option.set_active(True)

        box.append(channels)

        security = card()
        security.append(label("Update security", "tos-heading"))
        security.append(row_info("Integrity check", "SHA-256"))
        security.append(row_info("Architecture check", "Required"))
        security.append(row_info("Restart confirmation", "Required"))
        security.append(row_info("Installation", "Verified installer"))

        box.append(security)

        return scroll

    def about_page(self):
        scroll, box = self.page(
            "About",
            "TeOS Update Center"
        )

        about = card()
        about.append(logo(96))
        about.append(label("TeOS Update Center", "tos-heading", 0.5))
        about.append(label("Version 2.0", "tos-muted", 0.5))
        about.append(Gtk.Separator())
        about.append(row_info("Installed version", teos_current_release()))
        about.append(row_info("Platform", DEVICE))
        about.append(row_info("Architecture", ARCH))
        about.append(label("TeOS — That's Evolution", "tos-orange", 0.5))

        box.append(about)

        return scroll

    def channel_changed(self, widget, name):
        if not widget.get_active():
            return

        if self.busy:
            return

        self.channel = name
        selected = DEVICE if name == "Auto" else name

        self.device_label.set_text(
            f"{selected} · {ARCH}"
        )

        self.release = None
        self.release_card.set_visible(False)

        self.status.set_text("Ready to check")
        self.description.set_text(
            f"Selected channel: {selected}"
        )

    def check(self, *_):
        if self.busy:
            return
        self.installed = installed_tag()
        self.installed_label.set_text(self.installed or "Unknown")

        selected = (
            DEVICE if self.channel == "Auto"
            else self.channel
        )

        self.busy = True
        self.release = None
        self.release_card.set_visible(False)
        self.check_button.set_sensitive(False)

        self.spinner.set_visible(True)
        self.spinner.start()

        self.status.set_text("Checking for updates…")
        self.description.set_text(
            f"Connecting to the {selected} channel."
        )

        threading.Thread(
            target=self.check_worker,
            args=(selected,),
            daemon=True
        ).start()

    def check_worker(self, selected):
        try:
            request = urllib.request.Request(
                API,
                headers={
                    "User-Agent": "TeOS-UpdateCenter/2.0",
                    "Accept": "application/vnd.github+json"
                }
            )

            with urllib.request.urlopen(
                request, timeout=20
            ) as response:
                releases = json.load(response)

            candidates = []

            for release in releases:
                if release.get("draft"):
                    continue

                tag = release.get("tag_name", "")

                assets = [
                    asset.get("name", "").lower()
                    for asset in release.get("assets", [])
                ]

                if selected == "PC":
                    parsed = version(tag, arch="PC")

                    if parsed and any(
                        "-x64.tar.gz" in name
                        or "-x86.tar.gz" in name
                        for name in assets
                    ):
                        if DEVICE == "PC":
                            try:
                                backend.assets(release)
                            except RuntimeError:
                                continue
                        candidates.append((parsed, release))

                elif selected == "ARM":
                    if "-pc-" in tag:
                        continue

                    parsed = version(tag, arch="ARM")
                    if parsed and any(
                        "arm64" in name
                        or "aarch64" in name
                        for name in assets
                    ):
                        if DEVICE == "ARM":
                            try:
                                backend.assets(release)
                            except RuntimeError:
                                continue
                        candidates.append((parsed, release))

            candidates.sort(
                key=lambda item: item[0], reverse=True
            )

            if selected == DEVICE:
                current = version(self.installed, arch=selected)
                if current:
                    newer = [
                        item for item in candidates
                        if item[0] > current
                    ]
                    candidates = newer or candidates[:1]

            result = candidates[0][1] if candidates else None

            GLib.idle_add(
                self.check_complete, selected, result, None
            )

        except Exception as error:
            GLib.idle_add(
                self.check_complete,
                selected,
                None,
                str(error)
            )

    def check_complete(self, selected, release, error):
        self.busy = False
        self.spinner.stop()
        self.spinner.set_visible(False)
        self.check_button.set_sensitive(True)

        current = DEVICE if self.channel == "Auto" else self.channel

        if current != selected:
            return False

        if error:
            self.status.set_text("Connection failed")
            self.description.set_text(error)
            return False

        if not release:
            self.status.set_text("No matching releases")
            self.description.set_text(
                f"No compatible assets found in {selected} channel."
            )
            return False

        self.release = release

        installed = version(self.installed, arch=selected)
        latest = version(release.get("tag_name"), arch=selected)

        if (
            selected == DEVICE
            and installed and latest
            and latest <= installed
        ):
            self.status.set_text("You're up to date")
            self.description.set_text(
                f"No newer {selected} release was found."
            )
            self.status_icon.set_from_icon_name(
                "emblem-ok-symbolic"
            )
        else:
            self.status.set_text("Update available")
            self.description.set_text(
                release.get("tag_name", "")
            )

        self.release_title.set_text(
            release.get("name") or release["tag_name"]
        )

        render_markdown(
            self.notes,
            release.get("body") or "No release notes."
        )

        self.release_card.set_visible(True)
        self.install_button.set_sensitive(
            selected == DEVICE
            and installed is not None
            and latest is not None
            and latest > installed
        )

        self.log(f"Checked {selected} channel")

        return False


    def preview_install(self, *_):
        import backend

        if self.busy or not self.release:
            return

        selected = DEVICE if self.channel == "Auto" else self.channel

        if selected != DEVICE or not (backend.IS_PC or backend.IS_ARM):
            self.status.set_text("Incompatible architecture")
            return

        try:
            backend.assets(self.release)
        except Exception as error:
            self.description.set_text(str(error))
            return

        dialog = Adw.MessageDialog(
            transient_for=self.win,
            heading="Install system update?",
            body=(
                "The update will be downloaded and verified. "
                "The official installer will then open in a "
                "terminal. Administrator confirmation may "
                "be required. Save your work before continuing."
            )
        )

        dialog.add_response("cancel", "Cancel")
        dialog.add_response("install", "Download and install")

        dialog.set_response_appearance(
            "install", Adw.ResponseAppearance.SUGGESTED
        )

        dialog.connect(
            "response",
            lambda _, response:
                self.start_real_update()
                if response == "install" else None
        )

        dialog.present()

    def start_real_update(self):
        import backend

        if self.busy:
            return

        self.busy = True
        self.check_button.set_sensitive(False)
        self.install_button.set_sensitive(False)
        self.progress.set_visible(True)
        self.progress.set_fraction(0)
        self.status.set_text("Downloading update")

        release = dict(self.release)

        def progress(fraction, text):
            GLib.idle_add(
                self.real_progress, fraction, text
            )

        def worker():
            try:
                directory, installer, archive = backend.download(
                    release, progress
                )

                GLib.idle_add(
                    self.run_verified_installer,
                    directory,
                    installer,
                    archive,
                    release["tag_name"]
                )

            except Exception as error:
                GLib.idle_add(
                    self.update_failed, str(error)
                )

        threading.Thread(
            target=worker, daemon=True
        ).start()

    def real_progress(self, fraction, text):
        self.progress.set_fraction(
            min(1, max(0, fraction))
        )
        self.progress.set_text(text)
        return False

    def run_verified_installer(self, directory, installer, archive, tag):
        import backend

        try:
            self.status.set_text("Installing update")
            self.progress.set_text("Installer running")
            self.description.set_text(
                "Complete the installation in the terminal."
            )

            result = backend.install(
                directory, installer, tag, archive=archive
            )

            GLib.timeout_add_seconds(
                2, self.poll_installation, result, tag
            )

        except Exception as error:
            self.update_failed(str(error))

        return False

    def poll_installation(self, result, tag):
        import backend

        if not result.exists():
            self.progress.pulse()
            return True

        try:
            code = int(result.read_text().strip())
        except (OSError, ValueError):
            return True

        if code != 0:
            self.update_failed(
                f"Installer exited with code {code}."
            )
            return False

        if backend.version(backend.installed()) != backend.version(tag):
            self.update_failed(
                "Installer finished, but the installed "
                "version could not be confirmed."
            )
            return False

        backend.record(tag, "Installed")
        self.installed = backend.installed()
        self.installed_label.set_text(self.installed or "Unknown")
        self.busy = False
        self.check_button.set_sensitive(True)
        self.release_card.set_visible(False)

        self.status.set_text("Update installed")
        self.description.set_text(
            "Restart your device to complete the update."
        )

        self.progress.set_fraction(1)
        self.progress.set_text("Installation complete")

        self.log(f"Installed {tag}")

        self.restart_dialog()
        return False

    def update_failed(self, message):
        self.busy = False
        self.check_button.set_sensitive(True)
        self.install_button.set_sensitive(True)
        self.status.set_text("Update failed")
        self.description.set_text(message)
        self.progress.set_text("Installation not confirmed")
        return False

    def restart_dialog(self):
        import subprocess

        dialog = Adw.MessageDialog(
            transient_for=self.win,
            heading="Restart required",
            body=(
                "The update was installed successfully. "
                "Save all open documents before restarting."
            )
        )

        dialog.add_response("later", "Later")
        dialog.add_response("restart", "Restart now")

        dialog.set_response_appearance(
            "restart", Adw.ResponseAppearance.SUGGESTED
        )

        def response(_, choice):
            if choice != "restart":
                return

            result = subprocess.run(
                ["systemctl", "reboot"],
                capture_output=True,
                text=True
            )

            if result.returncode:
                self.description.set_text(
                    result.stderr or "Restart failed."
                )

        dialog.connect("response", response)
        dialog.present()

Center().run()
