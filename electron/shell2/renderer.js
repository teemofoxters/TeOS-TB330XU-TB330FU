const $ = id => document.getElementById(id);

const icons = {
    live: '<path d="M2 8c4-6 6 6 10 0s6 6 10 0M2 15c4-6 6 6 10 0s6 6 10 0"/>',
    studio: '<path d="m14 6 4 4M3 21l5-1L21 7l-4-4L4 16z"/>',
    home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    eras: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    pride: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    moon: '<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a9 9 0 1 0 10.3 10.3Z"/>'
};

function icon(name) {
    return `<svg class="icon" viewBox="0 0 24 24"
        aria-hidden="true">${icons[name] || icons.info}</svg>`;
}

let state = {
    page: "home",
    filter: "all",
    query: "",
    selected: localStorage.getItem("theme") || "light",
    mode: localStorage.getItem("mode") || "dark",
    motion: localStorage.getItem("motion") !== "off"
};

const pages = [
    ["home","Overview"],
    ["eras","Classic Eras"],
    ["pride","Pride Collection"],
    ["live","Live Pride"],
    ["studio","Theme Studio"],
    ["settings","Settings"],
    ["info","About TeOS"]
];

function save() {
    localStorage.setItem("theme",state.selected);
    localStorage.setItem("mode",state.mode);
    localStorage.setItem("motion",state.motion ? "on":"off");
}

function appearance() {
    document.body.classList.toggle(
        "light",state.mode === "light"
    );
    document.body.classList.toggle(
        "no-motion",!state.motion
    );
    $("mode").innerHTML = icon(
        state.mode === "dark" ? "sun":"moon"
    );
}

function gradient(t) {
    return `linear-gradient(125deg,${t.colors.join(",")})`;
}

function preview(t) {
    const bg=t.group==="classic"?`url(assets/wallpapers/${t.id}.svg)`:`linear-gradient(125deg,${t.colors.map(c=>`color-mix(in srgb, ${c} ${state.mode==="light"?35:65}%, ${state.mode==="light"?"white":"#121212"})`).join(",")})`;
    return `
    <div class="desktop"
         style="background-image:${bg}">
        <div class="top-panel">
            <span>TeOS</span><span>12:00</span>
            <span>● ▰</span>
        </div>
        <div class="preview-window">
            <div class="window-header">
                <span>TeOS Shell</span>
                <span>− □ ×</span>
            </div>
            <div class="window-body">
                <div class="window-sidebar"></div>
                <div class="window-main">
                    <div class="window-banner"
                         style="background:${gradient(t)}"></div>
                    <div class="window-tile"></div>
                    <div class="window-tile"></div>
                </div>
            </div>
        </div>
        <div class="dock">
            ${Array.from({length:5},(_,i)=>
                `<span style="background:${t.colors[
                    i % t.colors.length
                ]}"></span>`
            ).join("")}
        </div>
    </div>`;
}

function palette(t) {
    return `<div class="palette">${t.colors.map(c =>
        `<span style="background:${c}"></span>`
    ).join("")}</div>`;
}

function card(t) {
    return `<button class="card ${
        state.selected === t.id ? "selected":""
    }" data-theme="${t.id}">
        ${preview(t)}
        <h3>${t.name}</h3>
        ${palette(t)}
    </button>`;
}

function grid(items) {
    if (!items.length) {
        return '<p class="muted">No themes found.</p>';
    }
    return `<div class="grid">${items.map(card).join("")}</div>`;
}

function go(page) {
    state.page = page;
    state.query = "";
    state.filter = "all";
    $("search").value = "";
    render();
    $("content").scrollTop = 0;
}

function render() {
    $("navigation").innerHTML = pages.map(([id,name]) =>
        `<button class="nav-button ${
            state.page === id ? "active":""
        }" data-page="${id}">
            ${icon(id)}<span>${name}</span>
        </button>`
    ).join("");

    $("breadcrumb").textContent =
        pages.find(p=>p[0]===state.page)?.[1] || "Overview";

    let html = "";

    if (state.query) {
        const matches = themes.filter(t =>
            t.name.toLowerCase().includes(
                state.query.toLowerCase()
            )
        );

        html = `<h1>Search results</h1>
            <p class="muted">${matches.length} themes found</p>
            ${grid(matches)}`;

    } else if (state.page === "home") {
        const selected = themes.find(
            t=>t.id===state.selected
        ) || themes[0];

        html = `
        <h1>Make it yours.</h1>
        <p class="muted">Your desktop. Your identity. Your era.</p>

        <div class="hero">
            <div>
                <div class="eyebrow">TEOS SHELL 2.0</div>
                <h2>Desktop Evolution</h2>
                <p>Explore 28 themes across two collections.</p>
                <button class="primary" data-page="eras">
                    Explore themes
                </button>
            </div>
        </div>

        <h2>Selected theme</h2>
        ${grid([selected])}

        <div class="section">
            <h2>Classic Eras</h2>
            ${grid(classic.slice(0,4))}
        </div>

        <div class="section">
            <h2>Pride Collection</h2>
            ${grid(pride.slice(0,4))}
        </div>`;

    } else if (state.page === "eras") {
        html = `<h1>Classic Eras</h1>
        <p class="muted">14 original TeOS era concepts.</p>
        ${grid(classic)}`;

    } else if (state.page === "pride") {
        const filters = [
            ["all","All themes"],
            ["general","General"],
            ["gender","Gender Pride"],
            ["orientation","Orientation Pride"]
        ];

        const items = pride.filter(t =>
            state.filter === "all" ||
            t.group === state.filter
        );

        html = `<h1>Pride Collection</h1>
        <p class="muted">
            A collection of expressive, original color themes.
        </p>

        <div class="filters">
            ${filters.map(([id,name]) =>
                `<button data-filter="${id}" class="filter ${
                    state.filter===id?"active":""
                }">${name}</button>`
            ).join("")}
        </div>

        ${grid(items)}`;

    } else if (state.page === "live") {
        html = `<h1>Live Pride</h1><p class="muted">Silk Flow · 14 palettes · light and dark</p>
        <div class="settings-card"><label>Speed <input id="live-speed" type="range" min="0" max="100" value="${Number(localStorage.getItem('liveSpeed'))||40}"></label> <button class="secondary" data-live="off">Stop live wallpaper</button></div>
        <div class="grid">${pride.map(t=>`<button class="card" data-live="${t.id}"><div class="live-preview" style="background-image:url(assets/live/${t.id}-${state.mode}.svg)"></div><h3>${t.name}</h3>${palette(t)}</button>`).join('')}</div>`;
    } else if (state.page === "studio") {
        html = `<h1>Theme Studio</h1><p class="muted">Create a desktop palette with automatic light and dark variants.</p>
        <div class="settings-card"><input id="studio-name" maxlength="48" placeholder="Theme name"><div class="studio-colors">${["#ff7900","#805ad5","#48b8d0"].map((c,i)=>`<label>Color ${i+1}<input type="color" id="studio-${i}" value="${c}"></label>`).join("")}</div><div id="studio-preview"></div><button class="primary" data-action="studio-save">Save theme</button></div><h2>My themes</h2>${grid(themes.filter(t=>t.group==='custom'))}`;
    } else if (state.page === "settings") {
        html = `
        <h1>Settings</h1>
        <p class="muted">Personalize TeOS Shell.</p>

        <div class="settings-card setting-row">
            <div>
                <h3>Appearance</h3>
                <p class="muted">Light or dark interface</p>
            </div>
            <button class="secondary" data-action="mode">
                ${state.mode==="dark"?"Dark":"Light"}
            </button>
        </div>

        <div class="settings-card setting-row">
            <div>
                <h3>Animations</h3>
                <p class="muted">Interface transitions</p>
            </div>
            <button class="secondary" data-action="motion">
                ${state.motion?"Enabled":"Disabled"}
            </button>
        </div>

        <div class="settings-card">
            <h3>Accent color</h3>
            <p class="muted">System accent for GTK, GNOME Shell, Metro sliders &amp; controls.</p>
            <div class="accent-row">
                <button class="secondary ${!state.accentColor ? 'active-chip' : ''}" data-accent="">Auto</button>
                ${["#0078D7","#FF7900","#00A300","#603CBA","#DA532C","#00ABA9","#E81123","#EC4899","#64748B"].map(c =>
                    `<button class="accent-swatch ${state.accentColor === c ? 'selected' : ''}" data-accent="${c}" style="background:${c}" title="${c}"></button>`
                ).join("")}
                <input type="color" id="shell2-accent-picker" value="${state.accentColor || '#0078D7'}" title="Custom accent color">
            </div>
        </div>

        <div class="settings-card setting-row">
            <div>
                <h3>Windows Classic Start button</h3>
                <p class="muted">Choose icon for Windows Classic theme</p>
            </div>
            <div class="chip-row">
                ${[["9x","Win98"],["2000","Win2000"],["xp","WinXP"],["7","Win7"]].map(([k,l]) =>
                    `<button class="secondary ${(state.classicStartStyle || '2000') === k ? 'active-chip' : ''}" data-classic-start="${k}">${l}</button>`
                ).join("")}
            </div>
        </div>

        <div class="settings-card setting-row">
            <div>
                <h3>Windows Fluent mode</h3>
                <p class="muted">Switch between Windows 11 and Windows 10 + Metro</p>
            </div>
            <div class="chip-row">
                <button class="secondary ${(state.fluentMode || 'win11') === 'win11' ? 'active-chip' : ''}" data-fluent="win11">Windows 11</button>
                <button class="secondary ${state.fluentMode === 'win10' ? 'active-chip' : ''}" data-fluent="win10">Windows 10</button>
            </div>
        </div>

        <div class="settings-card">
            <h3>System integration</h3><button class="secondary" data-launch="classic-shell">Classic Shell</button> <button class="secondary" data-launch="update-center">Update Center</button> <button class="secondary" data-launch="linux-school">Linux School</button>
            <p class="muted">
                Use the original Shell for advanced era controls.
            </p>
        </div>`;

    } else {
        html = `
        <h1>About TeOS</h1>
        <div class="settings-card">
            <div class="logo">Te<span>OS</span></div>
            <p>That's Evolution</p>
            <h2>TeOS Shell 2.0</h2>
            <p>Desktop Evolution</p>
            <p class="muted">
                Beta 3 · Build 02 · Beta Release
            </p>
            <p>28 theme concepts · Electron desktop interface</p>
        </div>`;
    }

    $("content").innerHTML =
        `<div class="page">${html}</div>`;
    if(state.page==='studio' && $('studio-preview')) {
        const update=()=>{$('studio-preview').innerHTML=preview({id:'custom-preview',group:'custom',colors:[0,1,2].map(i=>$('studio-'+i).value)});};
        [0,1,2].forEach(i=>$('studio-'+i).addEventListener('input',update)); update();
    }
}

function openTheme(id) {
    const t = themes.find(t=>t.id===id);
    if (!t) return;

    $("dialog-content").innerHTML = `
        <h2>${t.name}</h2>
        ${preview(t)}
        ${palette(t)}
        <p class="muted">
            Apply this theme to GNOME, GTK and the login screen.
        </p>
        <div class="dialog-actions">
            <button class="secondary" data-action="close">
                Cancel
            </button>
            <button class="primary" data-select="${t.id}">
                Apply theme
            </button>
        </div>`;

    $("theme-dialog").showModal();
}

let toastTimer;

function toast(text) {
    $("toast").textContent = text;
    $("toast").classList.add("visible");
    clearTimeout(toastTimer);

    toastTimer = setTimeout(() =>
        $("toast").classList.remove("visible"),3000
    );
}

let applying = false;
document.addEventListener("click",async e=>{
    const b = e.target.closest("button");
    if (!b) return;

    if (b.dataset.live) {
        try {
            const speed = Number($('live-speed')?.value || 40);
            localStorage.setItem('liveSpeed', String(speed));
            await window.teosShell.setLivePride(b.dataset.live, speed, state.mode);
            toast(b.dataset.live==='off'?'Live wallpaper stopped.':'Live wallpaper enabled.');
        } catch(e) { toast(String(e.message||e)); }
    }
    if (b.dataset.page) go(b.dataset.page);

    if (b.dataset.theme) openTheme(b.dataset.theme);

    if (b.dataset.filter) {
        state.filter = b.dataset.filter;
        render();
    }

    if (b.dataset.select && !applying) {
        applying = true;
        b.disabled = true;
        b.textContent = 'Applying…';
        try {
            await window.teosShell.setLivePride("off",40);
            const t = themes.find(t=>t.id===b.dataset.select);
            const id = ['classic','custom'].includes(t.group)?t.id:'pride-'+t.id;
            const old = await window.teosShell.getState();
            const res = await window.teosShell.applyEraToGnome(id,old.md3Palette,old.ios26IconMode,state.fluentMode || old.fluentMode,state.mode,state.accentColor ?? old.accentColor,state.classicStartStyle ?? old.classicStartStyle);
            if (!res.ok) throw new Error('Some system settings failed; use Classic Shell to restore an era.');
            await window.teosShell.setState({era:id,legacyMode:id==='teos-legacy',prideMode:state.mode});
            state.selected=t.id; save(); $('theme-dialog').close(); render();
            toast((res.sddmSynced || res.sddmSkipped) ? 'Theme applied.' : 'Desktop applied; login sync unavailable.');
        } catch(err) { toast(String(err.message||err)); }
        finally { applying=false; b.disabled=false; b.textContent='Apply theme'; }
    }
    if (b.dataset.action==='studio-save') {
        b.disabled=true;
        try { const t=await window.teosShell.saveTheme($('studio-name').value.trim(),[0,1,2].map(i=>$('studio-'+i).value)); themes.push(t); render(); toast('Theme saved'); }
        catch(e){toast(String(e.message||e));} finally{b.disabled=false;}
    }
    if (b.dataset.launch) {
        const res = await window.teosShell.launchApp(b.dataset.launch);
        if (!res.ok) toast(res.error||'Unable to launch');
    }

    if (b.id==="mode" || b.dataset.action==="mode") {
        if (applying || colorSwitching) return;

        colorSwitching = true;

        const previous = state.mode;
        const next = previous === "dark"
            ? "light" : "dark";

        state.mode = next;
        save();
        appearance();
        render();

        try {
            await window.teosShell.setColorMode(next);
            await window.teosShell.setState({
                prideMode: next
            });
        } catch (error) {
            await syncSystemColor();
            toast(String(error.message || error));
        } finally {
            colorSwitching = false;
        }
    }

    if (b.dataset.action==="motion") {
        state.motion = !state.motion;
        save();
        appearance();
        render();
    }

    if (b.dataset.accent !== undefined) {
        const val = b.dataset.accent;
        state.accentColor = val; save();
        if (val) document.documentElement.style.setProperty('--accent', val);
        else document.documentElement.style.removeProperty('--accent');
        render();
        try {
            const old = await window.teosShell.getState();
            await window.teosShell.setState({ accentColor: val });
            const res = await window.teosShell.applyEraToGnome(old.era, old.md3Palette, old.ios26IconMode, old.fluentMode, state.mode, val, old.classicStartStyle);
            toast(res.ok ? (val ? `Accent: ${val}` : 'Accent: Auto') : 'Accent saved');
        } catch (err) { toast(String(err.message || err)); }
    }
    if (b.dataset.classicStart) {
        const style = b.dataset.classicStart;
        state.classicStartStyle = style; save(); render();
        try {
            const old = await window.teosShell.getState();
            await window.teosShell.setState({ classicStartStyle: style });
            if (old.era === 'win-classic') {
                await window.teosShell.applyEraToGnome('win-classic', old.md3Palette, old.ios26IconMode, old.fluentMode, state.mode, old.accentColor, style);
            }
            toast(`Classic Start: ${style.toUpperCase()}`);
        } catch (err) { toast(String(err.message || err)); }
    }
    if (b.dataset.fluent) {
        const fm = b.dataset.fluent;
        state.fluentMode = fm; save(); render();
        try {
            const old = await window.teosShell.getState();
            await window.teosShell.setState({ fluentMode: fm });
            if (old.era === 'win-fluent') {
                await window.teosShell.applyEraToGnome('win-fluent', old.md3Palette, old.ios26IconMode, fm, state.mode, old.accentColor, old.classicStartStyle);
            }
            toast(fm === 'win10' ? 'Windows 10 (Fluent + Metro)' : 'Windows 11 (Fluent)');
        } catch (err) { toast(String(err.message || err)); }
    }
    if (b.dataset.action==="close") {
        $("theme-dialog").close();
    }
});

$("search").addEventListener("input",e=>{
    state.query = e.target.value.trim();
    render();
});

appearance();
render();
document.addEventListener("change", async e => {
    if (e.target && e.target.id === "shell2-accent-picker") {
        const val = e.target.value;
        state.accentColor = val; save();
        document.documentElement.style.setProperty('--accent', val);
        render();
        try {
            const old = await window.teosShell.getState();
            await window.teosShell.setState({ accentColor: val });
            await window.teosShell.applyEraToGnome(old.era, old.md3Palette, old.ios26IconMode, old.fluentMode, state.mode, val, old.classicStartStyle);
            toast(`Accent: ${val}`);
        } catch (err) { toast(String(err.message || err)); }
    }
});

window.teosShell.listThemes().then(items=>{themes.push(...items);render();}).catch(console.warn);
window.teosShell.getState().then(s=>{
    state.selected=String(s.era).replace(/^pride-/,'');
    state.accentColor=s.accentColor||'';
    state.classicStartStyle=s.classicStartStyle||'2000';
    state.fluentMode=s.fluentMode||'win11';
    if (state.accentColor) document.documentElement.style.setProperty('--accent', state.accentColor);
    render();
}).catch(()=>{});


// Synchronize with GNOME Settings.

let colorSwitching = false;

async function syncSystemColor() {
    try {
        const mode =
            await window.teosShell.getColorMode();

        if (state.mode !== mode) {
            state.mode = mode;
            save();
            appearance();
            render();
        }
    } catch (error) {
        console.warn("Color sync:", error);
    }
}

syncSystemColor();

window.addEventListener("focus", () => {
    if (!colorSwitching && !applying)
        syncSystemColor();
});

setInterval(() => {
    if (!document.hidden &&
        !colorSwitching &&
        !applying)
        syncSystemColor();
}, 500);
