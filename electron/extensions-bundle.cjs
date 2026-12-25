const fs = require('fs');
const path = require('path');
const os = require('os');

const EXT_ROOT = path.join(os.homedir(), '.local', 'share', 'gnome-shell', 'extensions');
const BLUR_UUID = 'teos-blur-glass@teos';
const CHROME_UUID = 'teos-desktop-chrome@teos';

function writeBlurGlassExtension() {
  const dir = path.join(EXT_ROOT, BLUR_UUID);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'metadata.json'), JSON.stringify({
    uuid: BLUR_UUID,
    name: 'TeOS 1.0 Blur & Liquid Glass',
    description: 'Native Shell.BlurEffect per-era glass engine matching TeOS Browser blur rules',
    'shell-version': ['46', '50']
  }, null, 2), 'utf8');

  const js = `import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

const EFFECT_NAME = 'teos-glass-blur';

export default class TeosBlurGlassExtension extends Extension {
  enable() {
    this._metaPath = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'share', 'teos', 'active-era.json']);
    this._metaFile = Gio.File.new_for_path(this._metaPath);
    this._applyBlur();
    try {
      this._mon = this._metaFile.monitor_file(Gio.FileMonitorFlags.NONE, null);
      this._monId = this._mon.connect('changed', (_m, _f, _o, ev) => {
        if (ev === Gio.FileMonitorEvent.CHANGES_DONE_HINT || ev === Gio.FileMonitorEvent.CREATED || ev === Gio.FileMonitorEvent.CHANGED) {
          this._applyBlur();
        }
      });
    } catch (e) {
      logError(e, 'TeOS Blur monitor error');
    }
  }

  _readMeta() {
    try {
      const [ok, bytes] = GLib.file_get_contents(this._metaPath);
      if (ok) return JSON.parse(new TextDecoder().decode(bytes));
    } catch {}
    return { blurRadius: 24, panelBlur: true, dark: false };
  }

  _setBlurOnActor(actor, radius, brightness) {
    // TeOS GNOME 50 blur guard
    if (!Shell.BlurEffect || Shell.BlurEffectMode?.BACKGROUND === undefined) return;

    if (!actor) return;
    try {
      const old = actor.get_effect(EFFECT_NAME);
      if (old) actor.remove_effect(old);
      if (radius > 0) {
        const eff = new Shell.BlurEffect({
          radius,
          brightness,
          mode: Shell.BlurEffectMode.BACKGROUND
        });
        actor.add_effect_with_name(EFFECT_NAME, eff);
      }
    } catch (e) {
      logError(e, 'TeOS Blur effect error');
    }
  }

  _targets() {
    const list = [];
    if (Main.panel) list.push({ actor: Main.panel, isPanel: true });
    try {
      const qs = Main.panel.statusArea.quickSettings;
      if (qs && qs.menu && qs.menu.box) list.push({ actor: qs.menu.box, isPanel: false });
    } catch {}
    try {
      const dm = Main.panel.statusArea.dateMenu;
      if (dm && dm.menu && dm.menu.box) list.push({ actor: dm.menu.box, isPanel: false });
    } catch {}
    return list;
  }

  _applyBlur() {
    const meta = this._readMeta();
    const radius = Number(meta.blurRadius || 0);
    const brightness = meta.dark ? 0.82 : 0.96;
    for (const t of this._targets()) {
      const r = (t.isPanel && meta.panelBlur === false) ? 0 : radius;
      this._setBlurOnActor(t.actor, r, brightness);
    }
  }

  disable() {
    if (this._mon && this._monId) {
      this._mon.disconnect(this._monId);
      this._mon.cancel();
    }
    this._mon = null;
    for (const t of this._targets()) {
      this._setBlurOnActor(t.actor, 0, 1.0);
    }
  }
}
`;
  fs.writeFileSync(path.join(dir, 'extension.js'), js, 'utf8');
  return dir;
}

function writeDesktopChromeExtension() {
  const dir = path.join(EXT_ROOT, CHROME_UUID);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'metadata.json'), JSON.stringify({
    uuid: CHROME_UUID,
    name: 'TeOS 1.0 Desktop Chrome & Widgets',
    description: 'Era-authentic real macOS Menu Bar, Windows bottom Start button on Taskbar & Pixel Tablet desktop widgets',
    'shell-version': ['46', '50']
  }, null, 2), 'utf8');

  const js = `import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

export default class TeosDesktopChromeExtension extends Extension {
  enable() {
    this._baseDir = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'share', 'teos']);
    this._metaPath = GLib.build_filenamev([this._baseDir, 'active-era.json']);
    this._triggerPath = GLib.build_filenamev([this._baseDir, 'toggle-start.trigger']);
    this._appleSvgPath = GLib.build_filenamev([this._baseDir, 'apple-logo.svg']);
    this._metaFile = Gio.File.new_for_path(this._metaPath);
    this._macMenuItems = [];
    this._winStartBtn = null;
    this._dashContainer = null;
    this._dashDestroyId = null;
    this._attachTimers = [];
    this._lastToggleMs = 0;
    this._pixelWidget = null;
    this._clockTimer = null;
    this._focusAppId = null;
    this._appLabel = null;
    this._monitorsChangedId = null;

    this._liveActors = [];
    this._liveTick = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1000, () => {
      try { this._updateLivePride(); } catch(e) { this._clearLivePride(); logError(e); }
      return GLib.SOURCE_CONTINUE;
    });
    this._applyChrome();
    try {
      this._mon = this._metaFile.monitor_file(Gio.FileMonitorFlags.NONE, null);
      this._monId = this._mon.connect('changed', (_m, _f, _o, ev) => {
        if (ev === Gio.FileMonitorEvent.CHANGES_DONE_HINT || ev === Gio.FileMonitorEvent.CREATED || ev === Gio.FileMonitorEvent.CHANGED) {
          this._applyChrome();
        }
      });
    } catch (e) {
      logError(e, 'TeOS Chrome monitor error');
    }

    if (this._monitorsChangedId) {
      try { Main.layoutManager.disconnect(this._monitorsChangedId); } catch {}
    }
    this._monitorsChangedId = null;
    try {
      this._monitorsChangedId = Main.layoutManager.connect('monitors-changed', () => {
        this._attachWinStartBtn();
      });
    } catch {}
  }

  _readMeta() {
    try {
      const [ok, bytes] = GLib.file_get_contents(this._metaPath);
      if (ok) return JSON.parse(new TextDecoder().decode(bytes));
    } catch {}
    return { eraId: 'ios-26', chromeMode: 'ios' };
  }

  _clearChrome() {
    if (this._focusAppId) {
      try {
        Shell.WindowTracker.get_default().disconnect(this._focusAppId);
      } catch {}
      this._focusAppId = null;
    }
    this._appLabel = null;

    if (this._attachTimers && this._attachTimers.length) {
      for (const id of this._attachTimers) {
        try { GLib.source_remove(id); } catch {}
      }
      this._attachTimers = [];
    }

    if (this._dashContainer && this._dashDestroyId) {
      try { this._dashContainer.disconnect(this._dashDestroyId); } catch {}
    }
    this._dashContainer = null;
    this._dashDestroyId = null;

    for (const ind of this._macMenuItems) {
      try { ind.destroy(); } catch {}
    }
    this._macMenuItems = [];

    if (this._winStartBtn) {
      try {
        const p = this._winStartBtn.get_parent();
        if (p) p.remove_child(this._winStartBtn);
        this._winStartBtn.destroy();
      } catch {}
      this._winStartBtn = null;
    }

    if (this._pixelWidget) {
      try { this._pixelWidget.destroy(); } catch {}
      this._pixelWidget = null;
    }

    if (this._clockTimer) {
      try { GLib.source_remove(this._clockTimer); } catch {}
      this._clockTimer = null;
    }

    try {
      if (Main.panel.statusArea.activities) Main.panel.statusArea.activities.show();
    } catch {}
  }

  _launchDesktopId(id) {
    try {
      const app = Shell.AppSystem.get_default().lookup_app(id);
      if (app) {
        app.activate();
        return;
      }
    } catch {}
    try {
      const info = Gio.DesktopAppInfo.new(id);
      if (info) info.launch([], null);
    } catch {}
  }

  _spawnCmd(argv) {
    try {
      GLib.spawn_async(null, argv, null, GLib.SpawnFlags.SEARCH_PATH, null);
    } catch (e) {
      logError(e, 'TeOS Chrome spawn error');
    }
  }

  _toggleStartMenu(anchor) {
    const now = Date.now();
    if (now - this._lastToggleMs < 250) return;
    this._lastToggleMs = now;
    try {
      if (typeof globalThis.__teosToggleStart === 'function') {
        globalThis.__teosToggleStart(anchor || 'bottom');
        return;
      }
    } catch (e) {
      logError(e, 'TeOS direct start bridge error');
    }
    try {
      GLib.file_set_contents(this._triggerPath, JSON.stringify({ ts: now, anchor: anchor || 'bottom' }));
    } catch (e) {
      logError(e, 'TeOS trigger start error');
    }
  }

  _addMenuItem(menu, label, callback) {
    const item = new PopupMenu.PopupMenuItem(label);
    item.connect('activate', () => {
      try { callback(); } catch (e) { logError(e, 'TeOS menu item error'); }
    });
    menu.addMenuItem(item);
    return item;
  }

  _makeMacButton(name, child, index) {
    const btn = new PanelMenu.Button(0.0, name, false);
    btn.add_child(child);
    Main.panel.addToStatusArea(name, btn, index, 'left');
    this._macMenuItems.push(btn);
    return btn;
  }

  _buildMacMenuBar() {
    // 1. Apple Menu with crisp vector apple-logo.svg icon
    let appleActor;
    if (GLib.file_test(this._appleSvgPath, GLib.FileTest.EXISTS)) {
      appleActor = new St.Icon({
        gicon: Gio.icon_new_for_string(this._appleSvgPath),
        icon_size: 16,
        style_class: 'system-status-icon',
        style: 'padding: 0 6px;'
      });
    } else {
      appleActor = new St.Label({
        text: 'TeOS',
        y_align: Clutter.ActorAlign.CENTER,
        style: 'padding: 0 8px; font-weight: 800; font-size: 13px;'
      });
    }
    const appleBtn = this._makeMacButton('teos-mac-apple', appleActor, 0);
    this._addMenuItem(appleBtn.menu, 'О системе TeOS 1.0 (X)', () => this._spawnCmd(['gnome-control-center', 'system']));
    this._addMenuItem(appleBtn.menu, 'Системные настройки...', () => this._spawnCmd(['gnome-control-center']));
    this._addMenuItem(appleBtn.menu, 'Пункт управления TeOS...', () => this._launchDesktopId('teos-shell.desktop'));
    this._addMenuItem(appleBtn.menu, 'Launchpad (Приложения)', () => this._toggleStartMenu('top'));
    appleBtn.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
    this._addMenuItem(appleBtn.menu, 'Монитор системы', () => this._launchDesktopId('org.gnome.SystemMonitor.desktop'));
    this._addMenuItem(appleBtn.menu, 'Заблокировать экран', () => {
      try { if (Main.screenShield) Main.screenShield.lock(true); } catch {}
    });

    // 2. Dynamic Focused App Name (bold)
    this._appLabel = new St.Label({
      text: 'Finder',
      y_align: Clutter.ActorAlign.CENTER,
      style: 'padding: 0 9px; font-size: 13px; font-weight: 800;'
    });
    const appBtn = this._makeMacButton('teos-mac-app', this._appLabel, 1);
    const updateAppName = () => {
      try {
        const app = Shell.WindowTracker.get_default().focus_app;
        const name = app ? (app.get_name() || 'Finder') : 'Finder';
        if (this._appLabel) this._appLabel.set_text(name);
      } catch {}
    };
    updateAppName();
    try {
      this._focusAppId = Shell.WindowTracker.get_default().connect('notify::focus-app', updateAppName);
    } catch {}
    this._addMenuItem(appBtn.menu, 'Скрыть окно', () => {
      const w = global.display.focus_window;
      if (w) w.minimize();
    });
    this._addMenuItem(appBtn.menu, 'Закрыть приложение', () => {
      const w = global.display.focus_window;
      if (w) w.delete(global.get_current_time());
    });
    appBtn.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
    this._addMenuItem(appBtn.menu, 'Настройки TeOS...', () => this._launchDesktopId('teos-shell.desktop'));

    // 3. File
    const fileBtn = this._makeMacButton('teos-mac-file', new St.Label({
      text: 'File', y_align: Clutter.ActorAlign.CENTER, style: 'padding: 0 7px; font-size: 13px; font-weight: 500;'
    }), 2);
    this._addMenuItem(fileBtn.menu, 'Новое окно Finder', () => this._spawnCmd(['nautilus']));
    this._addMenuItem(fileBtn.menu, 'Новый документ (TeOS Notepad)', () => this._launchDesktopId('teos-notepad.desktop'));
    this._addMenuItem(fileBtn.menu, 'Новое окно браузера (TeOS Browser)', () => this._launchDesktopId('teos-browser.desktop'));
    fileBtn.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
    this._addMenuItem(fileBtn.menu, 'Закрыть окно', () => {
      const w = global.display.focus_window;
      if (w) w.delete(global.get_current_time());
    });

    // 4. Edit
    const editBtn = this._makeMacButton('teos-mac-edit', new St.Label({
      text: 'Edit', y_align: Clutter.ActorAlign.CENTER, style: 'padding: 0 7px; font-size: 13px; font-weight: 500;'
    }), 3);
    this._addMenuItem(editBtn.menu, 'Снимок экрана', () => {
      try { if (Main.screenshotUI) Main.screenshotUI.open(); } catch {}
    });
    this._addMenuItem(editBtn.menu, 'Экранная клавиатура (Вкл/Выкл)', () => {
      try {
        const s = new Gio.Settings({ schema_id: 'org.gnome.desktop.a11y.applications' });
        s.set_boolean('screen-keyboard-enabled', !s.get_boolean('screen-keyboard-enabled'));
      } catch {}
    });

    // 5. View
    const viewBtn = this._makeMacButton('teos-mac-view', new St.Label({
      text: 'View', y_align: Clutter.ActorAlign.CENTER, style: 'padding: 0 7px; font-size: 13px; font-weight: 500;'
    }), 4);
    this._addMenuItem(viewBtn.menu, 'Во весь экран / Развернуть', () => {
      const w = global.display.focus_window;
      if (!w) return;
      if (w.is_maximized()) w.unmaximize(Meta.MaximizeFlags.BOTH);
      else w.maximize(Meta.MaximizeFlags.BOTH);
    });
    this._addMenuItem(viewBtn.menu, 'Mission Control (Обзор)', () => Main.overview.toggle());
    this._addMenuItem(viewBtn.menu, 'Тёмная / Светлая тема', () => {
      try {
        const s = new Gio.Settings({ schema_id: 'org.gnome.desktop.interface' });
        const cur = s.get_string('color-scheme');
        s.set_string('color-scheme', cur === 'prefer-dark' ? 'default' : 'prefer-dark');
      } catch {}
    });

    // 6. Go
    const goBtn = this._makeMacButton('teos-mac-go', new St.Label({
      text: 'Go', y_align: Clutter.ActorAlign.CENTER, style: 'padding: 0 7px; font-size: 13px; font-weight: 500;'
    }), 5);
    const home = GLib.get_home_dir();
    this._addMenuItem(goBtn.menu, 'Домашняя папка', () => this._spawnCmd(['nautilus', home]));
    this._addMenuItem(goBtn.menu, 'Загрузки', () => this._spawnCmd(['nautilus', GLib.build_filenamev([home, 'Downloads'])]));
    this._addMenuItem(goBtn.menu, 'Документы', () => this._spawnCmd(['nautilus', GLib.build_filenamev([home, 'Documents'])]));
    this._addMenuItem(goBtn.menu, 'Launchpad', () => this._toggleStartMenu('top'));
    goBtn.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
    this._addMenuItem(goBtn.menu, 'Терминал', () => this._launchDesktopId('org.gnome.Console.desktop'));

    // 7. Window (dynamically populated with open windows!)
    const winBtn = this._makeMacButton('teos-mac-window', new St.Label({
      text: 'Window', y_align: Clutter.ActorAlign.CENTER, style: 'padding: 0 7px; font-size: 13px; font-weight: 500;'
    }), 6);
    winBtn.menu.connect('open-state-changed', (_m, isOpen) => {
      if (!isOpen) return;
      winBtn.menu.removeAll();
      this._addMenuItem(winBtn.menu, 'Свернуть', () => {
        const w = global.display.focus_window;
        if (w) w.minimize();
      });
      this._addMenuItem(winBtn.menu, 'Развернуть', () => {
        const w = global.display.focus_window;
        if (!w) return;
        if (w.is_maximized()) w.unmaximize(Meta.MaximizeFlags.BOTH);
        else w.maximize(Meta.MaximizeFlags.BOTH);
      });
      winBtn.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
      try {
        const wins = global.display.get_tab_list(Meta.TabList.NORMAL, null) || [];
        if (wins.length === 0) {
          const empty = new PopupMenu.PopupMenuItem('Нет открытых окон');
          empty.setSensitive(false);
          winBtn.menu.addMenuItem(empty);
        } else {
          for (const w of wins) {
            const title = (w.get_title() || 'Окно').slice(0, 42);
            const item = this._addMenuItem(winBtn.menu, title, () => Main.activateWindow(w));
            if (w.has_focus()) item.setOrnament(PopupMenu.Ornament.DOT);
          }
        }
      } catch (e) {
        logError(e, 'TeOS Window menu list error');
      }
    });

    // 8. Help
    const helpBtn = this._makeMacButton('teos-mac-help', new St.Label({
      text: 'Help', y_align: Clutter.ActorAlign.CENTER, style: 'padding: 0 7px; font-size: 13px; font-weight: 500;'
    }), 7);
    this._addMenuItem(helpBtn.menu, 'TeOS 1.0 Shell & Темы', () => this._launchDesktopId('teos-shell.desktop'));
    this._addMenuItem(helpBtn.menu, 'О системе TeOS 1.0 (X)', () => this._spawnCmd(['gnome-control-center', 'system']));
  }

  _findActorByName(actor, targetName, depth = 0) {
    if (!actor || depth > 12) return null;
    if (typeof actor.get_name === 'function' && actor.get_name() === targetName) return actor;
    const children = typeof actor.get_children === 'function' ? actor.get_children() : [];
    for (const child of children) {
      const found = this._findActorByName(child, targetName, depth + 1);
      if (found) return found;
    }
    return null;
  }

  _usesDockButton(era) {
    if (!era) return false;
    const e = String(era);
    return e.startsWith('pride-') || [
      'win-classic', 'win-aero', 'win-fluent', 'win8-classic', 'win8-reborn',
      'serenity-os', 'osx-mavericks', 'osx-yosemite', 'ios-7', 'ios-26'
    ].includes(e);
  }

  _resolveDockIcon(meta) {
    const era = String(meta.eraId || 'win-classic');
    const dir = GLib.build_filenamev([this._baseDir, 'start-icons']);
    const pick = (fname, w, h, extraStyle = '', iconW = 0, iconH = 0, label = 'Start') => {
      const full = GLib.build_filenamev([dir, fname]);
      if (!GLib.file_test(full, GLib.FileTest.EXISTS)) return null;
      return { path: full, w, h, extraStyle, iconW, iconH, label };
    };
    if (era === 'win8-classic' || (era === 'win-fluent' && (meta.fluentMode === 'win10' || meta.layout === 'win10'))) {
      return pick('start-win8.png', 44, 38, 'background-color: transparent; border-radius: 0px;', 26, 26, 'Start');
    }
    if (era === 'win8-reborn' || era === 'win-fluent') {
      return pick('start-win11.png', 44, 38, 'background-color: transparent; border-radius: 8px;', 28, 28, 'Start');
    }
    if (era === 'win-aero') {
      return pick('start-aero.png', 44, 44, 'background-color: transparent; border-radius: 999px;', 40, 40, 'Start');
    }
    if (era === 'win-classic') {
      const allowed = ['9x', '2000', 'xp', '7'];
      const st = allowed.includes(meta.classicStartStyle) ? meta.classicStartStyle : '2000';
      return pick(\`start-classic-\${st}.png\`, 94, 38, 'background-color: transparent; border: none; border-radius: 0px;', 0, 0, 'Start');
    }
    if (era === 'osx-mavericks') {
      return pick('launchpad-mavericks.png', 46, 46, 'background-color: transparent; border: none; border-radius: 999px;', 42, 42, 'Launchpad');
    }
    if (era === 'osx-yosemite' || era === 'ios-7') {
      return pick('launchpad-yosemite.png', 46, 46, 'background-color: transparent; border: none; border-radius: 999px;', 42, 42, 'Launchpad');
    }
    if (era === 'ios-26') {
      return pick('launchpad-ios26.png', 46, 46, 'background-color: transparent; border: none; border-radius: 12px;', 42, 42, 'Launchpad');
    }
    return null;
  }

  _scheduleAttach(delayMs) {
    const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, delayMs, () => {
      this._attachTimers = this._attachTimers.filter((t) => t !== id);
      this._attachWinStartBtn();
      return GLib.SOURCE_REMOVE;
    });
    this._attachTimers.push(id);
  }

  _attachWinStartBtn() {
    if (!this._winStartBtn) return;
    const dashContainer = this._findActorByName(Main.uiGroup, 'dashtodockDashContainer');
    if (!dashContainer) return;
    if (this._winStartBtn.get_parent() === dashContainer) return;

    try {
      const oldParent = this._winStartBtn.get_parent();
      if (oldParent) oldParent.remove_child(this._winStartBtn);
      if (this._dashContainer && this._dashDestroyId) {
        try { this._dashContainer.disconnect(this._dashDestroyId); } catch {}
      }
      this._dashContainer = dashContainer;
      dashContainer.insert_child_at_index(this._winStartBtn, 0);
      this._dashDestroyId = dashContainer.connect('destroy', () => {
        this._dashContainer = null;
        this._dashDestroyId = null;
        // Re-create & attach after ubuntu-dock rebuilds its container
        const meta = this._readMeta();
        if (meta && this._usesDockButton(meta.eraId)) {
          this._winStartBtn = null;
          const rebuildId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 400, () => {
            this._attachTimers = this._attachTimers.filter((t) => t !== rebuildId);
            if (!this._winStartBtn) this._buildWinBottomStart(this._readMeta());
            return GLib.SOURCE_REMOVE;
          });
          this._attachTimers.push(rebuildId);
        }
      });
    } catch (e) {
      logError(e, 'TeOS Start button attach error');
    }
  }

  _buildWinBottomStart(meta) {
    const era = meta.eraId || 'win-classic';
    const isClassic = era === 'win-classic' || era === 'serenity-os';
    const isAero = era === 'win-aero';
    const pride = era.startsWith('pride-');
    const iconInfo = !pride && era !== 'serenity-os' ? this._resolveDockIcon(meta) : null;
    const isMacOrIos = ['osx-mavericks', 'osx-yosemite', 'ios-7', 'ios-26'].includes(era);

    const btnW = iconInfo ? iconInfo.w : (isClassic ? 88 : 44);
    const btnH = iconInfo ? iconInfo.h : 38;
    const label = (pride || iconInfo) ? '' : isClassic ? '⊞ Start' : (isAero ? '❖' : '⊞');
    const bg = iconInfo
      ? (iconInfo.iconW === 0
          ? \`background-image: url("file://\${iconInfo.path}"); background-size: contain; background-repeat: no-repeat; background-position: center; \${iconInfo.extraStyle}\`
          : iconInfo.extraStyle)
      : pride
        ? 'background-color: rgba(128,128,128,0.25); color: inherit; border-radius: 12px;'
        : isClassic
          ? 'background-color: #d4d0c8; color: #000000; border-top: 2px solid #fff; border-left: 2px solid #fff; border-right: 2px solid #404040; border-bottom: 2px solid #404040; border-radius: 0px;'
          : isAero
            ? 'background-gradient-direction: vertical; background-gradient-start: #58b8ff; background-gradient-end: #0a4f96; color: #ffffff; border: 2px solid rgba(255,255,255,0.85); border-radius: 999px; box-shadow: 0 0 12px rgba(56,189,248,0.75);'
            : era === 'win-fluent' && meta.layout === 'fluent'
              ? \`background-color: \${meta.accentColor || '#0067c0'}; color: #ffffff; border-radius: 8px;\`
              : \`background-color: \${meta.accentColor || 'rgba(0, 120, 215, 0.94)'}; color: #ffffff; border-radius: 0px;\`;

    this._winStartBtn = new St.Button({
      label,
      reactive: true,
      can_focus: true,
      track_hover: true,
      x_expand: false,
      y_expand: false,
      y_align: Clutter.ActorAlign.CENTER,
      width: btnW,
      height: btnH,
      style: bg + ' margin-left: 6px; margin-right: 8px; padding: 0px; font-weight: 800; font-size: ' + (isClassic ? '14px' : '18px') + ';'
    });

    if (iconInfo && iconInfo.iconW > 0) {
      const iconActor = new St.Widget({
        width: iconInfo.iconW,
        height: iconInfo.iconH,
        reactive: false,
        style: \`background-image: url("file://\${iconInfo.path}"); background-size: contain; background-repeat: no-repeat; background-position: center;\`
      });
      this._winStartBtn.set_child(iconActor);
      this._winStartBtn.set_accessible_name(iconInfo.label);
    } else if (iconInfo) {
      this._winStartBtn.set_accessible_name(iconInfo.label);
    } else if (pride) {
      const grid = new St.BoxLayout({vertical: true, style: 'spacing: 3px;'});
      for (let y = 0; y < 3; y++) {
        const row = new St.BoxLayout({style: 'spacing: 3px;'});
        for (let x = 0; x < 3; x++) {
          row.add_child(new St.Widget({width: 7, height: 7,
            style: 'border-radius: 2px; background-color: ' +
              (x === 1 && y === 1 ? '#ff8528' : (meta.dark === false ? '#34343b' : '#f5f5f7')) + ';'}));
        }
        grid.add_child(row);
      }
      this._winStartBtn.set_child(grid);
      this._winStartBtn.set_accessible_name('Launchpad');
    }

    this._winStartBtn.connect('clicked', () => {
      this._toggleStartMenu('bottom');
    });
    this._winStartBtn.connect('button-press-event', () => {
      if (pride || isMacOrIos) return Clutter.EVENT_PROPAGATE;
      this._toggleStartMenu('bottom');
      return Clutter.EVENT_STOP;
    });
    this._winStartBtn.connect('touch-event', (_a, ev) => {
      if (pride || isMacOrIos) return Clutter.EVENT_PROPAGATE;
      if (ev.type() === Clutter.EventType.TOUCH_END) {
        this._toggleStartMenu('bottom');
        return Clutter.EVENT_STOP;
      }
      return Clutter.EVENT_PROPAGATE;
    });

    this._attachWinStartBtn();
    this._scheduleAttach(300);
    this._scheduleAttach(1000);
  }

  _buildPixelDesktopWidget() {
    const monitor = Main.layoutManager.primaryMonitor;
    const box = new St.BoxLayout({
      vertical: true,
      x: monitor.x + Math.max(48, monitor.width - 360),
      y: monitor.y + 84,
      style: 'background-color: rgba(232, 243, 250, 0.92); color: #164663; border-radius: 42px; padding: 26px 32px; box-shadow: 0 12px 32px rgba(15, 40, 60, 0.16);'
    });
    const timeLbl = new St.Label({ text: '12:00', style: 'font-size: 54px; font-weight: 800; color: #164663;' });
    const dateLbl = new St.Label({ text: 'TeOS 1.0 · Pixel Tablet', style: 'font-size: 15px; font-weight: 600; color: #366582; margin-top: 4px;' });
    box.add_child(timeLbl);
    box.add_child(dateLbl);

    const updateTime = () => {
      const now = GLib.DateTime.new_now_local();
      if (now) {
        timeLbl.set_text(now.format('%H:%M'));
        dateLbl.set_text(now.format('%a, %d %b · TeOS 1.0'));
      }
      return GLib.SOURCE_CONTINUE;
    };
    updateTime();
    this._clockTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 15, updateTime);

    this._pixelWidget = box;
    Main.layoutManager._backgroundGroup.add_child(this._pixelWidget);
  }

  _applyChrome() {
    this._clearChrome();
    const meta = this._readMeta();
    const era = meta.eraId || 'ios-26';

    try {
      if (Main.panel.statusArea.activities) Main.panel.statusArea.activities.hide();
    } catch {}

    if (era === 'osx-mavericks' || era === 'osx-yosemite' || era === 'macos-9') {
      this._buildMacMenuBar();
    }
    if (this._usesDockButton(era)) {
      this._buildWinBottomStart(meta);
    } else if (era === 'md3') {
      this._buildPixelDesktopWidget();
    }
  }

  _clearLivePride() {
    for (const a of this._liveActors || []) a.destroy();
    this._liveActors = [];
    this._liveSignature = '';
  }
  _updateLivePride() {
    let cfg;
    try { const [ok,bytes]=GLib.file_get_contents(GLib.build_filenamev([this._baseDir,'live-pride.json'])); if(ok) cfg=JSON.parse(new TextDecoder().decode(bytes)); } catch {}
    const id=String(cfg?.id||'').replace(/^pride-/,'');
    if(!/^[a-z0-9-]+$/.test(id)||id==='off'||!Main.layoutManager._backgroundGroup){this._clearLivePride();return;}
    const mode=cfg.mode==='light'?'light':'dark';
    const fileName=id+'-'+mode+'.svg';
    const armPath=GLib.build_filenamev([GLib.get_home_dir(),'.local','share','teos','live',fileName]);
    const pcPath=GLib.build_filenamev([GLib.get_home_dir(),'TeOS-PC','beta2-pc-r2','electron','shell2','assets','live',fileName]);
    const path=GLib.file_test(armPath,GLib.FileTest.EXISTS)?armPath:pcPath;
    if(!GLib.file_test(path,GLib.FileTest.EXISTS)){this._clearLivePride();return;}
    const monitors=Main.layoutManager.monitors;
    const sig=JSON.stringify([path,monitors.map(m=>[m.x,m.y,m.width,m.height])]);
    if(sig!==this._liveSignature){
      this._clearLivePride();this._liveSignature=sig;
      for(const m of monitors){
        const a=new St.Widget({x:m.x,y:m.y,width:m.width,height:m.height,reactive:false,clip_to_allocation:true});
        const layer=new St.Widget({x:-m.width*.12,y:-m.height*.12,width:m.width*1.24,height:m.height*1.24,reactive:false,style:\`background-image:url("\${path}");background-size:cover;\`});
        a.add_child(layer);Main.layoutManager._backgroundGroup.add_child(a);this._liveActors.push(a);
      }
    }
    if(Main.sessionMode.isLocked||monitors.some(m=>m.inFullscreen)||!St.Settings.get().enable_animations||cfg.speed===0)return;
    const t=GLib.get_monotonic_time()/1000000*(Number(cfg.speed)||40)/100;
    for(const a of this._liveActors){const layer=a.get_first_child();layer.ease({translation_x:a.width*.065*Math.sin(t*.23),translation_y:a.height*.065*Math.cos(t*.19),duration:1000,mode:Clutter.AnimationMode.LINEAR});}
  }
  disable() {
    if(this._liveTick) GLib.source_remove(this._liveTick);
    this._liveTick=0;
    this._clearLivePride();
    if (this._mon && this._monId) {
      this._mon.disconnect(this._monId);
      this._mon.cancel();
    }
    this._mon = null;
    if (this._monitorsChangedId) {
      try { Main.layoutManager.disconnect(this._monitorsChangedId); } catch {}
      this._monitorsChangedId = null;
    }
    this._clearChrome();
  }
}
`;
  fs.writeFileSync(path.join(dir, 'extension.js'), js, 'utf8');
  return dir;
}

module.exports = {
  BLUR_UUID,
  CHROME_UUID,
  writeBlurGlassExtension,
  writeDesktopChromeExtension
};
