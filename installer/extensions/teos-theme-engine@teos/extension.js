import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

const METRO_COLORS = ['#2D89EF', '#B91D47', '#00A300', '#603CBA', '#8CBF26', '#0063B1', '#9F00A7', '#00B7E5', '#0082C8', '#DA532C', '#1E7145', '#2D3A4B', '#E87300'];

export default class TeosThemeEngineExtension extends Extension {
  enable() {
    this._baseDir = GLib.build_filenamev([GLib.get_home_dir(), '.local', 'share', 'teos']);
    this._cssPath = GLib.build_filenamev([this._baseDir, 'active-shell-theme.css']);
    this._metaPath = GLib.build_filenamev([this._baseDir, 'active-era.json']);
    this._triggerPath = GLib.build_filenamev([this._baseDir, 'toggle-start.trigger']);
    this._cssFile = Gio.File.new_for_path(this._cssPath);
    this._metaFile = Gio.File.new_for_path(this._metaPath);
    this._triggerFile = Gio.File.new_for_path(this._triggerPath);
    this._overlay = null;
    this._grab = null;
    this._lastAnchor = 'top';

    this._createStartButton();
    this._applyTheme();
    this._refreshMeta();

    globalThis.__teosToggleStart = (anchor) => this._toggleLauncher(anchor || 'top');
    this._keyCapture = global.stage.connect('captured-event', (_a,e) => {
      if (this._overlay && e.type() === Clutter.EventType.KEY_PRESS && e.get_key_symbol() === Clutter.KEY_Escape) { this._closeLauncher(); return Clutter.EVENT_STOP; }
      return Clutter.EVENT_PROPAGATE;
    });
    this._superSignal = global.display.connect('overlay-key', () => {
      if (!String(this._readMeta().eraId || '').startsWith('pride-')) return;
      Main.overview.hide(); this._toggleLauncher('bottom');
    });

    try {
      this._ifaceSettings = new Gio.Settings({ schema_id: 'org.gnome.desktop.interface' });
      this._colorSchemeId = this._ifaceSettings.connect('changed::color-scheme', () => {
        this._syncGtkForColorScheme();
      });
    } catch (e) {
      logError(e, 'TeOS color-scheme watcher error');
    }

    try {
      this._cssMonitor = this._cssFile.monitor_file(Gio.FileMonitorFlags.NONE, null);
      this._cssMonitorId = this._cssMonitor.connect('changed', (_m, _f, _o, ev) => {
        if (ev === Gio.FileMonitorEvent.CHANGES_DONE_HINT || ev === Gio.FileMonitorEvent.CREATED || ev === Gio.FileMonitorEvent.CHANGED) {
          this._applyTheme();
        }
      });
      this._metaMonitor = this._metaFile.monitor_file(Gio.FileMonitorFlags.NONE, null);
      this._metaMonitorId = this._metaMonitor.connect('changed', (_m, _f, _o, ev) => {
        if (ev === Gio.FileMonitorEvent.CHANGES_DONE_HINT || ev === Gio.FileMonitorEvent.CREATED || ev === Gio.FileMonitorEvent.CHANGED) {
          this._refreshMeta();
        }
      });
      this._triggerMonitor = this._triggerFile.monitor_file(Gio.FileMonitorFlags.NONE, null);
      this._triggerMonitorId = this._triggerMonitor.connect('changed', (_m, _f, _o, ev) => {
        if (ev === Gio.FileMonitorEvent.CHANGES_DONE_HINT || ev === Gio.FileMonitorEvent.CREATED || ev === Gio.FileMonitorEvent.CHANGED) {
          let anchor = 'bottom';
          try {
            const [ok, bytes] = GLib.file_get_contents(this._triggerPath);
            if (ok) anchor = JSON.parse(new TextDecoder().decode(bytes)).anchor || 'bottom';
          } catch {}
          this._toggleLauncher(anchor);
        }
      });
    } catch (e) {
      logError(e, 'TeOS Theme Engine monitor error');
    }
  }

  _syncGtkForColorScheme() {
    try {
      const scheme = this._ifaceSettings ? this._ifaceSettings.get_string('color-scheme') : 'default';
      const isDark = scheme === 'prefer-dark';
      for (const ver of ['gtk-3.0', 'gtk-4.0']) {
        const srcPath = GLib.build_filenamev([this._baseDir, 'active-' + ver + (isDark ? '-dark.css' : '-light.css')]);
        if (!GLib.file_test(srcPath, GLib.FileTest.EXISTS)) continue;
        const [ok, bytes] = GLib.file_get_contents(srcPath);
        if (!ok) continue;
        const css = new TextDecoder().decode(bytes);
        const dir = GLib.build_filenamev([GLib.get_home_dir(), '.config', ver]);
        GLib.mkdir_with_parents(dir, 0o755);
        GLib.file_set_contents(GLib.build_filenamev([dir, 'gtk.css']), css);
      }
    } catch (e) {
      logError(e, 'TeOS GTK color-scheme sync error');
    }
  }

  _readMeta() {
    try {
      const [ok, bytes] = GLib.file_get_contents(this._metaPath);
      if (ok) return JSON.parse(new TextDecoder().decode(bytes));
    } catch {}
    return { eraId: 'ios-26', btn: '✦ Launchpad', title: 'Launchpad', subtitle: 'iOS 26 · Liquid Glass', layout: 'launchpad', banner: 'TeOS 1.0' };
  }

  _createStartButton() {
    this._indicator = new PanelMenu.Button(0.0, 'TeOS Start Menu', true);
    this._btnLabel = new St.Label({
      text: '✦ TeOS',
      y_align: Clutter.ActorAlign.CENTER,
      style_class: 'teos-start-btn'
    });
    this._indicator.add_child(this._btnLabel);
    this._indicator.connect('button-press-event', () => {
      this._toggleLauncher();
      return Clutter.EVENT_STOP;
    });
    this._indicator.connect('touch-event', (_actor, event) => {
      if (event.type() === Clutter.EventType.TOUCH_END) {
        this._toggleLauncher();
        return Clutter.EVENT_STOP;
      }
      return Clutter.EVENT_PROPAGATE;
    });
    Main.panel.addToStatusArea('teos-start-menu', this._indicator, 0, 'left');
  }

  _refreshMeta() {
    const meta = this._readMeta();
    if (this._btnLabel) this._btnLabel.set_text(meta.btn || '✦ TeOS');
    if (this._indicator) {
      if (meta.hideTopStart || String(meta.eraId || '').startsWith('pride-')) this._indicator.hide();
      else this._indicator.show();
    }
    if (this._overlay) {
      this._closeLauncher();
      this._openLauncher(this._lastAnchor || 'top');
    }
  }

  _toggleLauncher(anchor = 'top') {
    this._lastAnchor = anchor;
    if (this._overlay) this._closeLauncher();
    else this._openLauncher(anchor);
  }

  _closeLauncher() {
    try { Main.keyboard.close(); } catch {}
    if (this._grab) {
      try { Main.popModal(this._grab); } catch {}
      this._grab = null;
    }
    if (this._overlay) {
      if (this._overlay.get_parent()) {
        Main.layoutManager.removeChrome(this._overlay);
      }
      this._overlay.destroy();
      this._overlay = null;
    }
  }

  _getAllApps(query = '') {
    const q = (query || '').trim().toLowerCase();
    const appSys = Shell.AppSystem.get_default();
    const list = [];
    for (const info of appSys.get_installed()) {
      try {
        if (!info.should_show()) continue;
        const name = info.get_name() || '';
        const desc = info.get_description() || '';
        if (q && !name.toLowerCase().includes(q) && !desc.toLowerCase().includes(q)) continue;
        const shellApp = appSys.lookup_app(info.get_id());
        list.push({ info, shellApp, name });
      } catch {}
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  _makeAppIcon(entry, size) {
    try {
      if (entry.shellApp && typeof entry.shellApp.create_icon_texture === 'function') {
        return entry.shellApp.create_icon_texture(size);
      }
      const gicon = entry.info && typeof entry.info.get_icon === 'function' ? entry.info.get_icon() : null;
      if (gicon) return new St.Icon({ gicon, icon_size: size });
    } catch {}
    return new St.Icon({ icon_name: 'application-x-executable', icon_size: size });
  }

  _activateEntry(entry) {
    this._closeLauncher();
    try {
      if (entry.shellApp) entry.shellApp.activate();
      else if (entry.info) entry.info.launch([], null);
    } catch (e) {
      logError(e, 'TeOS launch app error');
    }
  }

  _enableTouchScroll(scrollView, horizontal = false) {
    let active = false;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startVal = 0;

    scrollView.set_reactive(true);
    scrollView.connect('captured-event', (_actor, event) => {
      const type = event.type();
      if (type === Clutter.EventType.SCROLL) {
        const adj = horizontal ? (scrollView.hadjustment ?? scrollView.hscroll?.adjustment) : (scrollView.vadjustment ?? scrollView.vscroll?.adjustment);
        if (adj) {
          const dir = event.get_scroll_direction();
          let delta = 0;
          if (dir === Clutter.ScrollDirection.SMOOTH) {
            const [dx, dy] = event.get_scroll_delta();
            delta = horizontal ? (dx || dy) : dy;
          } else if (dir === Clutter.ScrollDirection.UP || dir === Clutter.ScrollDirection.LEFT) delta = -1;
          else if (dir === Clutter.ScrollDirection.DOWN || dir === Clutter.ScrollDirection.RIGHT) delta = 1;
          adj.value = Math.max(adj.lower, Math.min(Math.max(adj.lower, adj.upper - adj.page_size), adj.value + delta * 80));
        }
        return Clutter.EVENT_STOP;
      }
      if (type === Clutter.EventType.BUTTON_PRESS && event.get_button() !== 1) return Clutter.EVENT_PROPAGATE;
      if (type === Clutter.EventType.TOUCH_BEGIN || type === Clutter.EventType.BUTTON_PRESS) {
        const [x, y] = event.get_coords();
        const adj = horizontal ? (scrollView.hadjustment ?? scrollView.hscroll?.adjustment) : (scrollView.vadjustment ?? scrollView.vscroll?.adjustment);
        active = true;
        dragging = false;
        startX = x;
        startY = y;
        startVal = adj ? adj.value : 0;
        return Clutter.EVENT_PROPAGATE;
      }
      if (active && (type === Clutter.EventType.TOUCH_UPDATE || type === Clutter.EventType.MOTION)) {
        const [x, y] = event.get_coords();
        const delta = horizontal ? (x - startX) : (y - startY);
        if (!dragging && Math.abs(delta) > 10) {
          dragging = true;
        }
        if (dragging) {
          const adj = horizontal ? (scrollView.hadjustment ?? scrollView.hscroll?.adjustment) : (scrollView.vadjustment ?? scrollView.vscroll?.adjustment);
          if (adj) {
            const maxVal = Math.max(0, adj.upper - adj.page_size);
            adj.value = Math.max(0, Math.min(maxVal, startVal - delta));
          }
          return Clutter.EVENT_STOP;
        }
        return Clutter.EVENT_PROPAGATE;
      }
      if (active && (type === Clutter.EventType.TOUCH_END || type === Clutter.EventType.TOUCH_CANCEL || type === Clutter.EventType.BUTTON_RELEASE)) {
        const wasDragging = dragging;
        active = false;
        dragging = false;
        return wasDragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
      }
      return Clutter.EVENT_PROPAGATE;
    });
  }

  _launchById(desktopId) {
    this._closeLauncher();
    const app = Shell.AppSystem.get_default().lookup_app(desktopId);
    if (app) app.activate();
  }

  _openLauncher(anchor = 'top') {
    const meta = this._readMeta();
    const monitor = Main.layoutManager.primaryMonitor;
    const layout = meta.layout || 'launchpad';

    // Full-screen backdrop container
    this._overlay = new St.Widget({
      reactive: true,
      x: monitor.x,
      y: monitor.y + 34,
      width: monitor.width,
      height: monitor.height - 34,
      style_class: 'teos-overlay teos-layout-' + layout + ' teos-era-' + (meta.eraId || 'ios-26'),
      layout_manager: new Clutter.BinLayout()
    });

    this._overlay.connect('scroll-event', () => Clutter.EVENT_STOP);
    // Click on empty backdrop closes launcher
    this._overlay.connect('button-press-event', (_a, ev) => {
      if (ev.get_source() === this._overlay) {
        this._closeLauncher();
        return Clutter.EVENT_STOP;
      }
      return Clutter.EVENT_PROPAGATE;
    });

    this._overlay.connect('key-press-event', (_a, ev) => {
      if (ev.get_key_symbol() === Clutter.KEY_Escape) {
        this._closeLauncher();
        return Clutter.EVENT_STOP;
      }
      return Clutter.EVENT_PROPAGATE;
    });

    // Anchor popup-style menus right next to whichever Start button was tapped (top bar or bottom taskbar)
    let xAlign = (anchor === 'bottom' && layout === 'fluent') ? Clutter.ActorAlign.CENTER : Clutter.ActorAlign.START;
    let yAlign = anchor === 'bottom' ? Clutter.ActorAlign.END : Clutter.ActorAlign.START;
    if (layout === 'macos9') {
      xAlign = Clutter.ActorAlign.START;
      yAlign = Clutter.ActorAlign.START;
    }
    let cardW = Math.min(Math.round(monitor.width * 0.88), 1080);
    let cardH = Math.min(Math.round((monitor.height - 34) * 0.86), 760);

    if (layout === 'classic') {
      cardW = Math.min(430, Math.round(monitor.width * 0.84));
      cardH = Math.min(600, Math.round((monitor.height - 34) * 0.82));
    } else if (layout === 'macos9') {
      cardW = Math.min(350, Math.round(monitor.width * 0.75));
      cardH = Math.min(580, Math.round((monitor.height - 34) * 0.80));
    } else if (layout === 'aero') {
      cardW = Math.min(600, Math.round(monitor.width * 0.90));
      cardH = Math.min(620, Math.round((monitor.height - 34) * 0.84));
    } else if (layout === 'win10') {
      cardW = Math.min(760, Math.round(monitor.width * 0.92));
      cardH = Math.min(640, Math.round((monitor.height - 34) * 0.84));
    } else if (layout === 'fluent') {
      cardW = Math.min(660, Math.round(monitor.width * 0.90));
      cardH = Math.min(620, Math.round((monitor.height - 34) * 0.82));
    } else if (layout === 'metro' || layout === 'launchpad' || layout === 'pixel') {
      xAlign = Clutter.ActorAlign.FILL;
      yAlign = Clutter.ActorAlign.FILL;
      cardW = monitor.width;
      cardH = monitor.height - 34;
    }

    const pride = String(meta.eraId || '').startsWith('pride-');
    if (pride) {
      xAlign = Clutter.ActorAlign.CENTER;
      yAlign = Clutter.ActorAlign.CENTER;
      cardW = Math.min(920, Math.round(monitor.width * 0.85));
      cardH = Math.min(680, Math.round(monitor.height * 0.78));
    }
    const card = new St.BoxLayout({
      vertical: true,
      reactive: true,
      clip_to_allocation: true,
      x_align: xAlign,
      y_align: yAlign,
      width: cardW,
      height: cardH,
      style_class: 'teos-launcher-card teos-card-' + layout + (pride ? ' teos-pride-card' : '')
    });
    if (pride) {
      card.set_style('background-color: transparent; border: none; box-shadow: none; margin: 0;');
      this._overlay.set_style('background-color: rgba(12,16,24,0.52);');
    }
    if (!pride && Number(meta.blurRadius || 0) > 0 && Shell.BlurEffect && Shell.BlurEffectMode?.BACKGROUND !== undefined) {
      try {
        card.add_effect_with_name('teos-card-blur', new Shell.BlurEffect({
          radius: Number(meta.blurRadius),
          brightness: meta.dark ? 0.85 : 0.97,
          mode: Shell.BlurEffectMode.BACKGROUND
        }));
      } catch {}
    }

    // Header bar (authentic Windows 8.1 Start header for metro; standard header for other layouts)
    const header = new St.BoxLayout({
      vertical: false,
      style_class: layout === 'metro' ? 'teos-metro-header' : 'teos-launcher-header',
      x_expand: true
    });
    const titleBox = new St.BoxLayout({ vertical: true, x_expand: true, y_align: Clutter.ActorAlign.CENTER });
    if (layout === 'metro') {
      titleBox.add_child(new St.Label({ text: meta.title || 'Start', style_class: 'teos-metro-start-title' }));
    } else {
      titleBox.add_child(new St.Label({ text: meta.title || 'Приложения', style_class: 'teos-launcher-title' }));
      titleBox.add_child(new St.Label({ text: meta.subtitle || 'TeOS 1.0', style_class: 'teos-launcher-sub' }));
    }
    if (!pride) header.add_child(titleBox);
    else titleBox.destroy();

    const searchEntry = new St.Entry({
      hint_text: 'Поиск...',
      can_focus: true,
      y_align: Clutter.ActorAlign.CENTER,
      style_class: 'teos-launcher-search'
    });
    if (pride) {
      header.x_align = Clutter.ActorAlign.CENTER;
      header.set_style('spacing: 12px; padding: 12px; background-color: transparent; border: none;');
      searchEntry.set_style('width: 340px; border-radius: 22px; padding: 10px 18px; border: 1px solid rgba(255,255,255,0.25);');
    }
    header.add_child(searchEntry);

    if (layout === 'metro') {
      const userWrap = new St.BoxLayout({ vertical: false, y_align: Clutter.ActorAlign.CENTER });
      const userTxt = new St.BoxLayout({ vertical: true, y_align: Clutter.ActorAlign.CENTER });
      userTxt.add_child(new St.Label({ text: 'TeOS 1.0', style_class: 'teos-metro-user-name', x_align: Clutter.ActorAlign.END }));
      userTxt.add_child(new St.Label({ text: meta.subtitle || 'ubuntu@teos-m11', style_class: 'teos-metro-user-sub', x_align: Clutter.ActorAlign.END }));
      userWrap.add_child(userTxt);
      userWrap.add_child(new St.Icon({
          icon_name: 'avatar-default-symbolic',
          icon_size: 32,
          style_class: 'teos-metro-avatar'
        }));
      header.add_child(userWrap);
    }

    const closeBtn = new St.Button({ label: '✕', y_align: Clutter.ActorAlign.CENTER, style_class: 'teos-launcher-close' });
    closeBtn.connect('clicked', () => this._closeLauncher());
    if (!pride) header.add_child(closeBtn); else closeBtn.destroy();
    card.add_child(header);

    // Body container (changes structure per era!)
    const bodyRow = new St.BoxLayout({ vertical: false, x_expand: true, y_expand: true, style_class: 'teos-launcher-body' });

    // Classic / Serenity / Mac OS 9 left sidebar banner
    if (layout === 'classic') {
      const sideBanner = new St.BoxLayout({ vertical: true, style_class: 'teos-classic-sidebar', y_expand: true });
      sideBanner.add_child(new St.Label({ text: meta.banner || 'TeOS 1.0', style_class: 'teos-classic-banner-text', y_align: Clutter.ActorAlign.END, y_expand: true }));
      bodyRow.add_child(sideBanner);
    }

    // Scrollable apps area (horizontal swipe for Windows 8 Metro Start, vertical for others)
    const scroll = new St.ScrollView({
      x_expand: true,
      y_expand: true,
      clip_to_allocation: true,
      hscrollbar_policy: layout === 'metro' ? St.PolicyType.AUTOMATIC : St.PolicyType.NEVER,
      vscrollbar_policy: layout === 'metro' ? St.PolicyType.NEVER : St.PolicyType.AUTOMATIC,
      style_class: 'teos-launcher-scroll'
    });
    const appsBox = new St.BoxLayout({
      vertical: layout !== 'metro',
      x_expand: true,
      y_expand: layout === 'metro',
      style_class: layout === 'metro' ? 'teos-metro-groups-row' : 'teos-apps-container'
    });
    scroll.set_child(appsBox);
    this._enableTouchScroll(scroll, layout === 'metro');
    bodyRow.add_child(scroll);

    // Windows 10 (Fluent + Metro) right live tiles panel
    let win10TilesBox = null;
    if (layout === 'win10') {
      const tilesScroll = new St.ScrollView({
        width: 440,
        y_expand: true,
        clip_to_allocation: true,
        hscrollbar_policy: St.PolicyType.NEVER,
        vscrollbar_policy: St.PolicyType.AUTOMATIC,
        style_class: 'teos-win10-tiles-scroll'
      });
      win10TilesBox = new St.BoxLayout({ vertical: true, style: 'padding: 12px; spacing: 8px;' });
      tilesScroll.set_child(win10TilesBox);
      this._enableTouchScroll(tilesScroll, false);
      bodyRow.add_child(tilesScroll);
    }

    // Aero right glass column (Files, Control Center, Settings, Terminal)
    if (layout === 'aero') {
      const aeroSide = new St.BoxLayout({ vertical: true, style_class: 'teos-aero-sidebar', y_expand: true });
      const quickItems = [
        ['🎛 Пункт управления TeOS', 'teos-shell.desktop'],
        ['🌐 TeOS Browser', 'teos-browser.desktop'],
        ['📝 TeOS Notepad', 'teos-notepad.desktop'],
        ['📁 Файлы', 'org.gnome.Nautilus.desktop'],
        ['⚙️ Настройки системы', 'org.gnome.Settings.desktop'],
        ['⌨️ Консоль', 'org.gnome.Console.desktop']
      ];
      for (const [lbl, id] of quickItems) {
        const b = new St.Button({ label: lbl, style_class: 'teos-aero-side-btn', x_expand: true });
        b.connect('clicked', () => this._launchById(id));
        aeroSide.add_child(b);
      }
      bodyRow.add_child(aeroSide);
    }

    card.add_child(bodyRow);

    // Footer bar with quick system actions
    const footer = new St.BoxLayout({ vertical: false, style_class: 'teos-launcher-footer', x_expand: true });
    const f1 = (() => { const row = new St.BoxLayout({ style: 'spacing: 8px;' }); row.add_child(new St.Icon({ icon_name: 'preferences-system-symbolic', icon_size: 16 })); row.add_child(new St.Label({ text: 'Пункт управления TeOS', y_align: Clutter.ActorAlign.CENTER })); return new St.Button({ style_class: 'teos-footer-btn', child: row }); })();
    f1.connect('clicked', () => this._launchById('teos-shell.desktop'));
    const f2 = (() => { const row = new St.BoxLayout({ style: 'spacing: 8px;' }); row.add_child(new St.Icon({ icon_name: 'folder-symbolic', icon_size: 16 })); row.add_child(new St.Label({ text: 'Файлы', y_align: Clutter.ActorAlign.CENTER })); return new St.Button({ style_class: 'teos-footer-btn', child: row }); })();
    f2.connect('clicked', () => this._launchById('org.gnome.Nautilus.desktop'));
    const f3 = (() => { const row = new St.BoxLayout({ style: 'spacing: 8px;' }); row.add_child(new St.Icon({ icon_name: 'emblem-system-symbolic', icon_size: 16 })); row.add_child(new St.Label({ text: 'Настройки', y_align: Clutter.ActorAlign.CENTER })); return new St.Button({ style_class: 'teos-footer-btn', child: row }); })();
    f3.connect('clicked', () => this._launchById('org.gnome.Settings.desktop'));
    footer.add_child(f1);
    footer.add_child(f2);
    footer.add_child(f3);
    if (!pride) card.add_child(footer);
    else footer.destroy();

    const renderApps = (query = '') => {
      appsBox.destroy_all_children();
      const apps = this._getAllApps(query);
      if (layout === 'metro') {
        const GAP = 8;
        const S = 64;     // Small 1x1
        const M = 136;    // Medium 2x2 (64*2 + 8)
        const W = 280;    // Wide 4x2 (136*2 + 8)
        const L = 280;    // Large 4x4

        let colorIdx = 0;
        const makeTile = (entry, w, h, iconSz, showLabel) => {
          const color = METRO_COLORS[colorIdx++ % METRO_COLORS.length];
          const tile = new St.Button({
            style_class: 'teos-metro-tile-base',
            width: w,
            height: h,
            style: 'background-color: ' + color + ';'
          });
          const box = new St.BoxLayout({ vertical: true, x_expand: true, y_expand: true });
          const iconWrap = new St.Bin({
            x_expand: true,
            y_expand: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
            child: this._makeAppIcon(entry, iconSz)
          });
          box.add_child(iconWrap);
          if (showLabel) {
            box.add_child(new St.Label({
              text: entry.name,
              x_align: Clutter.ActorAlign.START,
              style_class: 'teos-metro-tile-caption'
            }));
          }
          tile.set_child(box);
          tile.connect('clicked', () => this._activateEntry(entry));
          return tile;
        };

        let idx = 0;
        const nextApp = () => (idx < apps.length ? apps[idx++] : null);
        const makePair = (w1, w2, h, iconSz, lbl) => {
          const row = new St.BoxLayout({ vertical: false, style: 'spacing: ' + GAP + 'px;' });
          const a = nextApp();
          if (a) row.add_child(makeTile(a, w1, h, iconSz, lbl));
          const b = nextApp();
          if (b) row.add_child(makeTile(b, w2, h, iconSz, lbl));
          return row;
        };

        const groupNames = ['essential', 'internet', 'apps', 'more'];
        let gIdx = 0;
        while (idx < apps.length) {
          const gName = groupNames[gIdx] || ('group ' + (gIdx + 1));
          const groupBox = new St.BoxLayout({ vertical: true });
          groupBox.add_child(new St.Label({ text: gName, style_class: 'teos-metro-group-title' }));
          const colsRow = new St.BoxLayout({ vertical: false, style: 'spacing: ' + GAP + 'px;' });

          if (gIdx === 0) {
            // Column 1: [Medium + 2x2 Small], [Wide], [Medium + Medium]
            const col1 = new St.BoxLayout({ vertical: true, style: 'spacing: ' + GAP + 'px;' });
            const r1 = new St.BoxLayout({ vertical: false, style: 'spacing: ' + GAP + 'px;' });
            const a0 = nextApp();
            if (a0) r1.add_child(makeTile(a0, M, M, 48, true));
            const smallGrid = new St.BoxLayout({ vertical: true, style: 'spacing: ' + GAP + 'px;' });
            smallGrid.add_child(makePair(S, S, S, 28, false));
            smallGrid.add_child(makePair(S, S, S, 28, false));
            r1.add_child(smallGrid);
            col1.add_child(r1);
            const w1 = nextApp();
            if (w1) col1.add_child(makeTile(w1, W, M, 48, true));
            if (idx < apps.length) col1.add_child(makePair(M, M, M, 44, true));
            colsRow.add_child(col1);

            // Column 2: [Wide], [Large 280x280]
            if (idx < apps.length) {
              const col2 = new St.BoxLayout({ vertical: true, style: 'spacing: ' + GAP + 'px;' });
              const w2 = nextApp();
              if (w2) col2.add_child(makeTile(w2, W, M, 48, true));
              const lg = nextApp();
              if (lg) col2.add_child(makeTile(lg, L, L, 76, true));
              colsRow.add_child(col2);
            }

            // Column 3: [Medium + Medium], [Wide], [Medium + Medium]
            if (idx < apps.length) {
              const col3 = new St.BoxLayout({ vertical: true, style: 'spacing: ' + GAP + 'px;' });
              col3.add_child(makePair(M, M, M, 44, true));
              const w3 = nextApp();
              if (w3) col3.add_child(makeTile(w3, W, M, 48, true));
              if (idx < apps.length) col3.add_child(makePair(M, M, M, 44, true));
              colsRow.add_child(col3);
            }
          } else {
            // Subsequent groups (internet, apps, ...): [Wide], [Wide], [Medium + Medium]
            const col = new St.BoxLayout({ vertical: true, style: 'spacing: ' + GAP + 'px;' });
            const wA = nextApp();
            if (wA) col.add_child(makeTile(wA, W, M, 48, true));
            const wB = nextApp();
            if (wB) col.add_child(makeTile(wB, W, M, 48, true));
            if (idx < apps.length) col.add_child(makePair(M, M, M, 44, true));
            colsRow.add_child(col);

            if (idx < apps.length) {
              const colB = new St.BoxLayout({ vertical: true, style: 'spacing: ' + GAP + 'px;' });
              colB.add_child(makePair(M, M, M, 44, true));
              const wC = nextApp();
              if (wC) colB.add_child(makeTile(wC, W, M, 48, true));
              if (idx < apps.length) colB.add_child(makePair(M, M, M, 44, true));
              colsRow.add_child(colB);
            }
          }

          groupBox.add_child(colsRow);
          appsBox.add_child(groupBox);
          gIdx++;
        }
      } else if (layout === 'classic' || layout === 'aero' || layout === 'macos9' || layout === 'win10') {
        for (const entry of apps) {
          const btn = new St.Button({ style_class: 'teos-list-row', x_expand: true });
          const row = new St.BoxLayout({ vertical: false, x_expand: true });
          row.add_child(this._makeAppIcon(entry, 24));
          row.add_child(new St.Label({ text: '  ' + entry.name, y_align: Clutter.ActorAlign.CENTER, style_class: 'teos-list-label' }));
          btn.set_child(row);
          btn.connect('clicked', () => this._activateEntry(entry));
          appsBox.add_child(btn);
        }
        if (layout === 'win10' && win10TilesBox) {
          win10TilesBox.destroy_all_children();
          const tileApps = apps.slice(0, 12);
          win10TilesBox.add_child(new St.Label({ text: 'Life at a glance', style: 'color: rgba(255,255,255,0.75); font-size: 13px; margin-bottom: 4px;' }));
          for (let i = 0; i < tileApps.length; i += 3) {
            const r = new St.BoxLayout({ vertical: false, style: 'spacing: 6px;' });
            tileApps.slice(i, i + 3).forEach((entry, k) => {
              const isWide = (i === 0 && k === 0) || (i === 6 && k === 0);
              const w = isWide ? 226 : 110;
              const color = METRO_COLORS[(i + k) % METRO_COLORS.length];
              const tile = new St.Button({
                style_class: 'teos-metro-tile-base',
                width: w,
                height: 104,
                style: 'background-color: ' + color + ';'
              });
              const box = new St.BoxLayout({ vertical: true, x_expand: true, y_expand: true });
              box.add_child(new St.Bin({ x_expand: true, y_expand: true, x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER, child: this._makeAppIcon(entry, 38) }));
              box.add_child(new St.Label({ text: entry.name, x_align: Clutter.ActorAlign.START, style_class: 'teos-metro-tile-caption' }));
              tile.set_child(box);
              tile.connect('clicked', () => this._activateEntry(entry));
              r.add_child(tile);
            });
            win10TilesBox.add_child(r);
          }
        }
      } else {
        const cols = layout === 'fluent' ? 5 : (monitor.width > 1200 ? 6 : 5);
        for (let i = 0; i < apps.length; i += cols) {
          const row = new St.BoxLayout({ vertical: false, x_align: Clutter.ActorAlign.CENTER });
          apps.slice(i, i + cols).forEach((entry) => {
            const tile = new St.Button({ style_class: layout === 'pixel' ? 'teos-grid-tile teos-pixel-tile' : 'teos-grid-tile' });
            const inner = new St.BoxLayout({ vertical: true, x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER });
            if (pride) {
              tile.set_style('background-color: transparent; border: none; box-shadow: none; padding: 8px; width: 104px; height: 108px; border-radius: 18px;');
              inner.set_style('spacing: 8px;');
            }
            inner.add_child(this._makeAppIcon(entry, pride ? 64 : 52));
            inner.add_child(new St.Label({ text: entry.name, x_align: Clutter.ActorAlign.CENTER, style_class: 'teos-tile-label' }));
            tile.set_child(inner);
            tile.connect('clicked', () => this._activateEntry(entry));
            row.add_child(tile);
          });
          appsBox.add_child(row);
        }
      }
    };

    renderApps('');
    searchEntry.clutter_text.connect('text-changed', () => {
      renderApps(searchEntry.get_text());
    });

    const openOsk = () => {
      try {
        global.stage.set_key_focus(searchEntry.clutter_text);
        if (Main.layoutManager.keyboardBox && this._overlay && this._overlay.get_parent() === Main.uiGroup) {
          Main.uiGroup.set_child_above_sibling(Main.layoutManager.keyboardBox, this._overlay);
        }
        // PC: use physical keyboard; retain explicit accessibility toggle.
      } catch (e) {
        logError(e, 'TeOS OSK open error');
      }
    };

    searchEntry.connect('button-press-event', () => {
      openOsk();
      return Clutter.EVENT_PROPAGATE;
    });
    searchEntry.connect('touch-event', (_a, ev) => {
      if (ev.type() === Clutter.EventType.TOUCH_END) openOsk();
      return Clutter.EVENT_PROPAGATE;
    });

    this._overlay.add_child(card);
    if (pride && St.Settings.get().enable_animations) {
      card.opacity = 0;
      card.ease({ opacity: 255, duration: 180, mode: Clutter.AnimationMode.EASE_OUT_QUAD });
    }
    Main.layoutManager.addChrome(this._overlay);
    this._overlay.set_can_focus(true);
    global.stage.set_key_focus(this._overlay);
    if (pride) {
      // Keep the existing dock above the full-screen backdrop.
      const find = (a) => {
        if (a.name === 'dashtodockDashContainer') return a;
        for (const c of a.get_children()) { const hit = find(c); if (hit) return hit; }
        return null;
      };
      const dock = find(Main.uiGroup);
      if (dock) {
        let top = dock;
        while (top.get_parent() && top.get_parent() !== Main.uiGroup) top = top.get_parent();
        if (top.get_parent() === Main.uiGroup && top !== this._overlay)
          Main.uiGroup.set_child_above_sibling(top, this._overlay);
      }
    }
    if (Main.layoutManager.keyboardBox && this._overlay.get_parent() === Main.uiGroup) {
      Main.uiGroup.set_child_above_sibling(Main.layoutManager.keyboardBox, this._overlay);
    }
  }

  _applyTheme() {
    try {
      if (GLib.file_test(this._cssPath, GLib.FileTest.EXISTS)) {
        Main.setThemeStylesheet(this._cssPath);
        Main.loadTheme();
      }
    } catch (e) {
      logError(e, 'TeOS Theme Engine apply error');
    }
  }

  disable() {
    if (this._keyCapture) global.stage.disconnect(this._keyCapture);
    if (this._superSignal) global.display.disconnect(this._superSignal);
    delete globalThis.__teosToggleStart;
    this._closeLauncher();
    if (this._triggerMonitor && this._triggerMonitorId) {
      this._triggerMonitor.disconnect(this._triggerMonitorId);
      this._triggerMonitor.cancel();
    }
    this._triggerMonitor = null;
    if (this._ifaceSettings && this._colorSchemeId) {
      this._ifaceSettings.disconnect(this._colorSchemeId);
    }
    this._ifaceSettings = null;
    this._colorSchemeId = null;
    if (this._cssMonitor && this._cssMonitorId) {
      this._cssMonitor.disconnect(this._cssMonitorId);
      this._cssMonitor.cancel();
    }
    if (this._metaMonitor && this._metaMonitorId) {
      this._metaMonitor.disconnect(this._metaMonitorId);
      this._metaMonitor.cancel();
    }
    this._cssMonitor = null;
    this._metaMonitor = null;
    if (this._indicator) {
      this._indicator.destroy();
      this._indicator = null;
    }
    try {
      Main.setThemeStylesheet(null);
      Main.loadTheme();
    } catch (e) {
      logError(e, 'TeOS Theme Engine disable error');
    }
  }
}
