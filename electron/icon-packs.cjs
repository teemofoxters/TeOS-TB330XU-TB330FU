const fs = require('fs');
const path = require('path');
const os = require('os');

const ICONS_ROOT = path.join(os.homedir(), '.local', 'share', 'icons');

const ERA_ICON_PALETTES = {
  'win8-classic': { folder1: '#F7C948', folder2: '#DF9F1A', shape: 'square', accent: '#E08A00', dark: false },
  'win8-reborn':  { folder1: '#38BDF8', folder2: '#0284C7', shape: 'rounded', accent: '#28A8FF', dark: true },
  'win-classic':  { folder1: '#F2D06B', folder2: '#C89E28', shape: 'classic', accent: '#000080', dark: false },
  'win-aero':     { folder1: '#F7D87C', folder2: '#2B8BE6', shape: 'glossy', accent: '#1E88E5', dark: false },
  'win-fluent':   { folder1: '#FAD566', folder2: '#E5A928', shape: 'rounded', accent: '#0067C0', dark: false },
  'osx-mavericks':{ folder1: '#72B4F5', folder2: '#3B82D6', shape: 'glossy', accent: '#2B7DE9', dark: false },
  'osx-yosemite': { folder1: '#6EC1FF', folder2: '#3B97E8', shape: 'rounded', accent: '#007AFF', dark: false },
  'macos-9':      { folder1: '#9999CC', folder2: '#666699', shape: 'classic', accent: '#666699', dark: false },
  'serenity-os':  { folder1: '#D4A857', folder2: '#7A283B', shape: 'classic', accent: '#7A283B', dark: false },
  'ios-7':        { folder1: '#5AC8FA', folder2: '#007AFF', shape: 'squircle', accent: '#007AFF', dark: false },
  'ios-26':       { folder1: '#56CCF2', folder2: '#2F80ED', shape: 'glass', accent: '#38BDF8', dark: true },
  'light':        { folder1: '#60A5FA', folder2: '#2563EB', shape: 'rounded', accent: '#2563EB', dark: false },
  'md3':          { folder1: '#D2E7F4', folder2: '#B8D8EC', shape: 'circle', accent: '#164663', dark: false },
  'teos-legacy':  { folder1: '#00A8E8', folder2: '#0F2B4C', shape: 'square', accent: '#00A8E8', dark: true }
};

function folderSvg(p, glyph = '') {
  const rx = p.shape === 'square' || p.shape === 'classic' ? 2 : (p.shape === 'pill' ? 18 : 12);
  const stroke = p.shape === 'classic' ? 'stroke="#333" stroke-width="3"' : (p.shape === 'glass' ? 'stroke="rgba(255,255,255,0.55)" stroke-width="2.5"' : '');
  const gloss = (p.shape === 'glossy' || p.shape === 'glass')
    ? `<rect x="14" y="34" width="100" height="32" rx="${rx}" fill="#ffffff" fill-opacity="0.22"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.folder1}"/><stop offset="100%" stop-color="${p.folder2}"/></linearGradient></defs>
  <path d="M12,32 C12,24 18,20 26,20 L50,20 L60,32 L106,32 C112,32 116,36 116,42 L116,102 C116,108 112,112 106,112 L22,112 C16,112 12,108 12,102 Z" fill="url(#fg)" ${stroke}/>
  ${gloss}
  ${glyph}
</svg>`;
}

function appBadgeSvg(p, c1, c2, symbol) {
  const rx = p.shape === 'circle' ? 56 : (p.shape === 'square' || p.shape === 'classic' ? 4 : (p.shape === 'pill' ? 36 : 26));
  const stroke = p.shape === 'classic' ? 'stroke="#222" stroke-width="3"' : (p.shape === 'glass' ? 'stroke="rgba(255,255,255,0.5)" stroke-width="2.5"' : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs><linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
  <rect x="8" y="8" width="112" height="112" rx="${rx}" fill="url(#ag)" ${stroke}/>
  ${symbol}
</svg>`;
}

function ensureEraIconTheme(eraId, opts = {}) {
  const base = ERA_ICON_PALETTES[eraId] || ERA_ICON_PALETTES['ios-26'];
  const p = { ...base };
  if (eraId === 'md3' && opts.md3Accent) {
    p.folder1 = opts.md3Accent;
    p.folder2 = opts.md3Dark || base.folder2;
    p.accent = opts.md3Accent;
  }
  if (eraId === 'ios-26' && opts.ios26IconMode === 'dark') {
    p.folder1 = '#1f2937';
    p.folder2 = '#0f172a';
  } else if (eraId === 'ios-26' && opts.ios26IconMode === 'clear') {
    p.folder1 = 'rgba(255,255,255,0.34)';
    p.folder2 = 'rgba(148,163,184,0.28)';
  }

  const themeName = `TeOS-${eraId}`;
  const themeDir = path.join(ICONS_ROOT, themeName);
  const placesDir = path.join(themeDir, 'scalable', 'places');
  const appsDir = path.join(themeDir, 'scalable', 'apps');
  const actionsDir = path.join(themeDir, 'scalable', 'actions');

  fs.mkdirSync(placesDir, { recursive: true });
  fs.mkdirSync(appsDir, { recursive: true });
  fs.mkdirSync(actionsDir, { recursive: true });

  const indexTheme = `[Icon Theme]
Name=${themeName}
Comment=TeOS 1.0 Era Icon Theme (${eraId})
Inherits=Yaru,Adwaita,hicolor
Directories=scalable/places,scalable/apps,scalable/actions

[scalable/places]
Size=128
MinSize=16
MaxSize=256
Context=Places
Type=Scalable

[scalable/apps]
Size=128
MinSize=16
MaxSize=256
Context=Applications
Type=Scalable

[scalable/actions]
Size=128
MinSize=16
MaxSize=256
Context=Actions
Type=Scalable
`;
  fs.writeFileSync(path.join(themeDir, 'index.theme'), indexTheme, 'utf8');

  // Core folders & places
  const baseFolder = folderSvg(p);
  for (const name of ['folder', 'inode-directory', 'folder-documents', 'folder-download', 'folder-music', 'folder-pictures', 'folder-videos', 'folder-publicshare', 'folder-templates']) {
    fs.writeFileSync(path.join(placesDir, `${name}.svg`), baseFolder, 'utf8');
  }
  fs.writeFileSync(
    path.join(placesDir, 'user-home.svg'),
    folderSvg(p, '<path d="M44,78 L64,60 L84,78 L84,98 L44,98 Z" fill="#ffffff" fill-opacity="0.88"/>'),
    'utf8'
  );
  fs.writeFileSync(
    path.join(placesDir, 'user-desktop.svg'),
    appBadgeSvg(p, p.folder1, p.folder2, '<rect x="26" y="34" width="76" height="54" rx="6" fill="none" stroke="#fff" stroke-width="6"/><line x1="46" y1="98" x2="82" y2="98" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
    'utf8'
  );
  fs.writeFileSync(
    path.join(placesDir, 'user-trash.svg'),
    appBadgeSvg(p, '#94a3b8', '#475569', '<path d="M40,42 L88,42 L82,98 L46,98 Z" fill="none" stroke="#fff" stroke-width="6"/><line x1="34" y1="36" x2="94" y2="36" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
    'utf8'
  );

  // Core GNOME / system apps
  const filesSvg = appBadgeSvg(p, p.folder1, p.folder2, '<rect x="30" y="38" width="68" height="52" rx="8" fill="#ffffff" fill-opacity="0.9"/><rect x="30" y="32" width="32" height="14" rx="4" fill="#ffffff" fill-opacity="0.75"/>');
  fs.writeFileSync(path.join(appsDir, 'org.gnome.Nautilus.svg'), filesSvg, 'utf8');
  fs.writeFileSync(path.join(appsDir, 'system-file-manager.svg'), filesSvg, 'utf8');

  const settingsSvg = appBadgeSvg(p, '#64748b', '#334155', '<circle cx="64" cy="64" r="24" fill="none" stroke="#ffffff" stroke-width="10"/><circle cx="64" cy="64" r="8" fill="#ffffff"/>');
  fs.writeFileSync(path.join(appsDir, 'org.gnome.Settings.svg'), settingsSvg, 'utf8');
  fs.writeFileSync(path.join(appsDir, 'preferences-system.svg'), settingsSvg, 'utf8');

  const termSvg = appBadgeSvg(p, '#1e293b', '#020617', '<polyline points="34,46 54,64 34,82" fill="none" stroke="#38bdf8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><line x1="62" y1="82" x2="92" y2="82" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>');
  fs.writeFileSync(path.join(appsDir, 'org.gnome.Console.svg'), termSvg, 'utf8');
  fs.writeFileSync(path.join(appsDir, 'utilities-terminal.svg'), termSvg, 'utf8');

  const appsGridSvg = appBadgeSvg(p, p.folder1, p.folder2, '<circle cx="42" cy="42" r="9" fill="#fff"/><circle cx="64" cy="42" r="9" fill="#fff"/><circle cx="86" cy="42" r="9" fill="#fff"/><circle cx="42" cy="64" r="9" fill="#fff"/><circle cx="64" cy="64" r="9" fill="#fff"/><circle cx="86" cy="64" r="9" fill="#fff"/><circle cx="42" cy="86" r="9" fill="#fff"/><circle cx="64" cy="86" r="9" fill="#fff"/><circle cx="86" cy="86" r="9" fill="#fff"/>');
  fs.writeFileSync(path.join(actionsDir, 'view-app-grid-symbolic.svg'), appsGridSvg, 'utf8');

  return themeName;
}

module.exports = {
  ensureEraIconTheme
};
