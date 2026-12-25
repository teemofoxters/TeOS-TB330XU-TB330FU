import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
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
