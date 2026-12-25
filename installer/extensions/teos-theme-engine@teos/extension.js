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

  _metroConfigPath() {
    return GLib.build_filenamev([this._baseDir, 'metro-tiles.json']);
  }

  _loadMetroConfig() {
    const empty = { order: [], sizes: {}, colors: {}, hidden: [] };
    try {
      const p = this._metroConfigPath();
      if (!GLib.file_test(p, GLib.FileTest.EXISTS)) return empty;
      const [ok, bytes] = GLib.file_get_contents(p);
      if (!ok) return empty;
      const d = JSON.parse(new TextDecoder().decode(bytes));
      return {
        order: Array.isArray(d.order) ? d.order : [],
        sizes: d.sizes && typeof d.sizes === 'object' ? d.sizes : {},
        colors: d.colors && typeof d.colors === 'object' ? d.colors : {},
        hidden: Array.isArray(d.hidden) ? d.hidden : []
      };
    } catch {
      return empty;
    }
  }

  _saveMetroConfig(cfg) {
    try {
      GLib.mkdir_with_parents(this._baseDir, 0o755);
      GLib.file_set_contents(this._metroConfigPath(), JSON.stringify(cfg, null, 2));
    } catch (e) {
      logError(e, 'TeOS save metro-tiles.json error');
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
        const id = info.get_id() || name;
        const shellApp = appSys.lookup_app(id);
        list.push({ id, info, shellApp, name });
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
    if (this._suppressLaunchUntil && GLib.get_monotonic_time() < this._suppressLaunchUntil) return;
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
    let isTouch = false;
    let activeSlot = null;
    let pressedActor = null;
    let startX = 0;
    let startY = 0;
    let startVal = 0;
    let lastPos = 0;
    let lastTime = 0;
    let velocity = 0;
    let stageCaptureId = 0;
    let suppressClickUntil = 0;

    const getAdj = () => {
      const child = typeof scrollView.get_child === 'function' ? scrollView.get_child() : null;
      if (horizontal) {
        return scrollView.hadjustment
          ?? child?.hadjustment
          ?? scrollView.get_hscroll_bar?.()?.get_adjustment?.()
          ?? null;
      }
      return scrollView.vadjustment
        ?? child?.vadjustment
        ?? scrollView.get_vscroll_bar?.()?.get_adjustment?.()
        ?? null;
    };

    const getSlot = (event) => {
      try {
        const seq = event.get_event_sequence?.();
        if (!seq) return null;
        return typeof seq.get_slot === 'function' ? seq.get_slot() : null;
      } catch {
        return null;
      }
    };

    const isEmulatedPointer = (event) => {
      const flag = Clutter.EventFlags?.FLAG_POINTER_EMULATED;
      if (!flag || typeof event.get_flags !== 'function') return false;
      return Boolean(event.get_flags() & flag);
    };

    const releasePressedButtons = () => {
      let actor = pressedActor;
      while (actor && actor !== scrollView) {
        if (actor instanceof St.Button) {
          try { actor.fake_release?.(); } catch {}
          try { actor.remove_style_pseudo_class?.('active'); } catch {}
        }
        actor = typeof actor.get_parent === 'function' ? actor.get_parent() : null;
      }
      pressedActor = null;
    };

    const detachStage = () => {
      if (stageCaptureId) {
        try { global.stage.disconnect(stageCaptureId); } catch {}
        stageCaptureId = 0;
      }
    };

    const finishGesture = (cancelled = false) => {
      const wasDragging = dragging;
      const v = velocity;
      active = false;
      dragging = false;
      isTouch = false;
      activeSlot = null;
      pressedActor = null;
      velocity = 0;
      detachStage();

      if (wasDragging) {
        const now = GLib.get_monotonic_time();
        suppressClickUntil = now + 300000;
        this._suppressLaunchUntil = now + 300000;
        if (!cancelled && Math.abs(v) > 0.15) {
          const adj = getAdj();
          if (adj) {
            const maxVal = Math.max(adj.lower, adj.upper - adj.page_size);
            const target = Math.round(Math.max(adj.lower, Math.min(maxVal, adj.value - v * 220)));
            try {
              adj.remove_transition?.('value');
              if (typeof adj.ease === 'function') {
                adj.ease({ value: target, duration: 240, mode: Clutter.AnimationMode.EASE_OUT_CUBIC });
              } else {
                adj.value = target;
              }
            } catch {
              adj.value = target;
            }
            scrollView.queue_redraw();
          }
        }
      }
      return wasDragging;
    };

    const handleMove = (event) => {
      const [x, y] = event.get_coords();
      const pos = horizontal ? x : y;
      const delta = horizontal ? (x - startX) : (y - startY);
      const now = GLib.get_monotonic_time();

      if (!dragging && Math.abs(delta) > 8) {
        dragging = true;
        releasePressedButtons();
      }
      if (dragging) {
        const adj = getAdj();
        if (adj) {
          const maxVal = Math.max(adj.lower, adj.upper - adj.page_size);
          adj.value = Math.round(Math.max(adj.lower, Math.min(maxVal, startVal - delta)));
        }
        scrollView.queue_redraw();
        const dtMs = (now - lastTime) / 1000;
        if (dtMs > 0 && dtMs < 150) {
          const instV = (pos - lastPos) / dtMs;
          velocity = velocity * 0.4 + instV * 0.6;
        }
        lastPos = pos;
        lastTime = now;
        return Clutter.EVENT_STOP;
      }
      return Clutter.EVENT_PROPAGATE;
    };

    const onStageEvent = (_actor, event) => {
      if (!active) {
        detachStage();
        return Clutter.EVENT_PROPAGATE;
      }
      const type = event.type();
      if (isTouch) {
        if (type === Clutter.EventType.BUTTON_PRESS || type === Clutter.EventType.MOTION || type === Clutter.EventType.BUTTON_RELEASE) {
          if (isEmulatedPointer(event)) return dragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
        if (type === Clutter.EventType.TOUCH_UPDATE) {
          const slot = getSlot(event);
          if (activeSlot !== null && slot !== null && slot !== activeSlot) return Clutter.EVENT_PROPAGATE;
          return handleMove(event);
        }
        if (type === Clutter.EventType.TOUCH_END || type === Clutter.EventType.TOUCH_CANCEL) {
          const slot = getSlot(event);
          if (activeSlot !== null && slot !== null && slot !== activeSlot) return Clutter.EVENT_PROPAGATE;
          const wasDragging = finishGesture(type === Clutter.EventType.TOUCH_CANCEL);
          return wasDragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
      } else {
        if (type === Clutter.EventType.MOTION) {
          if (isEmulatedPointer(event)) return dragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
          return handleMove(event);
        }
        if (type === Clutter.EventType.BUTTON_RELEASE) {
          if (isEmulatedPointer(event)) return dragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
          const wasDragging = finishGesture(false);
          return wasDragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
      }
      return Clutter.EVENT_PROPAGATE;
    };

    scrollView.set_reactive(true);
    scrollView.connect('destroy', () => {
      detachStage();
      active = false;
      dragging = false;
      pressedActor = null;
    });

    scrollView.connect('captured-event', (_actor, event) => {
      const type = event.type();
      const now = GLib.get_monotonic_time();

      if (type === Clutter.EventType.SCROLL) {
        const adj = getAdj();
        if (adj) {
          try { adj.remove_transition?.('value'); } catch {}
          const dir = event.get_scroll_direction();
          let delta = 0;
          if (dir === Clutter.ScrollDirection.SMOOTH) {
            const [dx, dy] = event.get_scroll_delta();
            delta = horizontal ? (dx || dy) : dy;
          } else if (dir === Clutter.ScrollDirection.UP || dir === Clutter.ScrollDirection.LEFT) delta = -1;
          else if (dir === Clutter.ScrollDirection.DOWN || dir === Clutter.ScrollDirection.RIGHT) delta = 1;
          const maxVal = Math.max(adj.lower, adj.upper - adj.page_size);
          adj.value = Math.round(Math.max(adj.lower, Math.min(maxVal, adj.value + delta * 80)));
          scrollView.queue_redraw();
        }
        return Clutter.EVENT_STOP;
      }

      if (now < suppressClickUntil && (type === Clutter.EventType.BUTTON_RELEASE || type === Clutter.EventType.TOUCH_END)) {
        if (type === Clutter.EventType.BUTTON_RELEASE && isEmulatedPointer(event)) return Clutter.EVENT_STOP;
      }

      if (type === Clutter.EventType.BUTTON_PRESS || type === Clutter.EventType.MOTION || type === Clutter.EventType.BUTTON_RELEASE) {
        if ((isTouch || now < suppressClickUntil) && isEmulatedPointer(event)) {
          return (dragging || now < suppressClickUntil) ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
      }

      if (type === Clutter.EventType.BUTTON_PRESS && event.get_button() !== 1) return Clutter.EVENT_PROPAGATE;

      if (type === Clutter.EventType.TOUCH_BEGIN || type === Clutter.EventType.BUTTON_PRESS) {
        if (active) return Clutter.EVENT_PROPAGATE;
        const [x, y] = event.get_coords();
        const adj = getAdj();
        if (adj) {
          try { adj.remove_transition?.('value'); } catch {}
        }
        active = true;
        dragging = false;
        isTouch = type === Clutter.EventType.TOUCH_BEGIN;
        activeSlot = isTouch ? getSlot(event) : null;
        pressedActor = typeof event.get_source === 'function' ? event.get_source() : null;
        startX = x;
        startY = y;
        lastPos = horizontal ? x : y;
        lastTime = now;
        velocity = 0;
        startVal = adj ? adj.value : 0;
        detachStage();
        stageCaptureId = global.stage.connect('captured-event', onStageEvent);
        return Clutter.EVENT_PROPAGATE;
      }

      return Clutter.EVENT_PROPAGATE;
    });
  }

  _enableMetroHorizontalScroll(viewport, contentBox, thumb, track, card) {
    let active = false;
    let dragging = false;
    let isTouch = false;
    let activeSlot = null;
    let pressedActor = null;
    let startX = 0;
    let startY = 0;
    let startOffset = 0;
    let offset = 0;
    let lastPos = 0;
    let lastTime = 0;
    let velocity = 0;
    let stageCaptureId = 0;
    let inertiaId = 0;
    let idleId = 0;
    let suppressClickUntil = 0;

    const getViewWidth = () => Math.max(1, Math.round(viewport.width || viewport.allocation?.get_width?.() || 1));
    const getContentWidth = () => {
      try {
        const [, natW] = contentBox.get_preferred_width(-1);
        return Math.max(0, Math.ceil(natW || 0));
      } catch {
        return Math.max(0, Math.ceil(contentBox.width || 0));
      }
    };
    const getMaxOffset = () => Math.max(0, getContentWidth() - getViewWidth());

    const updateScrollbar = () => {
      if (!track || !thumb) return;
      const viewW = getViewWidth();
      const contentW = getContentWidth();
      const maxOffset = Math.max(0, contentW - viewW);
      if (maxOffset <= 0) {
        track.hide();
        return;
      }
      track.show();
      const trackW = Math.max(40, Math.round(track.width || (viewW - 96)));
      const thumbW = Math.max(44, Math.min(trackW, Math.round(trackW * (viewW / Math.max(contentW, 1)))));
      const maxThumbX = Math.max(0, trackW - thumbW);
      const thumbX = Math.round((offset / maxOffset) * maxThumbX);
      thumb.set_width(thumbW);
      thumb.set_x(thumbX);
    };

    const redrawAll = () => {
      contentBox.queue_redraw();
      viewport.queue_redraw();
      if (card) card.queue_redraw();
    };

    const setOffset = (next) => {
      const maxOffset = getMaxOffset();
      offset = Math.max(0, Math.min(maxOffset, Math.round(next)));
      contentBox.translation_x = -offset;
      updateScrollbar();
      redrawAll();
    };

    const stopInertia = () => {
      if (inertiaId) {
        try { GLib.source_remove(inertiaId); } catch {}
        inertiaId = 0;
      }
    };

    const detachStage = () => {
      if (stageCaptureId) {
        try { global.stage.disconnect(stageCaptureId); } catch {}
        stageCaptureId = 0;
      }
    };

    const isEmulatedPointer = (event) => {
      const flag = Clutter.EventFlags?.FLAG_POINTER_EMULATED;
      if (!flag || typeof event.get_flags !== 'function') return false;
      return Boolean(event.get_flags() & flag);
    };

    const getSlot = (event) => {
      try {
        const seq = event.get_event_sequence?.();
        if (!seq) return null;
        return typeof seq.get_slot === 'function' ? seq.get_slot() : null;
      } catch {
        return null;
      }
    };

    const releasePressedButtons = () => {
      let actor = pressedActor;
      while (actor && actor !== viewport) {
        if (actor instanceof St.Button) {
          try { actor.fake_release?.(); } catch {}
          try { actor.remove_style_pseudo_class?.('active'); } catch {}
        }
        actor = typeof actor.get_parent === 'function' ? actor.get_parent() : null;
      }
      pressedActor = null;
    };

    const startInertia = (vInit) => {
      stopInertia();
      const maxOffset = getMaxOffset();
      if (maxOffset <= 0 || Math.abs(vInit) <= 0.15) return;
      const from = offset;
      const target = Math.max(0, Math.min(maxOffset, Math.round(from - vInit * 260)));
      if (target === from) return;
      const startTime = GLib.get_monotonic_time();
      const durationUs = 260000;
      inertiaId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 16, () => {
        const elapsed = GLib.get_monotonic_time() - startTime;
        const t = Math.max(0, Math.min(1, elapsed / durationUs));
        const eased = 1 - Math.pow(1 - t, 3);
        setOffset(from + (target - from) * eased);
        if (t >= 1) {
          inertiaId = 0;
          return GLib.SOURCE_REMOVE;
        }
        return GLib.SOURCE_CONTINUE;
      });
    };

    const finishGesture = (cancelled = false) => {
      const wasDragging = dragging;
      const v = velocity;
      active = false;
      dragging = false;
      isTouch = false;
      activeSlot = null;
      pressedActor = null;
      velocity = 0;
      detachStage();
      if (wasDragging) {
        const now = GLib.get_monotonic_time();
        suppressClickUntil = now + 300000;
        this._suppressLaunchUntil = now + 300000;
        if (!cancelled) startInertia(v);
      }
      return wasDragging;
    };

    const handleMove = (event) => {
      const [x, y] = event.get_coords();
      const delta = x - startX;
      const now = GLib.get_monotonic_time();
      if (!dragging && Math.abs(delta) > 8) {
        if (Math.abs(y - startY) > Math.abs(delta) * 1.5 && Math.abs(delta) < 18) {
          return Clutter.EVENT_PROPAGATE;
        }
        dragging = true;
        releasePressedButtons();
      }
      if (dragging) {
        setOffset(startOffset - delta);
        const dtMs = (now - lastTime) / 1000;
        if (dtMs > 0 && dtMs < 150) {
          const instV = (x - lastPos) / dtMs;
          velocity = velocity * 0.4 + instV * 0.6;
        }
        lastPos = x;
        lastTime = now;
        return Clutter.EVENT_STOP;
      }
      return Clutter.EVENT_PROPAGATE;
    };

    const onStageEvent = (_actor, event) => {
      if (!active) {
        detachStage();
        return Clutter.EVENT_PROPAGATE;
      }
      const type = event.type();
      if (isTouch) {
        if (type === Clutter.EventType.BUTTON_PRESS || type === Clutter.EventType.MOTION || type === Clutter.EventType.BUTTON_RELEASE) {
          if (isEmulatedPointer(event)) return dragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
        if (type === Clutter.EventType.TOUCH_UPDATE) {
          const slot = getSlot(event);
          if (activeSlot !== null && slot !== null && slot !== activeSlot) return Clutter.EVENT_PROPAGATE;
          return handleMove(event);
        }
        if (type === Clutter.EventType.TOUCH_END || type === Clutter.EventType.TOUCH_CANCEL) {
          const slot = getSlot(event);
          if (activeSlot !== null && slot !== null && slot !== activeSlot) return Clutter.EVENT_PROPAGATE;
          return finishGesture(type === Clutter.EventType.TOUCH_CANCEL) ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
      } else {
        if (type === Clutter.EventType.MOTION) {
          if (isEmulatedPointer(event)) return dragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
          return handleMove(event);
        }
        if (type === Clutter.EventType.BUTTON_RELEASE) {
          if (isEmulatedPointer(event)) return dragging ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
          return finishGesture(false) ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
      }
      return Clutter.EVENT_PROPAGATE;
    };

    viewport.connect('destroy', () => {
      detachStage();
      stopInertia();
      if (idleId) {
        try { GLib.source_remove(idleId); } catch {}
        idleId = 0;
      }
      active = false;
      dragging = false;
      pressedActor = null;
    });

    viewport.connect('captured-event', (_actor, event) => {
      const type = event.type();
      const now = GLib.get_monotonic_time();

      if (type === Clutter.EventType.SCROLL) {
        stopInertia();
        const dir = event.get_scroll_direction();
        let delta = 0;
        if (dir === Clutter.ScrollDirection.SMOOTH) {
          const [dx, dy] = event.get_scroll_delta();
          delta = dx || dy;
        } else if (dir === Clutter.ScrollDirection.UP || dir === Clutter.ScrollDirection.LEFT) delta = -1;
        else if (dir === Clutter.ScrollDirection.DOWN || dir === Clutter.ScrollDirection.RIGHT) delta = 1;
        setOffset(offset + delta * 90);
        return Clutter.EVENT_STOP;
      }

      if (now < suppressClickUntil && (type === Clutter.EventType.BUTTON_RELEASE || type === Clutter.EventType.TOUCH_END)) {
        if (type === Clutter.EventType.BUTTON_RELEASE && isEmulatedPointer(event)) return Clutter.EVENT_STOP;
      }

      if (type === Clutter.EventType.BUTTON_PRESS || type === Clutter.EventType.MOTION || type === Clutter.EventType.BUTTON_RELEASE) {
        if ((isTouch || now < suppressClickUntil) && isEmulatedPointer(event)) {
          return (dragging || now < suppressClickUntil) ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
        }
      }

      if (type === Clutter.EventType.BUTTON_PRESS && event.get_button() !== 1) return Clutter.EVENT_PROPAGATE;

      if (type === Clutter.EventType.TOUCH_BEGIN || type === Clutter.EventType.BUTTON_PRESS) {
        if (active) return Clutter.EVENT_PROPAGATE;
        stopInertia();
        const [x, y] = event.get_coords();
        active = true;
        dragging = false;
        isTouch = type === Clutter.EventType.TOUCH_BEGIN;
        activeSlot = isTouch ? getSlot(event) : null;
        pressedActor = typeof event.get_source === 'function' ? event.get_source() : null;
        startX = x;
        startY = y;
        lastPos = x;
        lastTime = now;
        velocity = 0;
        startOffset = offset;
        detachStage();
        stageCaptureId = global.stage.connect('captured-event', onStageEvent);
        return Clutter.EVENT_PROPAGATE;
      }

      return Clutter.EVENT_PROPAGATE;
    });

    return {
      getOffset: () => offset,
      setOffset: (val) => {
        stopInertia();
        setOffset(val);
        if (idleId) {
          try { GLib.source_remove(idleId); } catch {}
          idleId = 0;
        }
        idleId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
          idleId = 0;
          setOffset(val);
          return GLib.SOURCE_REMOVE;
        });
      },
      reset: () => {
        stopInertia();
        offset = 0;
        contentBox.translation_x = 0;
        updateScrollbar();
        redrawAll();
        if (idleId) {
          try { GLib.source_remove(idleId); } catch {}
          idleId = 0;
        }
        idleId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
          idleId = 0;
          updateScrollbar();
          redrawAll();
          return GLib.SOURCE_REMOVE;
        });
      }
    };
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

    let metroEditMode = false;
    let metroSelectedId = null;
    let metroSwapMode = false;
    let metroConfig = layout === 'metro' ? this._loadMetroConfig() : null;
    let metroEditBtn = null;
    let metroEditBar = null;
    let metroLongPressTimers = [];
    const clearLongPressTimers = () => {
      for (const id of metroLongPressTimers) {
        try { GLib.source_remove(id); } catch {}
      }
      metroLongPressTimers = [];
    };
    this._overlay.connect('destroy', clearLongPressTimers);

    if (layout === 'metro') {
      const btnAccent = meta.accentColor || '#0078D7';
      const userWrap = new St.BoxLayout({ vertical: false, y_align: Clutter.ActorAlign.CENTER, style: 'spacing: 10px;' });
      metroEditBtn = new St.Button({
        label: '✎ Настроить',
        y_align: Clutter.ActorAlign.CENTER,
        style_class: 'teos-footer-btn',
        style: `padding: 6px 12px; font-size: 13px; font-weight: 600; border: 1px solid ${meta.dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)'};`
      });
      userWrap.add_child(metroEditBtn);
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
      metroEditBtn._accentColor = btnAccent;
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

    // Scrollable apps area: GPU-translated horizontal viewport for Windows 8 Metro Start
    // (avoids GNOME Shell 46 / Mutter horizontal St.ScrollView culling bugs on ARM Mali-G52),
    // vertical St.ScrollView for all other layouts.
    let appsBox = null;
    let metroScroller = null;
    if (layout === 'metro') {
      const viewport = new St.Widget({
        width: cardW,
        y_expand: true,
        reactive: true,
        clip_to_allocation: true,
        layout_manager: new Clutter.FixedLayout(),
        style_class: 'teos-launcher-scroll'
      });
      appsBox = new St.BoxLayout({
        vertical: false,
        x: 0,
        y: 0,
        x_expand: false,
        y_expand: false,
        style_class: 'teos-metro-groups-row'
      });
      viewport.add_child(appsBox);
      bodyRow.add_child(viewport);

      const trackW = Math.max(80, cardW - 96);
      const trackBg = meta.dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)';
      const thumbBg = meta.dark ? 'rgba(255,255,255,0.52)' : 'rgba(0,0,0,0.38)';
      const scrollTrack = new St.Widget({
        width: trackW,
        height: 6,
        reactive: false,
        clip_to_allocation: true,
        layout_manager: new Clutter.FixedLayout(),
        style: `margin-left: 48px; margin-right: 48px; margin-bottom: 6px; border-radius: 3px; background-color: ${trackBg};`
      });
      const scrollThumb = new St.Widget({
        x: 0,
        y: 0,
        width: 80,
        height: 6,
        reactive: false,
        style: `border-radius: 3px; background-color: ${thumbBg};`
      });
      scrollTrack.add_child(scrollThumb);
      scrollTrack.hide();

      metroScroller = this._enableMetroHorizontalScroll(viewport, appsBox, scrollThumb, scrollTrack, card);
      card.add_child(bodyRow);
      card.add_child(scrollTrack);
    } else {
      const scroll = new St.ScrollView({
        x_expand: true,
        y_expand: true,
        clip_to_allocation: true,
        enable_mouse_scrolling: true,
        overlay_scrollbars: true,
        hscrollbar_policy: St.PolicyType.NEVER,
        vscrollbar_policy: St.PolicyType.AUTOMATIC,
        style_class: 'teos-launcher-scroll'
      });
      appsBox = new St.BoxLayout({
        vertical: true,
        x_expand: true,
        y_expand: false,
        style_class: 'teos-apps-container'
      });
      scroll.set_child(appsBox);
      this._enableTouchScroll(scroll, false);
      bodyRow.add_child(scroll);
    }

    // Windows 10 (Fluent + Metro) right live tiles panel
    let win10TilesBox = null;
    if (layout === 'win10') {
      const tilesScroll = new St.ScrollView({
        width: 440,
        y_expand: true,
        clip_to_allocation: true,
        enable_mouse_scrolling: true,
        overlay_scrollbars: true,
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

    if (layout !== 'metro') card.add_child(bodyRow);

    // Windows 8.1-style bottom Customize Bar for Metro Start edit mode
    if (layout === 'metro') {
      const barBg = meta.dark ? 'rgba(24,24,24,0.96)' : 'rgba(235,235,235,0.96)';
      const barFg = meta.dark ? '#ffffff' : '#181818';
      const barBorder = meta.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.16)';
      metroEditBar = new St.BoxLayout({
        vertical: false,
        x_expand: true,
        style: `padding: 10px 24px; spacing: 10px; background-color: ${barBg}; color: ${barFg}; border-top: 1px solid ${barBorder};`
      });
      metroEditBar.hide();
      card.add_child(metroEditBar);
    }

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

    const METRO_SWATCHES = ['#0078D7', '#00A300', '#603CBA', '#DA532C', '#00ABA9', '#B91D47', '#E3A21A', '#2D89EF'];
    const METRO_SIZE_SPEC = {
      S: { cw: 1, ch: 1, w: 64, h: 64, icon: 28, caption: false },
      M: { cw: 2, ch: 2, w: 136, h: 136, icon: 46, caption: true },
      W: { cw: 4, ch: 2, w: 280, h: 136, icon: 48, caption: true },
      L: { cw: 4, ch: 4, w: 280, h: 280, icon: 76, caption: true }
    };
    const METRO_DEFAULT_SIZES = ['M', 'S', 'S', 'S', 'S', 'W', 'M', 'M', 'W', 'L', 'M', 'M', 'W', 'M', 'M', 'W', 'W', 'M', 'M'];

    const getOrderedMetroApps = (allApps) => {
      const byId = new Map();
      for (const a of allApps) byId.set(a.id, a);
      const hiddenSet = new Set(metroConfig.hidden || []);
      const ordered = [];
      const seen = new Set();
      for (const id of (metroConfig.order || [])) {
        if (byId.has(id) && !seen.has(id)) {
          seen.add(id);
          if (!hiddenSet.has(id)) ordered.push(byId.get(id));
        }
      }
      for (const a of allApps) {
        if (!seen.has(a.id)) {
          seen.add(a.id);
          if (!hiddenSet.has(a.id)) ordered.push(a);
        }
      }
      return ordered;
    };

    const ensureOrderContainsAll = (allApps) => {
      const set = new Set(metroConfig.order || []);
      for (const a of allApps) {
        if (!set.has(a.id)) {
          metroConfig.order.push(a.id);
          set.add(a.id);
        }
      }
    };

    const getTileSize = (id, idx) => {
      const s = metroConfig.sizes?.[id];
      if (s && METRO_SIZE_SPEC[s]) return s;
      return idx < METRO_DEFAULT_SIZES.length ? METRO_DEFAULT_SIZES[idx] : 'M';
    };

    const updateMetroEditBar = (orderedApps, allApps, keepOffset) => {
      if (!metroEditBar || !metroEditBtn) return;
      const accentHex = meta.accentColor || '#0078D7';
      metroEditBtn.set_label(metroEditMode ? '✓ Готово' : '✎ Настроить');
      metroEditBtn.set_style(
        metroEditMode
          ? `padding: 6px 12px; font-size: 13px; font-weight: 700; background-color: ${accentHex}; color: #ffffff; border: 1px solid ${accentHex};`
          : `padding: 6px 12px; font-size: 13px; font-weight: 600; border: 1px solid ${meta.dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)'};`
      );
      if (!metroEditMode) {
        metroEditBar.hide();
        footer.show();
        return;
      }
      footer.hide();
      metroEditBar.show();
      metroEditBar.destroy_all_children();

      const selEntry = orderedApps.find((a) => a.id === metroSelectedId) || null;
      const chipBg = meta.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.09)';
      const chipFg = meta.dark ? '#ffffff' : '#181818';
      const makeBtn = (lbl, active, onClick, extraStyle = '') => {
        const b = new St.Button({
          label: lbl,
          y_align: Clutter.ActorAlign.CENTER,
          style: `padding: 6px 10px; font-size: 12px; font-weight: 700; border-radius: 0px; background-color: ${active ? accentHex : chipBg}; color: ${active ? '#ffffff' : chipFg}; ${extraStyle}`
        });
        b.connect('clicked', onClick);
        return b;
      };

      if (!selEntry) {
        metroEditBar.add_child(new St.Label({
          text: 'Нажми на плитку для настройки (размер, цвет, порядок)',
          y_align: Clutter.ActorAlign.CENTER,
          x_expand: true,
          style: 'font-size: 13px;'
        }));
      } else {
        const selIdx = orderedApps.findIndex((a) => a.id === selEntry.id);
        const curSize = getTileSize(selEntry.id, selIdx);
        metroEditBar.add_child(new St.Label({
          text: selEntry.name,
          y_align: Clutter.ActorAlign.CENTER,
          style: 'font-size: 13px; font-weight: 700; max-width: 150px;'
        }));

        for (const sz of ['S', 'M', 'W', 'L']) {
          metroEditBar.add_child(makeBtn(sz, curSize === sz, () => {
            ensureOrderContainsAll(allApps);
            metroConfig.sizes[selEntry.id] = sz;
            this._saveMetroConfig(metroConfig);
            renderApps(searchEntry.get_text(), keepOffset());
          }));
        }

        metroEditBar.add_child(makeBtn('◀', false, () => {
          ensureOrderContainsAll(allApps);
          const pos = metroConfig.order.indexOf(selEntry.id);
          if (pos > 0) {
            const tmp = metroConfig.order[pos - 1];
            metroConfig.order[pos - 1] = metroConfig.order[pos];
            metroConfig.order[pos] = tmp;
            this._saveMetroConfig(metroConfig);
            renderApps(searchEntry.get_text(), keepOffset());
          }
        }));
        metroEditBar.add_child(makeBtn('▶', false, () => {
          ensureOrderContainsAll(allApps);
          const pos = metroConfig.order.indexOf(selEntry.id);
          if (pos >= 0 && pos < metroConfig.order.length - 1) {
            const tmp = metroConfig.order[pos + 1];
            metroConfig.order[pos + 1] = metroConfig.order[pos];
            metroConfig.order[pos] = tmp;
            this._saveMetroConfig(metroConfig);
            renderApps(searchEntry.get_text(), keepOffset());
          }
        }));
        metroEditBar.add_child(makeBtn(metroSwapMode ? '⇄ Выбери 2-ю' : '⇄ Поменять', metroSwapMode, () => {
          metroSwapMode = !metroSwapMode;
          updateMetroEditBar(orderedApps, allApps, keepOffset);
        }));

        const curColor = metroConfig.colors?.[selEntry.id] || '';
        metroEditBar.add_child(makeBtn('Авто', !curColor, () => {
          delete metroConfig.colors[selEntry.id];
          this._saveMetroConfig(metroConfig);
          renderApps(searchEntry.get_text(), keepOffset());
        }));
        for (const c of METRO_SWATCHES) {
          const sw = new St.Button({
            width: 24,
            height: 24,
            y_align: Clutter.ActorAlign.CENTER,
            style: `background-color: ${c}; border: 2px solid ${curColor === c ? '#ffffff' : 'transparent'}; border-radius: 0px;`
          });
          sw.connect('clicked', () => {
            metroConfig.colors[selEntry.id] = c;
            this._saveMetroConfig(metroConfig);
            renderApps(searchEntry.get_text(), keepOffset());
          });
          metroEditBar.add_child(sw);
        }

        metroEditBar.add_child(makeBtn('Скрыть', false, () => {
          if (!metroConfig.hidden.includes(selEntry.id)) metroConfig.hidden.push(selEntry.id);
          this._saveMetroConfig(metroConfig);
          metroSelectedId = null;
          metroSwapMode = false;
          renderApps(searchEntry.get_text(), keepOffset());
        }));
        const spacer = new St.Widget({ x_expand: true });
        metroEditBar.add_child(spacer);
      }

      const hiddenCount = (metroConfig.hidden || []).length;
      if (hiddenCount > 0) {
        metroEditBar.add_child(makeBtn(`Показать (${hiddenCount})`, false, () => {
          metroConfig.hidden = [];
          this._saveMetroConfig(metroConfig);
          renderApps(searchEntry.get_text(), keepOffset());
        }));
      }
      metroEditBar.add_child(makeBtn('↺ Сброс', false, () => {
        metroConfig = { order: [], sizes: {}, colors: {}, hidden: [] };
        this._saveMetroConfig(metroConfig);
        metroSelectedId = null;
        metroSwapMode = false;
        renderApps(searchEntry.get_text(), 0);
      }));
    };

    if (metroEditBtn) {
      metroEditBtn.connect('clicked', () => {
        metroEditMode = !metroEditMode;
        metroSwapMode = false;
        if (!metroEditMode) metroSelectedId = null;
        renderApps(searchEntry.get_text(), metroScroller ? metroScroller.getOffset() : 0);
      });
    }

    const renderApps = (query = '', preserveOffset = null) => {
      clearLongPressTimers();
      appsBox.destroy_all_children();
      const apps = this._getAllApps(query);
      if (layout === 'metro') {
        const GAP = 8;
        const STEP = 72; // 64 unit + 8 gap
        const GRID_COLS = 4;
        const GRID_ROWS = 6;
        const COL_W = GRID_COLS * STEP - GAP; // 280
        const COL_H = GRID_ROWS * STEP - GAP; // 424
        const orderedApps = getOrderedMetroApps(apps);
        const keepOffset = () => (metroScroller ? metroScroller.getOffset() : 0);

        const makeTile = (entry, szKey, colorIdx) => {
          const spec = METRO_SIZE_SPEC[szKey] || METRO_SIZE_SPEC.M;
          const color = metroConfig.colors?.[entry.id] || METRO_COLORS[colorIdx % METRO_COLORS.length];
          const isSelected = metroEditMode && metroSelectedId === entry.id;
          const tile = new St.Button({
            style_class: 'teos-metro-tile-base',
            width: spec.w,
            height: spec.h,
            clip_to_allocation: true,
            style: `background-color: ${color}; border: ${isSelected ? '3px solid #ffffff' : '2px solid transparent'};`
          });
          const box = new St.BoxLayout({ vertical: true, x_expand: true, y_expand: true, clip_to_allocation: true });
          const iconWrap = new St.Bin({
            x_expand: true,
            y_expand: true,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
            child: this._makeAppIcon(entry, spec.icon)
          });
          box.add_child(iconWrap);
          if (spec.caption) {
            box.add_child(new St.Label({
              text: isSelected ? ('✓ ' + entry.name) : entry.name,
              x_align: Clutter.ActorAlign.START,
              style_class: 'teos-metro-tile-caption'
            }));
          }
          tile.set_child(box);

          // Long-press (450ms) and right-click enter Edit Mode directly on this tile
          let lpTimer = 0;
          let lpStartX = 0;
          let lpStartY = 0;
          const cancelLp = () => {
            if (lpTimer) {
              try { GLib.source_remove(lpTimer); } catch {}
              metroLongPressTimers = metroLongPressTimers.filter((t) => t !== lpTimer);
              lpTimer = 0;
            }
          };
          tile.connect('captured-event', (_a, ev) => {
            const t = ev.type();
            if (t === Clutter.EventType.BUTTON_PRESS && ev.get_button() === 3) {
              metroEditMode = true;
              metroSelectedId = entry.id;
              metroSwapMode = false;
              renderApps(searchEntry.get_text(), keepOffset());
              return Clutter.EVENT_STOP;
            }
            if (t === Clutter.EventType.TOUCH_BEGIN) {
              const [x, y] = ev.get_coords();
              lpStartX = x; lpStartY = y;
              cancelLp();
              lpTimer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 450, () => {
                metroLongPressTimers = metroLongPressTimers.filter((t2) => t2 !== lpTimer);
                lpTimer = 0;
                this._suppressLaunchUntil = GLib.get_monotonic_time() + 450000;
                metroEditMode = true;
                metroSelectedId = entry.id;
                metroSwapMode = false;
                renderApps(searchEntry.get_text(), keepOffset());
                return GLib.SOURCE_REMOVE;
              });
              metroLongPressTimers.push(lpTimer);
            } else if (t === Clutter.EventType.TOUCH_UPDATE) {
              const [x, y] = ev.get_coords();
              if (Math.abs(x - lpStartX) > 8 || Math.abs(y - lpStartY) > 8) cancelLp();
            } else if (t === Clutter.EventType.TOUCH_END || t === Clutter.EventType.TOUCH_CANCEL) {
              cancelLp();
            }
            return Clutter.EVENT_PROPAGATE;
          });
          tile.connect('destroy', cancelLp);

          tile.connect('clicked', () => {
            if (this._suppressLaunchUntil && GLib.get_monotonic_time() < this._suppressLaunchUntil) return;
            if (metroEditMode) {
              if (metroSwapMode && metroSelectedId && metroSelectedId !== entry.id) {
                ensureOrderContainsAll(apps);
                const i1 = metroConfig.order.indexOf(metroSelectedId);
                const i2 = metroConfig.order.indexOf(entry.id);
                if (i1 >= 0 && i2 >= 0) {
                  const tmp = metroConfig.order[i1];
                  metroConfig.order[i1] = metroConfig.order[i2];
                  metroConfig.order[i2] = tmp;
                  this._saveMetroConfig(metroConfig);
                }
                metroSwapMode = false;
                renderApps(searchEntry.get_text(), keepOffset());
                return;
              }
              metroSelectedId = entry.id;
              renderApps(searchEntry.get_text(), keepOffset());
              return;
            }
            this._activateEntry(entry);
          });
          return tile;
        };

        // 2D first-fit column packer into 4x6 grid columns
        const columns = [];
        const makeColOcc = () => Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false));
        const newCol = () => {
          const c = { occ: makeColOcc(), items: [] };
          columns.push(c);
          return c;
        };
        const fits = (occ, r, c, cw, ch) => {
          if (r + ch > GRID_ROWS || c + cw > GRID_COLS) return false;
          for (let dr = 0; dr < ch; dr++) {
            for (let dc = 0; dc < cw; dc++) {
              if (occ[r + dr][c + dc]) return false;
            }
          }
          return true;
        };
        const occupy = (occ, r, c, cw, ch) => {
          for (let dr = 0; dr < ch; dr++) {
            for (let dc = 0; dc < cw; dc++) occ[r + dr][c + dc] = true;
          }
        };

        for (let idx = 0; idx < orderedApps.length; idx++) {
          const entry = orderedApps[idx];
          const szKey = getTileSize(entry.id, idx);
          const spec = METRO_SIZE_SPEC[szKey] || METRO_SIZE_SPEC.M;
          let placed = false;
          for (const col of columns) {
            for (let r = 0; r < GRID_ROWS && !placed; r++) {
              for (let c = 0; c < GRID_COLS && !placed; c++) {
                if (fits(col.occ, r, c, spec.cw, spec.ch)) {
                  occupy(col.occ, r, c, spec.cw, spec.ch);
                  col.items.push({ entry, szKey, r, c, idx });
                  placed = true;
                }
              }
            }
            if (placed) break;
          }
          if (!placed) {
            const col = newCol();
            occupy(col.occ, 0, 0, spec.cw, spec.ch);
            col.items.push({ entry, szKey, r: 0, c: 0, idx });
          }
        }

        // Group columns into Windows 8.1 groups (3 columns for first group, 2 for others)
        const groupNames = ['essential', 'internet', 'apps', 'more'];
        let ci = 0;
        let gIdx = 0;
        while (ci < columns.length) {
          const take = gIdx === 0 ? 3 : 2;
          const groupCols = columns.slice(ci, ci + take);
          ci += take;
          const gName = groupNames[gIdx] || ('group ' + (gIdx + 1));
          const groupBox = new St.BoxLayout({ vertical: true, x_expand: false });
          groupBox.add_child(new St.Label({ text: gName, style_class: 'teos-metro-group-title' }));
          const colsRow = new St.BoxLayout({ vertical: false, x_expand: false, style: 'spacing: ' + GAP + 'px;' });
          for (const col of groupCols) {
            const colActor = new St.Widget({
              width: COL_W,
              height: COL_H,
              x_expand: false,
              y_expand: false,
              clip_to_allocation: true,
              layout_manager: new Clutter.FixedLayout()
            });
            for (const it of col.items) {
              const t = makeTile(it.entry, it.szKey, it.idx);
              t.set_position(it.c * STEP, it.r * STEP);
              colActor.add_child(t);
            }
            colsRow.add_child(colActor);
          }
          groupBox.add_child(colsRow);
          appsBox.add_child(groupBox);
          gIdx++;
        }

        updateMetroEditBar(orderedApps, apps, keepOffset);
        if (metroScroller) {
          if (preserveOffset !== null && preserveOffset !== undefined) metroScroller.setOffset(preserveOffset);
          else metroScroller.reset();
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

    const openOsk = (fromTouch = false) => {
      try {
        global.stage.set_key_focus(searchEntry.clutter_text);
        if (Main.layoutManager.keyboardBox && this._overlay && this._overlay.get_parent() === Main.uiGroup) {
          Main.uiGroup.set_child_above_sibling(Main.layoutManager.keyboardBox, this._overlay);
        }
        if (fromTouch) Main.keyboard?.open?.(monitor.index);
      } catch (e) {
        logError(e, 'TeOS OSK open error');
      }
    };

    searchEntry.connect('button-press-event', () => {
      openOsk(false);
      return Clutter.EVENT_PROPAGATE;
    });
    searchEntry.connect('touch-event', (_a, ev) => {
      if (ev.type() === Clutter.EventType.TOUCH_END) openOsk(true);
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
