const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { ensureEraIconTheme } = require('./icon-packs.cjs');
const wp = require('./wallpapers.cjs');
const { BLUR_UUID, CHROME_UUID, writeBlurGlassExtension, writeDesktopChromeExtension } = require('./extensions-bundle.cjs');

const ERA_BLUR_RULES = {
  'win-classic': { blurRadius: 0, panelBlur: false },
  'win8-classic': { blurRadius: 0, panelBlur: false },
  'macos-9': { blurRadius: 0, panelBlur: false },
  'serenity-os': { blurRadius: 0, panelBlur: false },
  'teos-legacy': { blurRadius: 0, panelBlur: false },
  'win8-reborn': { blurRadius: 10, panelBlur: true },
  'md3': { blurRadius: 10, panelBlur: true },
  'osx-mavericks': { blurRadius: 14, panelBlur: true },
  'win-aero': { blurRadius: 24, panelBlur: true },
  'light': { blurRadius: 24, panelBlur: true },
  'win-fluent': { blurRadius: 28, panelBlur: true },
  'osx-yosemite': { blurRadius: 28, panelBlur: true },
  'ios-7': { blurRadius: 28, panelBlur: true },
  'ios-26': { blurRadius: 36, panelBlur: false }
};

const HOME = os.homedir();
const TEOS_SHARE = path.join(HOME, '.local', 'share', 'teos');
const WALLPAPER_DIR = path.join(TEOS_SHARE, 'wallpapers');
const ACTIVE_SHELL_CSS = path.join(TEOS_SHARE, 'active-shell-theme.css');
const ACTIVE_ERA_JSON = path.join(TEOS_SHARE, 'active-era.json');
const APPLE_SVG_PATH = path.join(TEOS_SHARE, 'apple-logo.svg');
const THEMES_ROOT = path.join(HOME, '.local', 'share', 'themes');
const ICONS_ROOT = path.join(HOME, '.local', 'share', 'icons');
const EXT_UUID = 'teos-theme-engine@teos';
const METRO_UUID = 'teos-metro-controls@teos';

function resolveCommunityTheme(eraId, opts = {}) {
  const isIos26Dark = eraId === 'ios-26' && opts.ios26IconMode === 'dark';
  const isWin10 = eraId === 'win-fluent' && opts.fluentMode === 'win10';
  const map = {
    'win-classic':   { gtk: 'Chicago95',      icons: 'Chicago95',   importGtk: true },
    'serenity-os':   { gtk: 'Chicago95',      icons: 'Chicago95',   importGtk: true },
    'win-aero':      { gtk: 'Windows-7',      icons: 'Fluent',      importGtk: true },
    'win8-classic':  { gtk: 'Windows-8.1',    icons: 'Fluent',      importGtk: true },
    'win8-reborn':   { gtk: 'Fluent-Dark',    icons: 'Fluent-dark', importGtk: true },
    'win-fluent':    { gtk: isWin10 ? 'Fluent-Dark' : 'Fluent-Light', icons: isWin10 ? 'Fluent-dark' : 'Fluent', importGtk: true },
    'osx-mavericks': { gtk: 'WhiteSur-Light', icons: 'WhiteSur',    importGtk: true },
    'osx-yosemite':  { gtk: 'WhiteSur-Light', icons: 'WhiteSur',    importGtk: true },
    'macos-9':       { gtk: 'Chicago95',      icons: null,          importGtk: true },
    'ios-7':         { gtk: 'WhiteSur-Light', icons: 'WhiteSur',    importGtk: true },
    'ios-26':        { gtk: isIos26Dark ? 'MacTahoe-Dark' : 'MacTahoe-Light', icons: isIos26Dark ? 'WhiteSur-dark' : 'WhiteSur', importGtk: true, gtkFallback: isIos26Dark ? 'WhiteSur-Dark' : 'WhiteSur-Light' },
    'md3':           { gtk: null,             icons: 'Tela-circle', importGtk: false },
    'light':         { gtk: null,             icons: 'Fluent',      importGtk: false },
    'teos-legacy':   { gtk: null,             icons: null,          importGtk: false }
  };
  const entry = map[eraId] || {};
  let gtkName = null;
  if (entry.gtk && fs.existsSync(path.join(THEMES_ROOT, entry.gtk))) {
    gtkName = entry.gtk;
  } else if (entry.gtkFallback && fs.existsSync(path.join(THEMES_ROOT, entry.gtkFallback))) {
    gtkName = entry.gtkFallback;
  }
  let iconName = null;
  if (entry.icons && fs.existsSync(path.join(ICONS_ROOT, entry.icons, 'index.theme'))) {
    iconName = entry.icons;
  } else if (entry.icons && entry.icons.endsWith('-dark')) {
    const base = entry.icons.replace(/-dark$/, '');
    if (fs.existsSync(path.join(ICONS_ROOT, base, 'index.theme'))) iconName = base;
  }
  return { gtkName, iconName, importGtk: Boolean(entry.importGtk && gtkName) };
}

function ensureAppleLogoSvg(dark = false) {
  fs.mkdirSync(TEOS_SHARE, { recursive: true });
  const fill = dark ? '#ffffff' : '#111111';
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" width="16" height="16">
  <path fill="${fill}" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>
</svg>`;
  fs.writeFileSync(APPLE_SVG_PATH, svg, 'utf8');
}
const EXT_DIR = path.join(HOME, '.local', 'share', 'gnome-shell', 'extensions', EXT_UUID);
const GTK3_CSS = path.join(HOME, '.config', 'gtk-3.0', 'gtk.css');
const GTK4_CSS = path.join(HOME, '.config', 'gtk-4.0', 'gtk.css');
const MARKER_START = '/* TEOS-THEME-START */';
const MARKER_END = '/* TEOS-THEME-END */';

const MD3_PALETTES = {
  violet: { accent: '#6750A4', accentLight: '#D0BCFF', accentFg: '#21005D', bg1: '#1d1633', bg2: '#3f2e6d', bg3: '#7c5cbf', surface: '#211b2e', winBg: '#16121f', headerBg: '#261f36', yaru: 'Yaru-purple-dark' },
  ocean:  { accent: '#006494', accentLight: '#7CC6FE', accentFg: '#042033', bg1: '#071d2c', bg2: '#0f4c75', bg3: '#3282b8', surface: '#0e2536', winBg: '#091824', headerBg: '#112e42', yaru: 'Yaru-blue-dark' },
  forest: { accent: '#2E6B3E', accentLight: '#8BE0A4', accentFg: '#062111', bg1: '#0c2013', bg2: '#1f4d2e', bg3: '#4c956c', surface: '#14291b', winBg: '#0d1b12', headerBg: '#183321', yaru: 'Yaru-viridian-dark' },
  sunset: { accent: '#C85A17', accentLight: '#FFB599', accentFg: '#381004', bg1: '#2a120a', bg2: '#7a2e16', bg3: '#e07a5f', surface: '#2e1710', winBg: '#1e0f0a', headerBg: '#3a1d13', yaru: 'Yaru-bark-dark' },
  rose:   { accent: '#A8385D', accentLight: '#FFB1C8', accentFg: '#3B081B', bg1: '#290d18', bg2: '#6e1f3d', bg3: '#c85a82', surface: '#2d121d', winBg: '#1d0b12', headerBg: '#3b1625', yaru: 'Yaru-magenta-dark' },
  mono:   { accent: '#5E636B', accentLight: '#D4D7DD', accentFg: '#111214', bg1: '#141517', bg2: '#2d3036', bg3: '#5a5f69', surface: '#1e2024', winBg: '#141518', headerBg: '#25272c', yaru: 'Yaru-dark' }
};

const ERA_SPECS = {
  'win8-classic': {
    dark: false, yaru: 'Yaru-bark',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 40, dockBg: '#7a591c', dockOpacity: 0.82,
    buttonLayout: ':minimize,maximize,close',
    accent: '#E08A00', accentFg: '#ffffff',
    winBg: '#f5f5f5', winFg: '#111111', viewBg: '#ffffff', cardBg: '#fff8e6',
    headerBg: '#f2a900', headerFg: '#1a1200',
    panelBg: 'rgba(118, 84, 22, 0.84)', panelFg: '#ffffff', panelBorder: 'rgba(255, 226, 150, 0.38)',
    popupBg: '#1a1a1a', popupFg: '#ffffff', popupBorder: '#f2a900',
    radiusWin: 0, radiusBtn: 0, radiusDock: 0, radiusPopup: 0,
    styleKind: 'win8-desktop', taskbar: true,
    wallpaper: () => wp.svgWin81Wallpaper()
  },
  'win8-reborn': {
    dark: true, yaru: 'Yaru-blue-dark',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 42, dockBg: '#0d2644', dockOpacity: 0.88,
    buttonLayout: ':minimize,maximize,close',
    accent: '#28A8FF', accentFg: '#031526',
    winBg: '#0b1b30', winFg: '#f0f7ff', viewBg: '#102540', cardBg: '#163254',
    headerBg: 'linear-gradient(135deg, #0d2b52, #14447d)', headerFg: '#ffffff',
    panelBg: 'rgba(9, 25, 48, 0.86)', panelFg: '#f0f7ff', panelBorder: 'rgba(56, 189, 248, 0.28)',
    popupBg: 'rgba(12, 32, 58, 0.94)', popupFg: '#f0f7ff', popupBorder: 'rgba(56, 189, 248, 0.35)',
    radiusWin: 14, radiusBtn: 10, radiusDock: 0, radiusPopup: 16,
    styleKind: 'modern', taskbar: true,
    wallpaper: () => wp.svgWaveWallpaper('#dceeff','#b6d9ff','#7cb9ef','#eaf6ff')
  },
  'win-classic': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 38, dockBg: '#d4d0c8', dockOpacity: 1.0,
    buttonLayout: ':minimize,maximize,close',
    accent: '#0a246a', accentFg: '#ffffff',
    winBg: '#d4d0c8', winFg: '#000000', viewBg: '#ffffff', cardBg: '#e4e0d8',
    headerBg: 'linear-gradient(90deg, #0a246a, #a6caf0)', headerFg: '#ffffff',
    panelBg: '#d4d0c8', panelFg: '#000000', panelBorder: '#808080',
    popupBg: '#d4d0c8', popupFg: '#000000', popupBorder: '#404040',
    radiusWin: 0, radiusBtn: 0, radiusDock: 0, radiusPopup: 0,
    styleKind: 'classic-3d', taskbar: true,
    wallpaper: () => wp.svgWin2000Wallpaper()
  },
  'win-aero': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 44, dockBg: '#1b5f9e', dockOpacity: 0.72,
    buttonLayout: ':minimize,maximize,close',
    accent: '#1E88E5', accentFg: '#ffffff',
    winBg: '#e4f1fb', winFg: '#0a1f33', viewBg: '#ffffff', cardBg: '#eef7fe',
    headerBg: 'linear-gradient(180deg, rgba(168,218,255,0.95) 0%, rgba(105,180,242,0.92) 48%, rgba(65,152,226,0.94) 52%, rgba(125,198,250,0.92) 100%)', headerFg: '#061a2e',
    panelBg: 'linear-gradient(180deg, rgba(40,108,175,0.88), rgba(16,66,118,0.88))', panelFg: '#ffffff', panelBorder: 'rgba(255,255,255,0.55)',
    popupBg: 'rgba(246, 250, 255, 0.96)', popupFg: '#0a1f33', popupBorder: 'rgba(120, 190, 245, 0.95)',
    radiusWin: 10, radiusBtn: 5, radiusDock: 0, radiusPopup: 10,
    styleKind: 'aero', taskbar: true,
    wallpaper: () => wp.svgWin7AeroWallpaper()
  },
  'win-fluent': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 42, dockBg: '#eef3f9', dockOpacity: 0.92,
    buttonLayout: ':minimize,maximize,close',
    accent: '#0067C0', accentFg: '#ffffff',
    winBg: '#f3f6fb', winFg: '#111827', viewBg: '#ffffff', cardBg: '#ffffff',
    headerBg: '#edf2f8', headerFg: '#111827',
    panelBg: 'rgba(243, 246, 251, 0.90)', panelFg: '#111827', panelBorder: 'rgba(15, 23, 42, 0.10)',
    popupBg: 'rgba(248, 250, 253, 0.96)', popupFg: '#111827', popupBorder: 'rgba(15, 23, 42, 0.12)',
    radiusWin: 12, radiusBtn: 6, radiusDock: 0, radiusPopup: 12,
    styleKind: 'fluent', taskbar: true,
    wallpaper: (opts) => (opts?.fluentMode === 'win10' ? wp.svgWin10HeroWallpaper() : wp.svgWin11BloomWallpaper())
  },
  'osx-mavericks': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: false, dockSize: 48, dockBg: '#cfd7e0', dockOpacity: 0.84,
    buttonLayout: 'close,minimize,maximize:',
    accent: '#2B7DE9', accentFg: '#ffffff',
    winBg: '#e8eaed', winFg: '#111111', viewBg: '#ffffff', cardBg: '#f2f3f5',
    headerBg: 'linear-gradient(180deg, #e9e9e9 0%, #c8c8c8 100%)', headerFg: '#222222',
    panelBg: 'linear-gradient(180deg, #f3f3f3 0%, #d4d4d4 100%)', panelFg: '#111111', panelBorder: '#a0a0a0',
    popupBg: 'rgba(242, 244, 247, 0.96)', popupFg: '#111111', popupBorder: '#9ea4ad',
    radiusWin: 8, radiusBtn: 5, radiusDock: 10, radiusPopup: 8,
    styleKind: 'macos',
    wallpaper: () => wp.svgMavericksWaveWallpaper()
  },
  'osx-yosemite': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: false, dockSize: 48, dockBg: '#ece7f2', dockOpacity: 0.78,
    buttonLayout: 'close,minimize,maximize:',
    accent: '#007AFF', accentFg: '#ffffff',
    winBg: '#f5f4f8', winFg: '#18181b', viewBg: '#ffffff', cardBg: '#fbfafc',
    headerBg: 'linear-gradient(180deg, #f2f1f5 0%, #e5e3eb 100%)', headerFg: '#18181b',
    panelBg: 'rgba(246, 244, 250, 0.84)', panelFg: '#18181b', panelBorder: 'rgba(0, 0, 0, 0.12)',
    popupBg: 'rgba(248, 246, 252, 0.94)', popupFg: '#18181b', popupBorder: 'rgba(0, 0, 0, 0.14)',
    radiusWin: 12, radiusBtn: 8, radiusDock: 16, radiusPopup: 14,
    styleKind: 'macos',
    wallpaper: () => wp.svgYosemiteHalfDomeWallpaper()
  },
  'macos-9': {
    dark: false, yaru: 'Yaru-purple',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 38, dockBg: '#dddddd', dockOpacity: 1.0,
    buttonLayout: 'close,minimize,maximize:',
    accent: '#666699', accentFg: '#ffffff',
    winBg: '#dddddd', winFg: '#000000', viewBg: '#ffffff', cardBg: '#e8e8e8',
    headerBg: 'repeating-linear-gradient(180deg, #cccccc 0px, #cccccc 1px, #eeeeee 1px, #eeeeee 3px)', headerFg: '#000000',
    panelBg: '#dddddd', panelFg: '#000000', panelBorder: '#222222',
    popupBg: '#dddddd', popupFg: '#000000', popupBorder: '#222222',
    radiusWin: 2, radiusBtn: 2, radiusDock: 0, radiusPopup: 0,
    styleKind: 'platinum',
    wallpaper: () => wp.svgMacOS9Wallpaper()
  },
  'serenity-os': {
    dark: false, yaru: 'Yaru-red',
    dockPosition: 'BOTTOM', dockExtend: true, dockSize: 38, dockBg: '#d4d0c8', dockOpacity: 1.0,
    buttonLayout: ':minimize,maximize,close',
    accent: '#7A283B', accentFg: '#ffffff',
    winBg: '#d4d0c8', winFg: '#111111', viewBg: '#ffffff', cardBg: '#e2ded6',
    headerBg: 'linear-gradient(90deg, #7a283b, #a83b54)', headerFg: '#ffffff',
    panelBg: '#d4d0c8', panelFg: '#111111', panelBorder: '#7c7870',
    popupBg: '#d4d0c8', popupFg: '#111111', popupBorder: '#504c46',
    radiusWin: 0, radiusBtn: 0, radiusDock: 0, radiusPopup: 0,
    styleKind: 'classic-3d',
    wallpaper: () => wp.svgSolidPattern('#3b6e6c', '#2e5957')
  },
  'ios-7': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: false, dockSize: 50, dockBg: '#e6f1fc', dockOpacity: 0.72,
    buttonLayout: 'close,minimize,maximize:',
    accent: '#007AFF', accentFg: '#ffffff',
    winBg: '#f7f9fc', winFg: '#0f172a', viewBg: '#ffffff', cardBg: '#ffffff',
    headerBg: '#f7f9fc', headerFg: '#007aff',
    panelBg: 'rgba(247, 250, 255, 0.78)', panelFg: '#0f172a', panelBorder: 'rgba(0, 122, 255, 0.18)',
    popupBg: 'rgba(246, 250, 255, 0.90)', popupFg: '#0f172a', popupBorder: 'rgba(255, 255, 255, 0.65)',
    radiusWin: 16, radiusBtn: 12, radiusDock: 20, radiusPopup: 18,
    styleKind: 'macos',
    wallpaper: () => wp.svgIos7BokehWallpaper()
  },
  'ios-26': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: false, dockSize: 52, dockBg: '#d9eef8', dockOpacity: 0.56,
    buttonLayout: 'close,minimize,maximize:',
    accent: '#0A84FF', accentFg: '#ffffff',
    winBg: '#eef6fb', winFg: '#0c1b2e', viewBg: '#f7fbff', cardBg: 'rgba(255,255,255,0.72)',
    headerBg: 'linear-gradient(180deg, rgba(242,250,255,0.92), rgba(218,238,250,0.88))', headerFg: '#0c1b2e',
    panelBg: 'rgba(235, 246, 255, 0.64)', panelFg: '#0c1b2e', panelBorder: 'rgba(255, 255, 255, 0.72)',
    popupBg: 'rgba(238, 247, 255, 0.86)', popupFg: '#0c1b2e', popupBorder: 'rgba(255, 255, 255, 0.78)',
    radiusWin: 26, radiusBtn: 999, radiusDock: 30, radiusPopup: 28,
    styleKind: 'liquid-glass',
    wallpaper: () => wp.svgIos26LiquidWallpaper()
  },
  'light': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: false, dockSize: 46, dockBg: '#f5f7fb', dockOpacity: 0.86,
    buttonLayout: ':minimize,maximize,close',
    accent: '#2563EB', accentFg: '#ffffff',
    winBg: '#f4f7fc', winFg: '#0f172a', viewBg: '#ffffff', cardBg: '#ffffff',
    headerBg: '#eef3fb', headerFg: '#0f172a',
    panelBg: 'rgba(248, 250, 255, 0.88)', panelFg: '#0f172a', panelBorder: 'rgba(15, 23, 42, 0.08)',
    popupBg: 'rgba(255, 255, 255, 0.96)', popupFg: '#0f172a', popupBorder: 'rgba(15, 23, 42, 0.10)',
    radiusWin: 16, radiusBtn: 10, radiusDock: 20, radiusPopup: 16,
    styleKind: 'modern',
    wallpaper: () => wp.svgWaveWallpaper('#dce8fa', '#b7d4f6', '#8ab8f2', '#eef4fc')
  },
  'md3': {
    dark: false, yaru: 'Yaru-blue',
    dockPosition: 'BOTTOM', dockExtend: false, dockSize: 50, dockBg: '#d8e8f2', dockOpacity: 0.86,
    buttonLayout: ':minimize,maximize,close',
    accent: '#2C6485', accentFg: '#ffffff',
    winBg: '#eef4f8', winFg: '#142029', viewBg: '#f8fbfd', cardBg: '#dfedf5',
    headerBg: '#e2edf5', headerFg: '#142029',
    panelBg: 'rgba(232, 241, 248, 0.84)', panelFg: '#142029', panelBorder: 'rgba(44, 100, 133, 0.18)',
    popupBg: '#e5eff6', popupFg: '#142029', popupBorder: 'rgba(44, 100, 133, 0.24)',
    radiusWin: 28, radiusBtn: 999, radiusDock: 30, radiusPopup: 28,
    styleKind: 'md3',
    wallpaper: (opts) => {
      const p = MD3_PALETTES[opts?.md3Palette] || MD3_PALETTES.ocean;
      return wp.svgPixelTabletWallpaper(p);
    }
  },
  'teos-legacy': {
    dark: true, yaru: 'Yaru-blue-dark',
    dockPosition: 'LEFT', dockExtend: true, dockSize: 44, dockBg: '#08182b', dockOpacity: 0.95,
    buttonLayout: ':minimize,maximize,close',
    accent: '#00A8E8', accentFg: '#031524',
    winBg: '#081424', winFg: '#e6f4ff', viewBg: '#0c1e36', cardBg: '#102947',
    headerBg: '#0f2b4c', headerFg: '#e6f4ff',
    panelBg: '#061221', panelFg: '#e6f4ff', panelBorder: '#00a8e8',
    popupBg: '#091b30', popupFg: '#e6f4ff', popupBorder: '#00a8e8',
    radiusWin: 4, radiusBtn: 4, radiusDock: 0, radiusPopup: 4,
    styleKind: 'metro',
    wallpaper: () => wp.svgGridWallpaper('#081424', '#0f2b4c', '#184e77', 'linOS 1.0 · One System. Every Era')
  }
};

function svgWaveWallpaper(c1, c2, c3, c4) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="32%" r="55%">
      <stop offset="0%" stop-color="${c4}" stop-opacity="0.55"/><stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/><rect width="1920" height="1200" fill="url(#glow)"/>
  <path d="M0,760 C420,620 760,960 1240,780 C1560,660 1760,720 1920,640 L1920,1200 L0,1200 Z" fill="${c3}" fill-opacity="0.32"/>
  <path d="M0,880 C480,760 920,1080 1440,860 C1680,760 1820,820 1920,790 L1920,1200 L0,1200 Z" fill="${c4}" fill-opacity="0.22"/>
</svg>`;
}

function svgBloomWallpaper(c1, c2, c3, c4) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient>
    <radialGradient id="petal1" cx="50%" cy="48%" r="42%">
      <stop offset="0%" stop-color="${c4}" stop-opacity="0.9"/><stop offset="65%" stop-color="${c3}" stop-opacity="0.65"/><stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <ellipse cx="960" cy="560" rx="560" ry="380" fill="url(#petal1)"/>
  <ellipse cx="800" cy="520" rx="340" ry="260" fill="${c3}" fill-opacity="0.35" transform="rotate(-18 800 520)"/>
  <ellipse cx="1140" cy="600" rx="360" ry="250" fill="${c4}" fill-opacity="0.28" transform="rotate(22 1140 600)"/>
</svg>`;
}

function svgMountainWallpaper(c1, c2, c3, c4) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c1}"/><stop offset="48%" stop-color="${c2}"/><stop offset="82%" stop-color="${c3}"/><stop offset="100%" stop-color="${c4}"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#sky)"/>
  <polygon points="0,1200 0,820 420,540 820,760 1280,460 1660,720 1920,620 1920,1200" fill="${c1}" fill-opacity="0.62"/>
  <polygon points="0,1200 0,940 520,720 1020,900 1540,680 1920,860 1920,1200" fill="${c1}" fill-opacity="0.82"/>
</svg>`;
}

function svgOrbWallpaper(c1, c2, c3, c4) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="60%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient>
    <radialGradient id="o1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${c4}" stop-opacity="0.78"/><stop offset="100%" stop-color="${c4}" stop-opacity="0"/></radialGradient>
    <radialGradient id="o2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${c3}" stop-opacity="0.72"/><stop offset="100%" stop-color="${c3}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <circle cx="520" cy="420" r="460" fill="url(#o1)"/>
  <circle cx="1420" cy="760" r="520" fill="url(#o2)"/>
  <circle cx="1160" cy="300" r="240" fill="#ffffff" fill-opacity="0.14"/>
</svg>`;
}

function svgGridWallpaper(c1, c2, c3, label) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="65%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient>
    <pattern id="grid" width="96" height="96" patternUnits="userSpaceOnUse">
      <path d="M 96 0 L 0 0 0 96" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/><rect width="1920" height="1200" fill="url(#grid)"/>
  <text x="960" y="1130" text-anchor="middle" fill="#ffffff" fill-opacity="0.22" font-family="sans-serif" font-size="22" letter-spacing="4">${label}</text>
</svg>`;
}

function svgWin81Wallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffb900"/>
      <stop offset="55%" stop-color="#f7ad00"/>
      <stop offset="100%" stop-color="#eaa000"/>
    </linearGradient>
    <linearGradient id="leftOrange" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#df5200"/>
      <stop offset="100%" stop-color="#ef6c00"/>
    </linearGradient>
    <linearGradient id="leftFacet" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f6c778"/>
      <stop offset="100%" stop-color="#e59724"/>
    </linearGradient>
    <linearGradient id="midOrange" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#f59b00"/>
      <stop offset="65%" stop-color="#e87900"/>
      <stop offset="100%" stop-color="#d45e00"/>
    </linearGradient>
    <linearGradient id="creamFace" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f2ebe2"/>
      <stop offset="100%" stop-color="#d9cec1"/>
    </linearGradient>
    <linearGradient id="creamShadow" x1="0" y1="0" x2="1" y2="0.5">
      <stop offset="0%" stop-color="#9e876d"/>
      <stop offset="100%" stop-color="#c2b29f"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <!-- Left sharp 3D folded orange pyramid -->
  <polygon points="0,295 315,465 0,985" fill="url(#leftOrange)"/>
  <polygon points="315,465 110,1200 0,1200 0,985" fill="url(#leftFacet)"/>
  <!-- Bottom-center golden-orange folded ridge -->
  <polygon points="110,1200 220,765 995,825 940,1200" fill="url(#midOrange)"/>
  <!-- Right cream/white 3D geometric triangle -->
  <polygon points="995,825 940,1200 1070,1200" fill="url(#creamShadow)"/>
  <polygon points="995,825 1785,1200 1070,1200" fill="url(#creamFace)"/>
  <!-- Crisp shadow edge along cream fold -->
  <polyline points="995,825 1785,1200" fill="none" stroke="#c88600" stroke-width="5" stroke-opacity="0.55"/>
</svg>`;
}

function svgSolidPattern(c1, c2) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="${c1}"/><rect width="2" height="2" fill="${c2}" fill-opacity="0.45"/>
    </pattern>
  </defs>
  <rect width="1920" height="1200" fill="url(#dots)"/>
</svg>`;
}

const pridePalettes = require('./pride-palettes.json');
const studio = require('./theme-studio.cjs');
function prideSpec(id, dark) {
  const t = pridePalettes.find(t => 'pride-' + t.id === id) || studio.list().find(t=>t.id===id);
  if (!t) return null;
  const accent = t.colors.find(c => !['#ffffff','#171717','#292929','#000000'].includes(c.toLowerCase())) || t.colors[0];
  const rgb = [1,3,5].map(i=>parseInt(accent.slice(i,i+2),16));
  const tint = (base, amount) => '#' + rgb.map(v=>Math.round(base*(1-amount)+v*amount).toString(16).padStart(2,'0')).join('');
  const fg = dark ? '#ffffff' : '#161616';
  const bg = tint(dark?18:250,.09), card = tint(dark?35:245,.13);
  return {...ERA_SPECS['light'], dark, yaru:dark?'Yaru-dark':'Yaru', accent, accentFg: (rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)>145?'#111111':'#ffffff',
    winBg:bg,winFg:fg,viewBg:bg,cardBg:card,headerBg:card,headerFg:fg,panelBg:bg,panelFg:fg,panelBorder:accent,popupBg:card,popupFg:fg,popupBorder:accent,dockBg:card,dockOpacity:.88,dockExtend:false,dockSize:44,taskbar:false,styleKind:'modern',radiusWin:18,radiusBtn:12,radiusDock:18,radiusPopup:18,
    wallpaper:()=>studio.wallpaper(t.colors,dark)};
}
function resolveSpec(eraId, opts = {}) {
  const pride = prideSpec(eraId, opts.prideMode !== 'light');
  if (pride) return pride;
  const base = ERA_SPECS[eraId] || ERA_SPECS['ios-26'];
  if (eraId === 'win8-classic' && opts.metroMode === 'dark') return {...base, dark:true, yaru:'Yaru-dark', winBg:'#202020',winFg:'#fafafa',viewBg:'#292929',cardBg:'#333333',headerBg:'#493300',headerFg:'#ffffff',dockBg:'#282828',panelBg:'#242424',panelFg:'#fafafa',popupBg:'#292929',popupFg:'#fafafa'};
  if (eraId === 'win8-reborn' && opts.metroMode === 'light') return {...base,dark:false,yaru:'Yaru-blue',winBg:'#edf5ff',winFg:'#14283f',viewBg:'#ffffff',cardBg:'#dcecff',headerBg:'#c6e2ff',headerFg:'#14283f',popupBg:'#edf5ff',popupFg:'#14283f',dockBg:'#a9cce9',panelBg:'#d5e8fa',panelFg:'#14283f',wallpaper:()=>wp.svgWaveWallpaper('#dceeff','#b6d9ff','#7cb9ef','#eaf6ff')};
  if (eraId === 'win-fluent' && opts.fluentMode === 'win10') {
    return {
      ...base,
      dark: true, yaru: 'Yaru-blue-dark',
      dockPosition: 'BOTTOM', dockExtend: true, dockSize: 42, dockBg: '#101010', dockOpacity: 0.94,
      accent: '#0078D7', accentFg: '#ffffff',
      winBg: '#181818', winFg: '#ffffff', viewBg: '#202020', cardBg: '#262626',
      headerBg: '#1f1f1f', headerFg: '#ffffff',
      panelBg: 'rgba(16, 16, 16, 0.94)', panelFg: '#ffffff', panelBorder: 'rgba(255,255,255,0.12)',
      popupBg: 'rgba(28, 28, 28, 0.96)', popupFg: '#ffffff', popupBorder: 'rgba(255,255,255,0.14)',
      radiusWin: 0, radiusBtn: 0, radiusDock: 0, radiusPopup: 0,
      styleKind: 'win10'
    };
  }
  if (eraId === 'ios-26' && opts.ios26IconMode === 'dark') {
    return {
      ...base,
      dark: true, yaru: 'Yaru-blue-dark',
      dockBg: '#101c2e', dockOpacity: 0.68,
      accent: '#38BDF8', accentFg: '#041424',
      winBg: '#0c182c', winFg: '#f1f7ff', viewBg: '#11213b', cardBg: '#162b4d',
      headerBg: 'linear-gradient(180deg, rgba(24,42,72,0.95), rgba(14,28,50,0.95))', headerFg: '#f1f7ff',
      panelBg: 'rgba(14, 26, 46, 0.72)', panelFg: '#f1f7ff', panelBorder: 'rgba(255,255,255,0.24)',
      popupBg: 'rgba(18, 32, 56, 0.90)', popupFg: '#f1f7ff', popupBorder: 'rgba(255,255,255,0.28)'
    };
  }
  if (eraId !== 'md3') return { ...base };
  const p = MD3_PALETTES[opts.md3Palette] || MD3_PALETTES.ocean;
  return {
    ...base,
    yaru: p.yaru.replace('-dark', ''),
    accent: p.accent,
    accentFg: '#ffffff',
    dockBg: '#d8e8f2',
    panelBorder: p.accent,
    popupBorder: p.accent
  };
}

function buildGnomeShellCss(spec) {
  const is3D = spec.styleKind === 'classic-3d' || spec.styleKind === 'platinum';
  const isGlass = spec.styleKind === 'liquid-glass' || spec.styleKind === 'aero';
  const dockShadow = is3D
    ? 'inset 0 2px 0 #ffffff, inset 0 -2px 0 #404040'
    : (isGlass ? '0 10px 30px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.45)' : '0 8px 24px rgba(0,0,0,0.32)');
  const panelShadow = is3D
    ? 'inset 0 -2px 0 #808080, inset 0 1px 0 #ffffff'
    : (isGlass ? 'inset 0 -1px 0 rgba(255,255,255,0.32)' : 'none');

  return `/* TeOS 1.0 Full GNOME Shell Theme (auto-generated) */
@import url("resource:///org/gnome/shell/theme/gnome-shell.css");

#panel {
  background: ${spec.panelBg};
  background-color: ${spec.panelBg};
  color: ${spec.panelFg};
  border-bottom: 1px solid ${spec.panelBorder};
  box-shadow: ${panelShadow};
  height: 34px;
  font-weight: 600;
}


/* TeOS permanent white clock */
#panel .clock-display,
#panel .clock-display .clock,
#panel .clock-display StLabel,
#panel #dateMenuButton,
#panel #dateMenuButton StLabel {
    color: #ffffff !important;
    opacity: 1;
}



/* TeOS language selection visibility */
.switcher-list .item-box:selected,
.switcher-list .item-box:highlighted,
.switcher-list .item-box:focus {
    background: #E08A00;
    background-color: #E08A00;
    color: #111111;
    border: 2px solid #9c6000;
    border-radius: 4px;
}

.switcher-list .item-box:selected StLabel,
.switcher-list .item-box:highlighted StLabel,
.switcher-list .item-box:focus StLabel {
    color: #111111;
    font-weight: bold;
}
/* TeOS adaptive input source switcher */
.switcher-list {
    background: ${spec.popupBg};
    color: ${spec.popupFg};
}

.switcher-list .item-box,
.switcher-list .item-box StLabel,
.switcher-list .input-source-switcher-symbol {
    color: ${spec.popupFg};
}

.switcher-list .item-box:selected,
.switcher-list .item-box:highlighted {
    background-color: ${spec.accent};
    color: #111111;
}

.switcher-list .item-box:selected StLabel,
.switcher-list .item-box:highlighted StLabel,
.switcher-list .item-box:selected .input-source-switcher-symbol {
    color: #111111;
}

#panel .panel-button {
  color: ${spec.panelFg};
  border-radius: ${Math.min(spec.radiusBtn, 16)}px;
  margin: 2px 3px;
}

/* Symbolic icons follow their local surface, including selected states. */
#panel .system-status-icon, #panel .panel-button StIcon,
.popup-menu-item StIcon, .quick-toggle StIcon,
.quick-menu-toggle StIcon, 
.search-entry StIcon, .message StIcon {
  color: inherit;
  -st-icon-style: requested;
}

#panel .panel-button:hover,
#panel .panel-button:active,
#panel .panel-button:checked {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}

.popup-menu-content,
.quick-settings,
.datemenu-popover,
.modal-dialog,
.osd-window,
.switcher-list {
  background-color: ${spec.popupBg};
  color: ${spec.popupFg};
  border: ${is3D ? '2px solid #404040' : `1px solid ${spec.popupBorder}`};
  border-radius: ${spec.radiusPopup}px;
  box-shadow: ${is3D ? 'inset 2px 2px 0 #ffffff, inset -2px -2px 0 #808080, 4px 4px 0 rgba(0,0,0,0.35)' : '0 14px 36px rgba(0,0,0,0.38)'};
}

.popup-menu-item {
  color: ${spec.popupFg};
  border-radius: ${Math.min(spec.radiusBtn, 14)}px;
}

.popup-menu-item:hover,
.popup-menu-item:active {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}


/* TeOS Update02 Quick Settings */

.quick-settings .quick-toggle,
.quick-settings .quick-menu-toggle,
.quick-settings .quick-toggle-arrow,
.quick-settings .quick-menu-toggle .quick-toggle,
.quick-settings .quick-menu-toggle .quick-toggle-arrow,
.quick-settings .icon-button,
.quick-settings .button {
  border-radius: ${Math.min(spec.radiusBtn, 18)}px;
  background-color: ${spec.dark ? '#363636' : '#e4e4e4'};
  background-image: none;
  color: ${spec.popupFg};
  border: 1px solid transparent;
  box-shadow: none;
}

.quick-settings .quick-menu-toggle {
  padding: 0;
  spacing: 0;
}

.quick-settings .quick-toggle:hover,
.quick-settings .quick-toggle-arrow:hover,
.quick-settings .icon-button:hover,
.quick-settings .button:hover {
  background-color: ${spec.dark ? '#484848' : '#d5d5d5'};
  color: ${spec.popupFg};
}

.quick-settings .quick-toggle:checked,
.quick-settings .quick-toggle:checked:hover,
.quick-settings .quick-toggle:checked:active,
.quick-settings .quick-menu-toggle:checked,
.quick-settings .quick-menu-toggle:checked:hover,
.quick-settings .quick-menu-toggle:checked .quick-toggle,
.quick-settings .quick-menu-toggle:checked .quick-toggle-arrow,
.quick-settings .quick-toggle-arrow:checked,
.quick-settings .quick-toggle-arrow:checked:hover {
  background-color: ${spec.accent};
  background-image: none;
  color: ${spec.accentFg};
  box-shadow: none;
}

.quick-settings .quick-menu-toggle .quick-toggle-arrow {
  border-radius: ${Math.min(spec.radiusBtn, 18)}px;
  border: 1px solid transparent;
}

.quick-settings .quick-toggle:checked StIcon,
.quick-settings .quick-menu-toggle:checked StIcon,
.quick-settings .quick-toggle-arrow:checked StIcon {
  color: ${spec.accentFg};
}

.quick-settings .quick-toggle StIcon,
.quick-settings .quick-toggle-arrow StIcon,
.quick-settings .icon-button StIcon {
  -st-icon-style: symbolic;
}

.slider {
  -barlevel-active-background-color: ${spec.accent};
  -barlevel-background-color: ${spec.dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)'};
}

.quick-settings .slider {
  -slider-handle-radius: ${spec.radiusBtn === 0 ? 5 : 7}px;
  -slider-handle-border-width: 0px;
  color: ${spec.popupFg};
}


${spec.styleKind === 'win8-desktop' ? `
/* TeOS Metro Quick Settings Redesign */

.quick-settings {
    border-radius: 0px;
    padding: 14px;
    spacing: 10px;
    background-color: ${spec.popupBg};
    color: ${spec.popupFg};
    border: 1px solid ${spec.popupBorder};
    box-shadow: 0 8px 24px rgba(0,0,0,0.30);
}

.quick-settings-grid {
    spacing: 8px;
}

.quick-settings .quick-toggle,
.quick-settings .quick-menu-toggle,
.quick-settings .quick-toggle-arrow,
.quick-settings .quick-toggle-menu-button {
    border-radius: 0px;
    border: 0px;
    box-shadow: none;
    background-image: none;
    background-color: ${spec.dark ? '#353535' : '#e5e5e5'};
    color: ${spec.popupFg};
    transition-duration: 140ms;
}

.quick-settings .quick-toggle {
    min-height: 40px;
    padding: 8px 10px;
}

.quick-settings .quick-menu-toggle {
    spacing: 0px;
    padding: 0px;
}

.quick-settings .quick-menu-toggle .quick-toggle {
    border-radius: 0px;
    margin: 0px;
}

.quick-settings .quick-toggle-arrow,
.quick-settings .quick-toggle-menu-button {
    min-width: 24px;
    padding: 0px 10px;
    margin: 0px;
    border-radius: 0px;
}

.quick-settings .quick-toggle:hover,
.quick-settings .quick-toggle-arrow:hover,
.quick-settings .quick-toggle-menu-button:hover {
    background-color: ${spec.dark ? '#454545' : '#d5d5d5'};
}

.quick-settings .quick-toggle:checked,
.quick-settings .quick-toggle:checked:hover,
.quick-settings .quick-toggle:checked:active,
.quick-settings .quick-menu-toggle:checked,
.quick-settings .quick-menu-toggle:checked .quick-toggle,
.quick-settings .quick-menu-toggle:checked .quick-toggle-arrow,
.quick-settings .quick-menu-toggle:checked .quick-toggle-menu-button,
.quick-settings .quick-toggle-arrow:checked,
.quick-settings .quick-toggle-menu-button:checked {
    background-color: ${spec.accent};
    color: ${spec.accentFg};
    background-image: none;
    border-radius: 0px;
    box-shadow: none;
}

.quick-settings .quick-toggle:focus,
.quick-settings .quick-toggle-arrow:focus {
    box-shadow: inset 0 0 0 2px ${spec.popupFg};
}

.quick-settings .icon-button,
.quick-settings .button,
.quick-settings .quick-settings-system-item .icon-button {
    border-radius: 0px;
    min-width: 32px;
    min-height: 32px;
    padding: 8px;
    border: 0px;
    background-image: none;
    background-color: ${spec.dark ? '#353535' : '#e5e5e5'};
    color: ${spec.popupFg};
    box-shadow: none;
    transition-duration: 140ms;
}

.quick-settings .icon-button:hover,
.quick-settings .button:hover {
    background-color: ${spec.accent};
    color: ${spec.accentFg};
}

.quick-settings StIcon {
    -st-icon-style: symbolic;
}

.quick-settings .quick-toggle StIcon,
.quick-settings .quick-toggle-arrow StIcon {
    color: inherit;
    icon-size: 20px;
}

.quick-settings .quick-toggle-title {
    font-weight: 500;
    font-size: 13px;
}

.quick-settings .quick-toggle-subtitle {
    font-size: 11px;
}


.quick-settings .slider {
    min-height: 30px;
    padding: 3px 4px;
    -barlevel-height: 4px;
    -barlevel-background-color: ${spec.dark ? '#555555' : '#b8b8b8'};
    -barlevel-active-background-color: ${spec.accent};
    -barlevel-border-width: 0px;
    -slider-handle-radius: 4px;
    -slider-handle-border-width: 0px;
    color: ${spec.popupFg};
}

.quick-settings .slider:hover {
    -barlevel-background-color: ${spec.dark ? '#666666' : '#a0a0a0'};
}

.quick-settings .quick-toggle-menu {
    border-radius: 0px;
    background-color: ${spec.popupBg};
    color: ${spec.popupFg};
    border: 1px solid ${spec.popupBorder};
    box-shadow: none;
}

.quick-settings .quick-toggle-menu .popup-menu-item {
    border-radius: 0px;
    padding: 10px;
}

` : ''}

.notification-banner,
.message {
  background-color: ${spec.popupBg};
  color: ${spec.popupFg};
  border: 1px solid ${spec.popupBorder};
  border-radius: ${spec.radiusPopup}px;
}

#dashtodockContainer #dash .dash-background,
#dash .dash-background {
  background-color: ${spec.dockBg};
  border: ${is3D ? '2px solid #404040' : `1px solid ${spec.panelBorder}`};
  border-radius: ${spec.radiusDock}px;
  box-shadow: ${dockShadow};
}

.dash-item-container .overview-icon,
.show-apps .overview-icon {
  border-radius: ${Math.min(spec.radiusBtn, 16)}px;
}

.dash-item-container .overview-icon:hover,
.show-apps:hover .overview-icon {
  background-color: ${spec.accent};
}

.search-entry {
  background-color: ${spec.popupBg};
  color: ${spec.popupFg};
  border: 1px solid ${spec.popupBorder};
  border-radius: ${Math.min(spec.radiusBtn, 22)}px;
}

.search-entry:focus {
  border-color: ${spec.accent};
}

.button {
  border-radius: ${Math.min(spec.radiusBtn, 18)}px;
  background-color: ${spec.dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)'};
  color: ${spec.popupFg};
}

.button:hover,
.button:focus {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}

/* Native GNOME App Grid & Overview */
.app-well-app .overview-icon,
.app-folder .overview-icon {
  border-radius: ${Math.min(spec.radiusBtn, 20)}px;
  color: ${spec.popupFg};
}
.app-well-app:hover .overview-icon,
.app-well-app:selected .overview-icon {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}

/* TeOS Custom 14-Era Start / Launchpad / App Menu Overlay */
.teos-start-btn {
  padding: 0 12px;
  font-weight: 800;
  border-radius: ${Math.min(spec.radiusBtn, 16)}px;
  background-color: ${spec.accent};
  color: ${spec.accentFg};
  margin: 3px 6px 3px 4px;
}

.teos-overlay {
  background-color: ${spec.dark ? 'rgba(4, 10, 22, 0.58)' : 'rgba(15, 23, 42, 0.34)'};
}

.teos-launcher-card {
  background-color: ${spec.popupBg};
  color: ${spec.popupFg};
  border: ${is3D ? '2px solid #404040' : `1px solid ${spec.popupBorder}`};
  border-radius: ${spec.radiusPopup}px;
  box-shadow: ${is3D ? 'inset 2px 2px 0 #ffffff, inset -2px -2px 0 #808080, 6px 6px 0 rgba(0,0,0,0.4)' : '0 22px 60px rgba(0,0,0,0.45)'};
  margin: 14px;
}

.teos-card-metro,
.teos-card-launchpad {
  margin: 0;
  border-radius: 0;
  border: none;
  background-color: ${spec.styleKind === 'win8-desktop' ? '#1d1d1d' : (spec.styleKind === 'metro' ? spec.winBg : (spec.dark ? 'rgba(10, 20, 38, 0.90)' : 'rgba(244, 247, 252, 0.92)'))};
}


.teos-card-launchpad.teos-pride-card {
  border-radius: 26px;
  border: 1px solid ${spec.popupBorder};
  background-color: ${spec.popupBg};
  color: ${spec.popupFg};
  margin: 16px;
}
/* Build05 Metro adaptive contrast */
.teos-era-win8-classic .teos-card-metro,
.teos-era-win8-reborn .teos-card-metro {
  background-color: ${spec.dark ? '#1d1d1d' : '#f4f4f4'};
  color: ${spec.dark ? '#ffffff' : '#202020'};
}

.teos-era-win8-classic .teos-metro-start-title,
.teos-era-win8-classic .teos-metro-user-name,
.teos-era-win8-classic .teos-metro-user-sub,
.teos-era-win8-classic .teos-metro-group-title,
.teos-era-win8-reborn .teos-metro-start-title,
.teos-era-win8-reborn .teos-metro-user-name,
.teos-era-win8-reborn .teos-metro-user-sub,
.teos-era-win8-reborn .teos-metro-group-title {
  color: ${spec.dark ? '#ffffff' : '#202020'};
}

.teos-era-win8-classic .teos-footer-btn,
.teos-era-win8-reborn .teos-footer-btn,
.teos-era-win8-classic .teos-launcher-close,
.teos-era-win8-reborn .teos-launcher-close,
.teos-era-win8-classic .teos-launcher-search,
.teos-era-win8-reborn .teos-launcher-search {
  background-color: ${spec.dark ? '#363636' : '#e2e2e2'};
  color: ${spec.dark ? '#ffffff' : '#202020'};
}

.teos-era-win8-classic .teos-metro-avatar,
.teos-era-win8-reborn .teos-metro-avatar {
  background-color: ${spec.dark ? '#444444' : '#dddddd'};
  color: ${spec.dark ? '#ffffff' : '#333333'};
  padding: 5px;
}

.switcher-list .item-box:selected,
.switcher-list .item-box:highlighted {
  background-color: #E08A00;
  color: #111111;
  border: 2px solid #9c6000;
}

.switcher-list .item-box:selected StLabel,
.switcher-list .item-box:highlighted StLabel {
  color: #111111;
}

.teos-metro-header {
  padding: 28px 48px 14px;
  spacing: 16px;
}

.teos-metro-start-title {
  font-size: 44px;
  font-weight: 300;
  color: #ffffff;
}

.teos-metro-user-name {
  font-size: 20px;
  font-weight: 300;
  color: #ffffff;
}

.teos-metro-user-sub {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.68);
}

.teos-metro-avatar {
  width: 42px;
  height: 42px;
  background-color: #ffffff;
  border-radius: ${spec.radiusBtn}px;
  margin-left: 12px;
}

.teos-metro-groups-row {
  padding: 10px 48px 24px;
  spacing: 48px;
}

.teos-metro-group-title {
  font-size: 18px;
  font-weight: 300;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 12px;
}

.teos-metro-tile-base {
  border-radius: ${spec.radiusBtn}px;
  color: #ffffff;
  border: 2px solid transparent;
}
.teos-metro-tile-base:hover {
  border: 2px solid rgba(255, 255, 255, 0.85);
}

.teos-metro-tile-caption {
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
  padding: 0 8px 6px 8px;
}

.teos-launcher-header {
  padding: 18px 22px 12px;
  border-bottom: 1px solid ${spec.popupBorder};
  spacing: 14px;
}

.teos-launcher-title {
  font-size: 24px;
  font-weight: 800;
  color: ${spec.popupFg};
}

.teos-launcher-sub {
  font-size: 12px;
  color: ${spec.dark ? 'rgba(255,255,255,0.68)' : 'rgba(0,0,0,0.62)'};
}

.teos-launcher-search {
  width: 240px;
  padding: 8px 14px;
  border-radius: ${Math.min(spec.radiusBtn, 20)}px;
  background-color: ${spec.dark ? 'rgba(255,255,255,0.12)' : '#ffffff'};
  color: ${spec.popupFg};
  border: ${is3D ? '2px solid #404040' : `1px solid ${spec.popupBorder}`};
}

.teos-launcher-close {
  width: 38px;
  height: 38px;
  border-radius: ${Math.min(spec.radiusBtn, 19)}px;
  background-color: ${spec.dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'};
  color: ${spec.popupFg};
  font-weight: 800;
}
.teos-launcher-close:hover {
  background-color: #ef4444;
  color: #ffffff;
}

.teos-classic-sidebar {
  width: 44px;
  background: ${spec.headerBg};
  padding: 10px 4px;
}
.teos-classic-banner-text {
  color: ${spec.headerFg};
  font-weight: 800;
  font-size: 11px;
}

.teos-aero-sidebar {
  width: 220px;
  padding: 12px;
  spacing: 6px;
  background-color: rgba(24, 90, 158, 0.88);
  border-left: 1px solid rgba(255,255,255,0.45);
}
.teos-aero-side-btn {
  padding: 10px 12px;
  border-radius: 6px;
  color: #ffffff;
  font-weight: 600;
  text-align: left;
}
.teos-aero-side-btn:hover {
  background-color: rgba(255,255,255,0.22);
}

.teos-apps-container {
  padding: 14px;
  spacing: 8px;
}

.teos-list-row {
  padding: 10px 14px;
  border-radius: ${Math.min(spec.radiusBtn, 8)}px;
  color: ${spec.popupFg};
}
.teos-list-row:hover {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}
.teos-list-label {
  font-size: 14px;
  font-weight: 600;
}

.teos-metro-tile {
  width: 156px;
  height: 112px;
  margin: 6px;
  padding: 12px;
  border-radius: ${spec.radiusBtn}px;
  color: #ffffff;
  border: 1px solid rgba(255,255,255,0.16);
}
.teos-metro-tile:hover {
  border: 2px solid #ffffff;
}

.teos-grid-tile {
  width: 112px;
  height: 106px;
  margin: 5px;
  padding: 10px 6px;
  border-radius: ${Math.min(spec.radiusBtn, 22)}px;
  background-color: ${spec.dark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.72)'};
  color: ${spec.popupFg};
  border: 1px solid ${spec.popupBorder};
}
.teos-grid-tile:hover {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}

.teos-tile-label {
  font-size: 12px;
  font-weight: 700;
  margin-top: 8px;
}

.teos-launcher-footer {
  padding: 12px 18px;
  spacing: 10px;
  border-top: 1px solid ${spec.popupBorder};
}
.teos-footer-btn {
  padding: 10px 14px;
  border-radius: ${Math.min(spec.radiusBtn, 16)}px;
  background-color: ${spec.dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)'};
  color: ${spec.popupFg};
  font-weight: 700;
}
.teos-footer-btn:hover {
  background-color: ${spec.accent};
  color: ${spec.accentFg};
}
`;
}

function buildGtkCss(spec) {
  const is3D = spec.styleKind === 'classic-3d' || spec.styleKind === 'platinum';
  const isMac = spec.styleKind === 'macos' || spec.styleKind === 'liquid-glass' || spec.styleKind === 'platinum';
  const windowControlsCss = isMac ? `
windowcontrols button {
  min-width: 14px; min-height: 14px; padding: 0; margin: 0 3px;
  border-radius: 999px; color: transparent; border: 1px solid rgba(0,0,0,0.18);
}
windowcontrols button.close { background: #ff5f57; }
windowcontrols button.minimize { background: #febc2e; }
windowcontrols button.maximize { background: #28c840; }
` : is3D ? `
windowcontrols button {
  min-width: 22px; min-height: 20px; border-radius: 0px;
  background: #c0c0c0; color: #000000;
  border-top: 2px solid #ffffff; border-left: 2px solid #ffffff;
  border-right: 2px solid #404040; border-bottom: 2px solid #404040;
}
` : spec.styleKind === 'win8-desktop' ? `
windowcontrols button {
  min-width: 28px; min-height: 22px; border-radius: 0px; margin: 0 1px;
  background: rgba(255,255,255,0.28); color: #111111; border: none;
}
windowcontrols button.close {
  min-width: 42px; background: #c75050; color: #ffffff;
}
windowcontrols button.close:hover { background: #e04343; }
` : '';

  const retro3dCss = is3D ? `
button {
  border-radius: 0px;
  border-top: 2px solid #ffffff; border-left: 2px solid #ffffff;
  border-right: 2px solid #404040; border-bottom: 2px solid #404040;
  box-shadow: none;
}
entry, textview {
  border-radius: 0px;
  border-top: 2px solid #404040; border-left: 2px solid #404040;
  border-right: 2px solid #ffffff; border-bottom: 2px solid #ffffff;
}
` : `
button { border-radius: ${Math.min(spec.radiusBtn, 20)}px; }
entry { border-radius: ${Math.min(spec.radiusBtn, 16)}px; }
`;

  return `@define-color accent_bg_color ${spec.accent};
@define-color accent_color ${spec.accent};
@define-color accent_fg_color ${spec.accentFg};
@define-color window_bg_color ${spec.winBg};
@define-color window_fg_color ${spec.winFg};
@define-color view_bg_color ${spec.viewBg};
@define-color view_fg_color ${spec.winFg};
@define-color card_bg_color ${spec.cardBg};
@define-color card_fg_color ${spec.winFg};
@define-color sidebar_bg_color ${spec.winBg};
@define-color sidebar_fg_color ${spec.winFg};
@define-color sidebar_backdrop_color ${spec.winBg};
@define-color headerbar_bg_color ${spec.winBg};
@define-color headerbar_fg_color ${spec.headerFg};
@define-color popover_bg_color ${spec.popupBg};
@define-color popover_fg_color ${spec.popupFg};
@define-color dialog_bg_color ${spec.winBg};
@define-color dialog_fg_color ${spec.winFg};

window, decoration {
  border-radius: ${spec.radiusWin}px;
}

headerbar {
  background: ${spec.headerBg};
  color: ${spec.headerFg};
  border-bottom: 1px solid ${spec.panelBorder};
  border-top-left-radius: ${spec.radiusWin}px;
  border-top-right-radius: ${spec.radiusWin}px;
}

headerbar title, headerbar .title {
  color: ${spec.headerFg};
  font-weight: 700;
}

${retro3dCss}
${windowControlsCss}`;
}

const ERA_MENU_META = {
  'win8-classic': { btn: '⊞', title: 'Пуск', subtitle: 'Windows 8.1 · Start', layout: 'metro', banner: 'Windows 8.1', hideTopStart: true },
  'win8-reborn':  { btn: '⊞ Пуск', title: 'Пуск', subtitle: 'Windows 8 Reborn', layout: 'metro', banner: '8 Reborn', hideTopStart: true },
  'win-classic':  { btn: '⊞ Пуск', title: 'Программы', subtitle: 'Windows 2000 Pro', layout: 'classic', banner: 'TeOS 1.0 · Win2000', hideTopStart: true },
  'win-aero':     { btn: '❖ Пуск', title: 'Все программы', subtitle: 'Windows Aero', layout: 'aero', banner: 'TeOS Aero', hideTopStart: true },
  'win-fluent':   { btn: '⊞ Пуск', title: 'Закреплённые', subtitle: 'Windows 11 Fluent', layout: 'fluent', banner: 'TeOS Fluent', hideTopStart: true },
  'osx-mavericks':{ btn: ' Launchpad', title: 'Launchpad', subtitle: 'OS X Mavericks', layout: 'launchpad', banner: 'Mavericks', hideTopStart: true },
  'osx-yosemite': { btn: ' Launchpad', title: 'Launchpad', subtitle: 'OS X Yosemite', layout: 'launchpad', banner: 'Yosemite', hideTopStart: true },
  'macos-9':      { btn: '', title: 'About This TeOS', subtitle: 'Mac OS 9.2 · Platinum', layout: 'macos9', banner: 'Mac OS 9.2', hideTopStart: true },
  'serenity-os':  { btn: '▣ Serenity', title: 'Applications', subtitle: 'SerenityOS', layout: 'classic', banner: 'SerenityOS', hideTopStart: true },
  'ios-7':        { btn: '◉ Launchpad', title: 'Приложения', subtitle: 'iOS 7', layout: 'launchpad', banner: 'iOS 7', hideTopStart: false },
  'ios-26':       { btn: '✦ Launchpad', title: 'Launchpad', subtitle: 'iOS 26 · Liquid Glass', layout: 'launchpad', banner: 'iOS 26', hideTopStart: false },
  'light':        { btn: '◉ TeOS', title: 'Приложения', subtitle: 'TeOS Light Design', layout: 'launchpad', banner: 'TeOS Light', hideTopStart: false },
  'md3':          { btn: '✦ Pixel', title: 'Приложения', subtitle: 'Pixel Tablet · Material 3', layout: 'pixel', banner: 'Pixel Tablet', hideTopStart: false },
  'teos-legacy':  { btn: 'linOS', title: 'Пуск · linOS', subtitle: 'One System. Every Era', layout: 'metro', banner: 'linOS 1.0', hideTopStart: false }
};

function ensureGnomeExtensionFiles() {
  fs.mkdirSync(EXT_DIR, { recursive: true });
  const metadata = {
    uuid: EXT_UUID,
    name: 'TeOS 1.0 Theme Engine',
    description: 'Full GNOME Shell 46 theme & custom 14-era Start/Launchpad App Menu engine',
    'shell-version': ['46', '50']
  };
  fs.writeFileSync(path.join(EXT_DIR, 'metadata.json'), JSON.stringify(metadata, null, 2), 'utf8');

  const extJs = `import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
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
    if (Number(meta.blurRadius || 0) > 0 && Shell.BlurEffect && Shell.BlurEffectMode?.BACKGROUND !== undefined) {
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
    header.add_child(titleBox);

    const searchEntry = new St.Entry({
      hint_text: 'Поиск...',
      can_focus: true,
      y_align: Clutter.ActorAlign.CENTER,
      style_class: 'teos-launcher-search'
    });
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
    header.add_child(closeBtn);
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
    card.add_child(footer);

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
            inner.add_child(this._makeAppIcon(entry, 52));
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
`;
  fs.writeFileSync(path.join(EXT_DIR, 'extension.js'), extJs, 'utf8');
}

function runCmd(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 5000 }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: (stdout || '').trim(), stderr: (stderr || '').trim() });
    });
  });
}

function updateGtkCss(filePath, cssBlock) {
  // TeOS GTK Era Isolation V1
  let tempPath = null;

  try {
    fs.mkdirSync(path.dirname(filePath), {
      recursive: true
    });

    const next = cssBlock
      ? String(cssBlock).trim() + '\n'
      : '';

    tempPath = filePath + '.teos-' + process.pid + '.tmp';

    fs.writeFileSync(tempPath, next, 'utf8');
    fs.renameSync(tempPath, filePath);

    return true;
  } catch (error) {
    console.error('TeOS GTK write failed:', error);

    if (tempPath) {
      try {
        fs.unlinkSync(tempPath);
      } catch {}
    }

    return false;
  }
}

let eraQueue = Promise.resolve();
function applyEraToGnome(eraId, opts = {}) {
  const task = eraQueue.then(() => applyEraInternal(eraId, opts));
  eraQueue = task.catch(() => {});
  return task;
}
async function applyEraInternal(eraId, opts = {}) {
  const md3Palette = opts.md3Palette || 'ocean';
  const fluentMode = opts.fluentMode || 'win11';
  let spec = resolveSpec(eraId, { md3Palette, fluentMode, ios26IconMode: opts.ios26IconMode, metroMode: opts.metroMode, prideMode: opts.prideMode });


  // TeOS Metro adaptive system palette
  if (['win8-classic', 'win8-reborn'].includes(eraId)) {
    spec = {
      ...spec,
      ...(spec.dark ? {
        panelBg: '#242424',
        panelFg: '#f5f5f5',
        popupBg: '#292929',
        popupFg: '#f5f5f5',
        popupBorder: '#454545',
        panelBorder: '#454545',
        accentFg: '#111111'
      } : {
        panelBg: '#f5f5f5',
        panelFg: '#202020',
        popupBg: '#fafafa',
        popupFg: '#202020',
        popupBorder: '#d0d0d0',
        panelBorder: '#d0d0d0',
        dockBg: '#eeeeee',
        accentFg: '#111111'
      })
    };
  }

  fs.mkdirSync(WALLPAPER_DIR, { recursive: true });
  const suffix = eraId === 'md3'
    ? `md3-${md3Palette}`
    : (eraId === 'win-fluent' ? `win-fluent-${fluentMode}` : eraId);
  const wallpaperPath = path.join(WALLPAPER_DIR, `teos-${suffix}.svg`);
  fs.writeFileSync(wallpaperPath, spec.wallpaper({ md3Palette, fluentMode }), 'utf8');
  let fileUri = `file://${wallpaperPath}`;
  let darkUri=fileUri, lightUri=fileUri;
  if (prideSpec(eraId,true)) {
    for (const dark of [true,false]) {
      const dest=path.join(WALLPAPER_DIR,`teos-${suffix}-${dark?'dark':'light'}.svg`);
      fs.writeFileSync(dest,prideSpec(eraId,dark).wallpaper());
      if(dark)darkUri='file://'+dest;else lightUri='file://'+dest;
    }
  }

  // Write all 3 GNOME Shell 46 extensions, Apple vector icon, stylesheets, Start/Launchpad metadata, community theme & GTK3/GTK4 stylesheets
  if (!fs.existsSync(path.join(EXT_DIR,'extension.js'))) ensureGnomeExtensionFiles();
  if (!fs.existsSync(path.join(path.dirname(EXT_DIR),BLUR_UUID,'extension.js'))) writeBlurGlassExtension();
  if (!fs.existsSync(path.join(path.dirname(EXT_DIR),CHROME_UUID,'extension.js'))) writeDesktopChromeExtension();
  ensureAppleLogoSvg(Boolean(spec.dark));
  fs.writeFileSync(ACTIVE_SHELL_CSS, buildGnomeShellCss(spec), 'utf8');
  let menuMeta = ERA_MENU_META[eraId] || ERA_MENU_META['ios-26'];
  if (eraId.startsWith('custom-')) menuMeta = {...menuMeta,title:'TeOS',subtitle:'Theme Studio',banner:'TeOS'};
  if (eraId.startsWith('pride-')) menuMeta = {...menuMeta, title:'Launchpad', subtitle:'Pride Collection', banner:'TeOS', hideTopStart:true};
  if (eraId === 'win-fluent' && fluentMode === 'win10') {
    menuMeta = { btn: '⊞', title: 'Windows 10', subtitle: 'Fluent + Metro', layout: 'win10', banner: 'Windows 10', hideTopStart: true };
  }
  const blurRule = ERA_BLUR_RULES[eraId] || { blurRadius: 20, panelBlur: true };


  const community = resolveCommunityTheme(eraId, { fluentMode, ios26IconMode: opts.ios26IconMode, metroMode: opts.metroMode });
  if ((eraId === 'win8-classic' && spec.dark) || (eraId === 'win8-reborn' && !spec.dark)) { community.gtkName = null; community.importGtk = false; }
  const fallbackIconTheme = ensureEraIconTheme(eraId, {
    md3Accent: spec.accent,
    md3Dark: spec.dockBg,
    ios26IconMode: opts.ios26IconMode
  });
  /* TeOS Windows81 icon theme */
const iconThemeName = eraId === 'win8-classic'
    ? 'TeOS-Windows81'
    : (community.iconName || fallbackIconTheme);
  const gtkThemeName = community.gtkName || spec.yaru || (spec.dark ? 'Yaru-dark' : 'Yaru');

  const makeGtkCssForVer = (baseSpec, ver) => {

    if (eraId === 'win8-classic') {
      return buildGtkCss(baseSpec) + `
/* TeOS Metro Window Controls V2 */

@define-color headerbar_bg_color #69a9ed;
@define-color headerbar_fg_color #17283c;
@define-color headerbar_backdrop_color #9bbfe4;

headerbar, .titlebar {
    background: #69a9ed;
    color: #17283c;
    border-radius: 0;
    box-shadow: none;
    border-bottom: 1px solid #438edb;
}

headerbar:backdrop, .titlebar:backdrop {
    background: #9bbfe4;
}

headerbar .title,
headerbar title {
    color: #17283c;
    font-weight: 500;
}

windowcontrols {
    margin: 0;
    padding: 0;
    border-spacing: 0;
}

windowcontrols button,
headerbar button.titlebutton,
.titlebar button.titlebutton {
    min-width: 36px;
    min-height: 24px;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    outline: none;
    box-shadow: none;
    text-shadow: none;
    background: transparent;
    color: #17283c;
}

windowcontrols button image,
windowcontrols button > image,
headerbar button.titlebutton image,
.titlebar button.titlebutton image {
    background: transparent;
    background-image: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: 0;
    margin: 0;
    color: inherit;
    -gtk-icon-style: symbolic;
}

windowcontrols button:hover,
headerbar button.titlebutton:hover,
.titlebar button.titlebutton:hover {
    background: #438edb;
    color: #ffffff;
}

windowcontrols button:active,
headerbar button.titlebutton:active,
.titlebar button.titlebutton:active {
    background: #3175bd;
    color: #ffffff;
}

windowcontrols button.close,
headerbar button.titlebutton.close,
.titlebar button.titlebutton.close {
    min-width: 46px;
    background: #c75050;
    color: #ffffff;
}

windowcontrols button.close:hover,
headerbar button.titlebutton.close:hover,
.titlebar button.titlebutton.close:hover {
    background: #e04343;
    color: #ffffff;
}

windowcontrols button.close:active,
headerbar button.titlebutton.close:active {
    background: #ad2929;
}

windowcontrols button:focus-visible,
headerbar button.titlebutton:focus-visible {
    outline: 1px solid #17283c;
    outline-offset: -2px;
}

window.csd, decoration {
    border-radius: 0;
}

`;
    }

    const baseCss = buildGtkCss(baseSpec);
    const symbolicCss = `\nimage { -gtk-icon-style: requested; }\n`;
    if (community.importGtk && community.gtkName &&
        baseSpec.dark === spec.dark) {
      const cssFile = path.join(THEMES_ROOT, community.gtkName, ver, 'gtk.css');
      if (fs.existsSync(cssFile)) {
        // For authentic community themes (WhiteSur, MacTahoe, Fluent, Windows-7, Windows-8.1, Chicago95 for win-classic),
        // import the community stylesheet directly; keep headerbar/button overrides only for custom mashups (macos-9, serenity-os).
        if (eraId === 'macos-9' || eraId === 'serenity-os') {
          return baseCss + symbolicCss;
        }
        return `
@define-color accent_bg_color ${baseSpec.accent};
@define-color accent_color ${baseSpec.accent};
${symbolicCss}`;
      }
    }
    return baseCss + symbolicCss;
  };

  const darkSpec = prideSpec(eraId,true) || (spec.dark ? spec : {
    ...spec,
    dark: true,
    winBg: '#1b1e24',
    winFg: '#f3f4f6',
    viewBg: '#22262e',
    cardBg: '#272c36',
    popupBg: '#1e2128',
    popupFg: '#f3f4f6',
    headerBg: spec.styleKind === 'classic-3d' ? spec.headerBg : '#232730',
    headerFg: '#f3f4f6'
  });
  const lightSpec = prideSpec(eraId,false) || (!spec.dark ? spec : {
    ...spec,
    dark: false,
    winBg: '#f3f5f8',
    winFg: '#111827',
    viewBg: '#ffffff',
    cardBg: '#ffffff',
    popupBg: '#f8fafc',
    popupFg: '#111827',
    headerBg: '#e8edf4',
    headerFg: '#111827'
  });
  const gtk3Css = makeGtkCssForVer(spec, 'gtk-3.0');
  const gtk4Css = makeGtkCssForVer(spec, 'gtk-4.0');
  for (const ver of ['gtk-3.0', 'gtk-4.0']) {
    fs.writeFileSync(path.join(TEOS_SHARE, 'active-' + ver + '-light.css'), makeGtkCssForVer(lightSpec, ver), 'utf8');
    fs.writeFileSync(path.join(TEOS_SHARE, 'active-' + ver + '-dark.css'), makeGtkCssForVer(darkSpec, ver), 'utf8');
  }
  if (!updateGtkCss(GTK3_CSS, gtk3Css) || !updateGtkCss(GTK4_CSS, gtk4Css)) {
    return { ok: false, error: "GTK stylesheet write failed" };
  }
  fs.writeFileSync(ACTIVE_ERA_JSON, JSON.stringify({
    eraId,
    ...menuMeta,
    ...blurRule,
    dark: Boolean(spec.dark)
  }, null, 2), 'utf8');

  if (process.platform !== 'linux') {
    return { ok: true, simulated: true, wallpaperPath, eraId, iconThemeName, gtkThemeName };
  }

  // Enable all TeOS GNOME Shell 46 extensions (idempotent)
  await runCmd('gnome-extensions', ['enable', EXT_UUID]);
  await runCmd('gnome-extensions', ['enable', BLUR_UUID]);
  await runCmd('gnome-extensions', ['enable', CHROME_UUID]);
  if (fs.existsSync(path.join(path.dirname(EXT_DIR), METRO_UUID, 'extension.js'))) {
    await runCmd('gnome-extensions', ['enable', METRO_UUID]);
  }

  const isTaskbar = Boolean(spec.taskbar || spec.styleKind === 'win10' || spec.styleKind === 'classic-3d');

  const ops = [
    ['set', 'org.gnome.desktop.background', 'picture-uri', lightUri],
    ['set', 'org.gnome.desktop.background', 'picture-uri-dark', darkUri],
    ['set', 'org.gnome.desktop.background', 'picture-options', 'zoom'],
    ['set', 'org.gnome.desktop.interface', 'color-scheme', spec.dark ? 'prefer-dark' : 'prefer-light'],
    ['set', 'org.gnome.desktop.interface', 'gtk-theme', gtkThemeName],
    ['set', 'org.gnome.desktop.interface', 'icon-theme', iconThemeName],
    ['set', 'org.gnome.desktop.wm.preferences', 'button-layout', spec.buttonLayout],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'dock-position', spec.dockPosition],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'extend-height', String(isTaskbar ? true : spec.dockExtend)],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'show-show-apps-button', 'false'],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'show-apps-at-top', String(isTaskbar)],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'running-indicator-style', isTaskbar ? 'DASHES' : 'DOTS'],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'dock-fixed', String(isTaskbar)],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'dash-max-icon-size', String(spec.dockSize)],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'transparency-mode', 'FIXED'],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'custom-background-color', 'true'],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'background-color', spec.dockBg],
    ['set', 'org.gnome.shell.extensions.dash-to-dock', 'background-opacity', String(spec.dockOpacity)]
  ];

  const results = [];
  for (const args of ops) {
    results.push(await runCmd('gsettings', args));
  }

  const sddmProfile = eraId === 'md3' ? `md3-${md3Palette}` :
    eraId === 'win-fluent' ? `win-fluent-${fluentMode}` :
    eraId === 'ios-26' && opts.ios26IconMode === 'dark' ? 'ios-26-dark' : eraId;
  const sddmBin = '/usr/local/sbin/teos-sddm-profile';
  const hasSddm = fs.existsSync(sddmBin);
  const sddmSync = hasSddm
    ? await runCmd('sudo', ['-n', sddmBin, `${sddmProfile}-mode-${spec.dark ? 'dark' : 'light'}`])
    : { ok: false, skipped: true };
  return {
    sddmSynced: sddmSync.ok,
    sddmSkipped: !hasSddm,
    ok: results.every(r => r.ok),
    failures: results.map((r, i) => ({ ...r, args: ops[i] })).filter(r => !r.ok),
    eraId,
    wallpaperPath,
    appliedCount: results.filter((r) => r.ok).length,
    totalCount: results.length
  };
}

async function resetGnomeToDefault() {
  updateGtkCss(GTK3_CSS, '');
  updateGtkCss(GTK4_CSS, '');
  try { if (fs.existsSync(ACTIVE_SHELL_CSS)) fs.unlinkSync(ACTIVE_SHELL_CSS); } catch {}
  if (process.platform !== 'linux') {
    return { ok: true, simulated: true };
  }
  await runCmd('gnome-extensions', ['disable', EXT_UUID]);
  await runCmd('gnome-extensions', ['disable', BLUR_UUID]);
  await runCmd('gnome-extensions', ['disable', CHROME_UUID]);
  await runCmd('gnome-extensions', ['disable', METRO_UUID]);
  const resets = [
    ['reset', 'org.gnome.desktop.background', 'picture-uri'],
    ['reset', 'org.gnome.desktop.background', 'picture-uri-dark'],
    ['reset', 'org.gnome.desktop.interface', 'color-scheme'],
    ['reset', 'org.gnome.desktop.interface', 'gtk-theme'],
    ['reset', 'org.gnome.desktop.interface', 'icon-theme'],
    ['reset', 'org.gnome.desktop.wm.preferences', 'button-layout'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'dock-position'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'extend-height'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'show-show-apps-button'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'show-apps-at-top'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'running-indicator-style'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'dock-fixed'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'dash-max-icon-size'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'transparency-mode'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'custom-background-color'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'background-color'],
    ['reset', 'org.gnome.shell.extensions.dash-to-dock', 'background-opacity']
  ];
  for (const args of resets) {
    await runCmd('gsettings', args);
  }
  return { ok: true };
}

module.exports = {
  ERA_SPECS,
  resolveSpec,
  MD3_PALETTES,
  ensureAppleLogoSvg,
  ensureGnomeExtensionFiles,
  applyEraToGnome,
  resetGnomeToDefault
};
