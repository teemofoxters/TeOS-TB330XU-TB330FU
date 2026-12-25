const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile, spawn } = require('child_process');
const { applyEraToGnome, resetGnomeToDefault } = require('./gnome-engine.cjs');

const HOME = os.homedir();
const STATE_DIR = path.join(HOME, '.config', 'teos-shell');
const STATE_FILE = path.join(STATE_DIR, 'state.json');

const DEFAULT_STATE = {
  era: 'ios-26',
  md3Palette: 'ocean',
  ios26IconMode: 'default',
  fluentMode: 'win11',
  accentColor: '',
  classicStartStyle: '2000',
  legacyMode: false,
  autoApplyGnome: true,
  language: 'ru'
};

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return { ...DEFAULT_STATE, ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) };
    }
  } catch {}
  return { ...DEFAULT_STATE };
}

function saveState(next) {
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch {}
  return next;
}

function execSafe(cmd, args, timeout = 3000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: (stdout || '').trim(), stderr: (stderr || '').trim() });
    });
  });
}

function readBattery() {
  const candidates = [
    '/sys/class/power_supply/battery',
    '/sys/class/power_supply/BAT0',
    '/sys/class/power_supply/BAT1'
  ];
  for (const dir of candidates) {
    try {
      const cap = parseInt(fs.readFileSync(path.join(dir, 'capacity'), 'utf8').trim(), 10);
      const status = fs.readFileSync(path.join(dir, 'status'), 'utf8').trim();
      if (!Number.isNaN(cap)) return { percent: Math.max(0, Math.min(100, cap)), status };
    } catch {}
  }
  return { percent: null, status: 'AC / unavailable' };
}

async function readBrightness() {
  if (process.platform === 'linux') {
    const dbusRes = await execSafe('gdbus', [
      'call', '--session',
      '--dest', 'org.gnome.SettingsDaemon.Power',
      '--object-path', '/org/gnome/SettingsDaemon/Power',
      '--method', 'org.freedesktop.DBus.Properties.Get',
      'org.gnome.SettingsDaemon.Power.Screen', 'Brightness'
    ]);
    if (dbusRes.ok) {
      const match = dbusRes.stdout.match(/(-?\d+)/);
      if (match) {
        const val = parseInt(match[1], 10);
        if (val >= 0 && val <= 100) return val;
      }
    }
    try {
      const blDir = '/sys/class/backlight/tb330fu_bl';
      const cur = parseInt(fs.readFileSync(path.join(blDir, 'brightness'), 'utf8').trim(), 10);
      const max = parseInt(fs.readFileSync(path.join(blDir, 'max_brightness'), 'utf8').trim(), 10);
      if (!Number.isNaN(cur) && max > 0) return Math.round((cur / max) * 100);
    } catch {}
  }
  return 70;
}

async function setBrightness(percent) {
  const pct = Math.max(5, Math.min(100, Math.round(Number(percent) || 50)));
  if (process.platform !== 'linux') return { ok: true, percent: pct };
  const dbusRes = await execSafe('gdbus', [
    'call', '--session',
    '--dest', 'org.gnome.SettingsDaemon.Power',
    '--object-path', '/org/gnome/SettingsDaemon/Power',
    '--method', 'org.freedesktop.DBus.Properties.Set',
    'org.gnome.SettingsDaemon.Power.Screen', 'Brightness',
    `<int32 ${pct}>`
  ]);
  if (dbusRes.ok) return { ok: true, percent: pct };
  try {
    const blDir = '/sys/class/backlight/tb330fu_bl';
    const max = parseInt(fs.readFileSync(path.join(blDir, 'max_brightness'), 'utf8').trim(), 10);
    if (max > 0) {
      fs.writeFileSync(path.join(blDir, 'brightness'), String(Math.round((pct / 100) * max)), 'utf8');
      return { ok: true, percent: pct };
    }
  } catch {}
  return { ok: false, percent: pct };
}

async function readVolume() {
  if (process.platform !== 'linux') return { percent: 65, muted: false };
  const res = await execSafe('wpctl', ['get-volume', '@DEFAULT_AUDIO_SINK@']);
  if (res.ok) {
    const m = res.stdout.match(/Volume:\s*([0-9.]+)/i);
    const muted = /MUTED/i.test(res.stdout);
    if (m) return { percent: Math.round(parseFloat(m[1]) * 100), muted };
  }
  return { percent: 50, muted: false };
}

async function readWifi() {
  if (process.platform !== 'linux') return { enabled: true, ssid: 'Wi-Fi', signal: 100 };
  const radio = await execSafe('nmcli', ['radio', 'wifi']);
  const enabled = radio.stdout.toLowerCase().includes('enabled');
  if (!enabled) return { enabled: false, ssid: '', signal: 0 };
  const active = await execSafe('nmcli', ['-t', '-f', 'ACTIVE,SSID,SIGNAL', 'dev', 'wifi']);
  if (active.ok) {
    for (const line of active.stdout.split('\n')) {
      const parts = line.split(':');
      if (parts[0] === 'yes') {
        return { enabled: true, ssid: parts[1] || 'Wi-Fi', signal: parseInt(parts[2], 10) || 0 };
      }
    }
  }
  return { enabled: true, ssid: 'Нет сети', signal: 0 };
}

async function readOsk() {
  if (process.platform !== 'linux') return false;
  const res = await execSafe('gsettings', ['get', 'org.gnome.desktop.a11y.applications', 'screen-keyboard-enabled']);
  return res.stdout === 'true';
}

function launchDetached(cmd, args = []) {
  try {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.unref();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 720,
    minHeight: 520,
    title: 'TeOS Shell 2.0',
    backgroundColor: '#0b1426',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, process.argv.includes('--classic-shell') ? 'index.html' : 'shell2/index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('state:get', () => loadState());
ipcMain.handle('state:set', (_e, patch) => {
  const next = saveState({ ...loadState(), ...(patch || {}) });
  return next;
});

ipcMain.handle('system:status', async () => {
  const [brightness, volume, wifi, osk] = await Promise.all([
    readBrightness(),
    readVolume(),
    readWifi(),
    readOsk()
  ]);
  const battery = readBattery();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  return {
    hostname: os.hostname(),
    arch: os.arch(),
    platform: process.platform,
    release: os.release(),
    uptimeMin: Math.floor(os.uptime() / 60),
    memUsedGb: (usedMem / (1024 ** 3)).toFixed(1),
    memTotalGb: (totalMem / (1024 ** 3)).toFixed(1),
    memPercent: Math.round((usedMem / totalMem) * 100),
    battery,
    brightness,
    volume,
    wifi,
    osk
  };
});

ipcMain.handle('system:set-volume', async (_e, percent) => {
  const pct = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  if (process.platform === 'linux') {
    await execSafe('wpctl', ['set-volume', '@DEFAULT_AUDIO_SINK@', (pct / 100).toFixed(2)]);
  }
  return readVolume();
});

ipcMain.handle('system:toggle-mute', async () => {
  if (process.platform === 'linux') {
    await execSafe('wpctl', ['set-mute', '@DEFAULT_AUDIO_SINK@', 'toggle']);
  }
  return readVolume();
});

ipcMain.handle('system:set-brightness', async (_e, percent) => setBrightness(percent));

ipcMain.handle('system:toggle-wifi', async (_e, enable) => {
  if (process.platform === 'linux') {
    await execSafe('nmcli', ['radio', 'wifi', enable ? 'on' : 'off']);
  }
  return readWifi();
});

ipcMain.handle('system:toggle-osk', async (_e, enable) => {
  if (process.platform === 'linux') {
    await execSafe('gsettings', ['set', 'org.gnome.desktop.a11y.applications', 'screen-keyboard-enabled', enable ? 'true' : 'false']);
  }
  return readOsk();
});

ipcMain.handle('system:launch-app', (_e, appId) => {
  const teosOpt = path.join(HOME, '.local', 'opt', 'teos');
  const launchFlags = ['--no-sandbox', '--ozone-platform-hint=auto', '--enable-wayland-ime', '--wayland-text-input-version=3'];
  const shellBin = path.join(teosOpt, 'shell', 'teos-shell');
  const linuxSchoolBin = path.join(HOME, '.local', 'bin', 'teos-linux-school');
  const linuxSchoolPy = path.join(HOME, '.local', 'share', 'teos', 'linux-school', 'linux-school.py');
  const map = {
    'teos-browser': [path.join(teosOpt, 'browser', 'teos-browser'), launchFlags],
    'teos-notepad': [path.join(teosOpt, 'notepad', 'teos-notepad'), launchFlags],
    'files': ['nautilus', []],
    'update-center': [path.join(HOME, '.local', 'bin', 'teos-update-center'), []],
    'linux-school': fs.existsSync(linuxSchoolBin)
      ? [linuxSchoolBin, []]
      : ['python3', [linuxSchoolPy]],
    'classic-shell': fs.existsSync(shellBin)
      ? [shellBin, [...launchFlags, '--classic-shell']]
      : [process.execPath, ['--no-sandbox', app.getAppPath(), '--classic-shell']],
    'terminal': [fs.existsSync('/usr/bin/kgx') ? 'kgx' : (fs.existsSync('/usr/bin/ptyxis') ? 'ptyxis' : 'gnome-terminal'), []],
    'gnome-settings': ['gnome-control-center', []],
    'wifi-settings': ['gnome-control-center', ['wifi']]
  };
  const entry = map[appId];
  if (!entry) return { ok: false, error: 'Unknown app' };
  return launchDetached(entry[0], entry[1]);
});

ipcMain.handle('gnome:apply-era', async (_e, { eraId, md3Palette, ios26IconMode, fluentMode, prideMode, accentColor, classicStartStyle } = {}) => {
  const cur = loadState();
  return applyEraToGnome(eraId || cur.era, {
    md3Palette: md3Palette ?? cur.md3Palette,
    ios26IconMode: ios26IconMode ?? cur.ios26IconMode,
    fluentMode: fluentMode ?? cur.fluentMode,
    metroMode: cur.metroModes?.[eraId || cur.era],
    prideMode: prideMode ?? cur.prideMode,
    accentColor: accentColor !== undefined ? accentColor : (cur.accentColor || ''),
    classicStartStyle: classicStartStyle !== undefined ? classicStartStyle : (cur.classicStartStyle || '2000')
  });
});

ipcMain.handle('gnome:reset', async () => {
  return resetGnomeToDefault();
});

ipcMain.handle('profile:export', async (_e, state) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Экспорт профиля TeOS 1.0',
    defaultPath: path.join(HOME, 'teos-profile.teosprofile'),
    filters: [{ name: 'TeOS Profile', extensions: ['teosprofile', 'json'] }]
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  const payload = {
    schema: 'teos-profile/1.0',
    exportedAt: new Date().toISOString(),
    source: 'TeOS 1.0 Shell',
    theme: state.era,
    md3Palette: state.md3Palette,
    ios26IconMode: state.ios26IconMode,
    fluentMode: state.fluentMode || 'win11',
    accentColor: state.accentColor || '',
    classicStartStyle: state.classicStartStyle || '2000',
    legacyMode: !!state.legacyMode,
    language: state.language || 'ru'
  };
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
  return { ok: true, filePath };
});

ipcMain.handle('profile:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Импорт профиля TeOS (.teosprofile)',
    properties: ['openFile'],
    filters: [{ name: 'TeOS Profile', extensions: ['teosprofile', 'json'] }]
  });
  if (canceled || !filePaths || !filePaths[0]) return { ok: false, canceled: true };
  try {
    const raw = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
    const era = raw.theme || raw.activeTheme || raw.era || 'ios-26';
    const next = saveState({
      ...loadState(),
      era,
      md3Palette: raw.md3Palette || 'violet',
      ios26IconMode: raw.ios26IconMode || 'default',
      fluentMode: raw.fluentMode || 'win11',
      accentColor: /^#[0-9a-fA-F]{6}$/.test(raw.accentColor || '') ? raw.accentColor : '',
      classicStartStyle: ['9x', '2000', 'xp', '7'].includes(raw.classicStartStyle) ? raw.classicStartStyle : '2000',
      legacyMode: Boolean(raw.legacyMode || era === 'teos-legacy')
    });
    return { ok: true, state: next };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

const studio = require('./theme-studio.cjs');
ipcMain.handle('studio:list',()=>studio.list());
ipcMain.handle('studio:save',(_e,{name,colors})=>studio.save(name,colors));
// TeOS Live Appearance

function teosColorCommand(args) {
  return new Promise((resolve, reject) => {
    execFile('gsettings', args, {
      timeout: 3000
    }, (error, stdout) => {
      if (error) reject(error);
      else resolve(stdout.trim());
    });
  });
}

ipcMain.handle('gnome:get-color-mode', async () => {
  const value = await teosColorCommand([
    'get',
    'org.gnome.desktop.interface',
    'color-scheme'
  ]);
  return value.includes('prefer-dark')
    ? 'dark' : 'light';
});

ipcMain.handle('gnome:set-color-mode',
  async (_event, mode) => {
    if (!['dark', 'light'].includes(mode))
      throw new Error('Invalid color mode');

    await teosColorCommand([
      'set',
      'org.gnome.desktop.interface',
      'color-scheme',
      mode === 'dark'
        ? 'prefer-dark' : 'prefer-light'
    ]);

    const s=loadState();
    if (/^(pride-|custom-)/.test(s.era)) {
      const res=await applyEraToGnome(s.era,{...s,prideMode:mode});
      if(!res.ok) throw Error('Some desktop settings failed');
    }
    saveState({...s,prideMode:mode});
    return mode;
  }
);

ipcMain.handle('live-pride:set', (_e,{id,speed,mode}) => {
  const palettes = require('./pride-palettes.json');
  const palette = palettes.find(p=>p.id===id);
  if (id !== 'off' && !palette) throw new Error('Invalid palette');
  const dir = path.join(HOME,'.local','share','teos');
  fs.mkdirSync(dir,{recursive:true});
  const dest=path.join(dir,'live-pride.json');
  fs.writeFileSync(dest+'.tmp',JSON.stringify({id,colors:palette?.colors||[],mode:mode==='light'?'light':'dark',speed:Math.max(0,Math.min(100,Number(speed)||0))}));
  fs.renameSync(dest+'.tmp',dest);
  return true;
});
