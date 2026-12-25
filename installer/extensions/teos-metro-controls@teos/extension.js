import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Cairo from 'cairo';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Slider} from 'resource:///org/gnome/shell/ui/slider.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

export default class MetroControls extends Extension {
    enable() {
        this._actors = new Map();
        this._metro = false;
        this._dark = false;
        this._accentRgb = [0.88, 0.54, 0];

        this._refresh();

        this._timer = GLib.timeout_add_seconds(
            GLib.PRIORITY_DEFAULT,
            1,
            () => {
                this._refresh();
                return GLib.SOURCE_CONTINUE;
            }
        );

        console.log('[TeOS Metro] Controls enabled');
    }

    _parseHexRgb(hex) {
        const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(String(hex || ''));
        if (!m) return [0.88, 0.54, 0];
        return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
    }

    _refresh() {
        let metro = false;
        let dark = false;
        let accentRgb = [0.88, 0.54, 0];

        try {
            const path = GLib.build_filenamev([
                GLib.get_home_dir(),
                '.local/share/teos/active-era.json'
            ]);

            const [ok, bytes] = GLib.file_get_contents(path);

            if (ok) {
                const state = JSON.parse(
                    new TextDecoder().decode(bytes)
                );

                metro = state.eraId === 'win8-classic';
                dark = Boolean(state.dark);
                if (state.accentColor)
                    accentRgb = this._parseHexRgb(state.accentColor);
            }
        } catch (e) {
            metro = false;
        }

        const changed =
            metro !== this._metro ||
            dark !== this._dark ||
            accentRgb.join(',') !== (this._accentRgb || []).join(',');

        this._metro = metro;
        this._dark = dark;
        this._accentRgb = accentRgb;

        if (!metro) {
            this._detachAll();
            return;
        }

        const menu =
            Main.panel.statusArea.quickSettings?.menu;

        if (menu?.actor)
            this._scan(menu.actor);

        if (changed) {
            for (const actor of this._actors.keys())
                actor.queue_repaint();
        }
    }

    _scan(actor) {
        if (actor instanceof Slider)
            this._attach(actor);

        for (const child of actor.get_children())
            this._scan(child);
    }

    _attach(actor) {
        if (this._actors.has(actor))
            return;

        const repaint = actor.connect_after(
            'repaint',
            () => {
                if (this._metro)
                    this._paint(actor);
            }
        );

        const destroy = actor.connect(
            'destroy',
            () => this._actors.delete(actor)
        );

        this._actors.set(actor, {repaint, destroy});
        actor.queue_repaint();
    }

    _paint(actor) {
        let cr = null;

        try {
            const [w, h] = actor.get_surface_size();

            if (w < 16 || h < 4)
                return;

            cr = actor.get_context();

            const max = Math.max(
                1,
                actor.maximumValue
            );

            const value = Math.max(
                0,
                Math.min(actor.value / max, 1)
            );

            const rtl =
                actor.get_text_direction() ===
                Clutter.TextDirection.RTL;

            const margin = Math.max(
                4,
                actor._handleRadius || 4
            );

            const trackHeight = Math.min(5, h);
            const handleWidth = 8;
            const handleHeight = Math.min(20, h);

            const start = margin;
            const end = w - margin;
            const length = Math.max(1, end - start);

            const x = rtl
                ? end - length * value
                : start + length * value;

            const y = (h - trackHeight) / 2;

            cr.setOperator(Cairo.Operator.CLEAR);
            cr.paint();
            cr.setOperator(Cairo.Operator.OVER);

            // Inactive track
            const gray = this._dark ? 0.34 : 0.72;

            cr.setSourceRGB(gray, gray, gray);
            cr.rectangle(start, y, length, trackHeight);
            cr.fill();

            // Active Metro track (follows system accent color)
            const [ar, ag, ab] = this._accentRgb || [0.88, 0.54, 0];
            cr.setSourceRGB(ar, ag, ab);

            cr.rectangle(
                rtl ? x : start,
                y,
                length * value,
                trackHeight
            );

            cr.fill();

            // Rectangular Metro handle
            const fg = this._dark ? 0.96 : 0.14;

            cr.setSourceRGB(fg, fg, fg);

            cr.rectangle(
                x - handleWidth / 2,
                (h - handleHeight) / 2,
                handleWidth,
                handleHeight
            );

            cr.fill();

        } catch (e) {
            if (!this._reportedError) {
                console.error('[TeOS Metro] ' + e);
                this._reportedError = true;
            }
        } finally {
            if (cr)
                cr.$dispose();
        }
    }

    _detachAll() {
        for (const [actor, ids] of this._actors) {
            try {
                actor.disconnect(ids.repaint);
                actor.disconnect(ids.destroy);
                actor.queue_repaint();
            } catch (e) {
                // Actor may already be destroyed.
            }
        }

        this._actors.clear();
    }

    disable() {
        if (this._timer) {
            GLib.source_remove(this._timer);
            this._timer = 0;
        }

        this._metro = false;
        this._detachAll();
    }
}
