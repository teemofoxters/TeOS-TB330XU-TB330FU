const ERAS = [
  { id: 'ios-26', name: 'iOS 26 · Liquid Glass', desc: 'Жидкое стекло, плавающий док и 4 режима иконок', swatch: 'linear-gradient(135deg,#0a192f,#2f80ed,#56ccf2)' },
  { id: 'md3', name: 'Material Design 3', desc: 'Expressive-формы и 6 цветовых палитр', swatch: 'linear-gradient(135deg,#1d1633,#6750A4,#d0bcff)' },
  { id: 'win8-reborn', name: 'Windows 8 Reborn', desc: 'Эволюция Metro с мягким свечением', swatch: 'linear-gradient(135deg,#071a33,#1e78c8,#38bdf8)', hideInLegacy: true },
  { id: 'win8-classic', name: 'Windows 8 Classic', legacyName: 'Metro', desc: 'Жёлтый рабочий стол 8.1, плоские окна и Metro Start', swatch: 'linear-gradient(135deg,#ffb900,#e87900,#f2ebe2)' },
  { id: 'win-fluent', name: 'Windows Fluent', desc: 'Светлая Mica-эстетика Windows 11', swatch: 'linear-gradient(135deg,#c8dcf4,#1f64c8)' },
  { id: 'win-aero', name: 'Windows Aero', desc: 'Стеклянные блики эпохи Windows 7', swatch: 'linear-gradient(135deg,#0d4f8b,#5cc8ff)' },
  { id: 'win-classic', name: 'Windows Classic', desc: 'Легендарный бирюзовый рабочий стол 95–2000', swatch: 'linear-gradient(135deg,#008080,#c0c0c0)' },
  { id: 'osx-yosemite', name: 'OS X Yosemite', desc: 'Плоский матовый градиент и кнопки слева', swatch: 'linear-gradient(180deg,#2b2640,#c97b84,#f4b896)' },
  { id: 'osx-mavericks', name: 'OS X Mavericks', desc: 'Скевоморфная глубина и морская волна', swatch: 'linear-gradient(135deg,#06243d,#1c8ca6)' },
  { id: 'macos-9', name: 'Mac OS 9', desc: 'Классический Platinum и фиолетовый фон', swatch: 'linear-gradient(135deg,#666699,#dddddd)' },
  { id: 'serenity-os', name: 'SerenityOS', desc: 'Ретро-эстетика 90-х с бордовым акцентом', swatch: 'linear-gradient(135deg,#3b6e6c,#7a283b)' },
  { id: 'ios-7', name: 'iOS 7', desc: 'Воздушная лёгкость и светлый блюр', swatch: 'linear-gradient(135deg,#1d63b8,#a0d8ef,#ff9ecd)' },
  { id: 'light', name: 'Light Design', legacyName: 'Mix Design', desc: 'Минималистичный светлый интерфейс', swatch: 'linear-gradient(135deg,#dce8fa,#2563eb)' },
  { id: 'teos-legacy', name: 'TeOS Legacy', legacyName: 'linOS Classic', desc: 'Невероятная тема. That\'s really an Evolution', legacyDesc: 'Почувствуйте, если бы linOS никогда не вышла в свет', swatch: 'linear-gradient(135deg,#081424,#00a8e8)' }
];

let state = {
  era: 'ios-26',
  md3Palette: 'ocean',
  ios26IconMode: 'default',
  fluentMode: 'win11',
  accentColor: '',
  classicStartStyle: '2000',
  legacyMode: false,
  autoApplyGnome: true
};

let lastStatus = null;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  document.getElementById('clockText').textContent = `${hh}:${mm}`;
}

function applyBranding() {
  const isLegacy = state.legacyMode || state.era === 'teos-legacy';
  document.getElementById('brandBadge').textContent = isLegacy ? 'lin' : 'Te';
  document.getElementById('brandTitle').textContent = isLegacy ? 'linOS 1.0' : 'TeOS 1.0';
  document.getElementById('brandSub').textContent = isLegacy
    ? 'One System. Every Era · Desktop Evolution'
    : 'That\'s Evolution · Desktop Evolution';
  document.getElementById('appsHeading').textContent = isLegacy ? 'Приложения linOS' : 'Приложения TeOS';
  document.getElementById('themesHeading').textContent = isLegacy
    ? 'Эпохи linOS 1.0 · GNOME Theme Engine'
    : 'Эпохи TeOS 1.0 · GNOME Theme Engine';

  document.querySelectorAll('[data-teos-text]').forEach((el) => {
    const base = el.getAttribute('data-teos-text');
    el.textContent = isLegacy ? base.replace(/TeOS/g, 'linOS') : base;
  });
}

function metroMode() { return state.metroModes?.[state.era] || (state.era === 'win8-reborn' ? 'dark' : 'light'); }
function renderEras() {
  document.getElementById('metroOptionsBar').classList.toggle('hidden', !['win8-classic','win8-reborn'].includes(state.era));
  document.querySelectorAll('#metroChips button').forEach(b => b.classList.toggle('active', b.dataset.mode === metroMode()));
  const isLegacy = state.legacyMode || state.era === 'teos-legacy';
  const grid = document.getElementById('erasGrid');
  grid.innerHTML = '';

  ERAS.forEach((era) => {
    if (isLegacy && era.hideInLegacy) return;
    const card = document.createElement('button');
    card.className = `era-card${state.era === era.id ? ' active' : ''}`;
    const title = isLegacy && era.legacyName ? era.legacyName : era.name;
    const desc = isLegacy && era.legacyDesc ? era.legacyDesc : era.desc;
    card.innerHTML = `
      <div class="era-swatch" style="background:${era.swatch}"></div>
      <div class="era-name">${title}</div>
      <div class="era-desc">${desc}</div>
    `;
    card.addEventListener('click', () => selectEra(era.id));
    grid.appendChild(card);
  });

  document.getElementById('md3OptionsBar').classList.toggle('hidden', state.era !== 'md3');
  document.getElementById('ios26OptionsBar').classList.toggle('hidden', state.era !== 'ios-26');
  document.getElementById('fluentOptionsBar').classList.toggle('hidden', state.era !== 'win-fluent');
  const classicBar = document.getElementById('classicStartOptionsBar');
  if (classicBar) classicBar.classList.toggle('hidden', state.era !== 'win-classic');

  document.querySelectorAll('#classicStartChips .opt-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.classicStart === (state.classicStartStyle || '2000'));
  });
  document.querySelectorAll('#accentChips .opt-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.accent === (state.accentColor || ''));
  });
  const ap = document.getElementById('accentColorPicker');
  if (ap && state.accentColor) ap.value = state.accentColor;

  document.querySelectorAll('#md3PaletteChips .opt-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.palette === state.md3Palette);
  });
  document.querySelectorAll('#ios26IconChips .opt-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.iconMode === state.ios26IconMode);
  });
  document.querySelectorAll('#fluentModeChips .opt-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.fluentMode === (state.fluentMode || 'win11'));
  });
}

function syncBodyAttrs() {
  document.body.dataset.era = state.era;
  document.body.dataset.metroMode = metroMode();
  document.body.dataset.md3Palette = state.md3Palette;
  document.body.dataset.ios26Icons = state.ios26IconMode;
  applyBranding();
  renderEras();
}

async function selectEra(eraId) {
  state.era = eraId;
  state.legacyMode = eraId === 'teos-legacy';
  await window.teosShell.setState(state);
  syncBodyAttrs();
  if (state.autoApplyGnome) {
    const res = await window.teosShell.applyEraToGnome(state.era, state.md3Palette, state.ios26IconMode, state.fluentMode || 'win11');
    if (res.ok) showToast(`Эпоха «${eraId}» применена ко всей системе GNOME`);
  }
}

async function refreshSystemStatus() {
  const s = await window.teosShell.getSystemStatus();
  lastStatus = s;
  document.getElementById('hostChip').textContent = `${s.hostname} · ${s.arch}`;
  document.getElementById('batteryText').textContent = s.battery.percent == null ? 'AC' : `${s.battery.percent}%`;
  document.getElementById('batteryDetail').textContent = s.battery.percent == null ? 'От сети' : `${s.battery.percent}% (${s.battery.status})`;
  document.getElementById('ramText').textContent = `${s.memUsedGb} / ${s.memTotalGb} ГБ`;
  document.getElementById('uptimeText').textContent = `${s.uptimeMin} мин`;

  document.getElementById('wifiText').textContent = s.wifi.enabled ? (s.wifi.ssid || 'Wi-Fi') : 'Выкл';
  document.getElementById('wifiToggleState').textContent = s.wifi.enabled ? (s.wifi.ssid || 'Вкл') : 'Выкл';
  document.getElementById('btnToggleWifi').classList.toggle('active', s.wifi.enabled);

  document.getElementById('oskToggleState').textContent = s.osk ? 'Вкл' : 'Выкл';
  document.getElementById('btnToggleOsk').classList.toggle('active', s.osk);

  document.getElementById('muteToggleState').textContent = s.volume.muted ? 'Без звука' : `${s.volume.percent}%`;
  document.getElementById('btnToggleMute').classList.toggle('active', !s.volume.muted);

  const brSlider = document.getElementById('brightnessSlider');
  if (document.activeElement !== brSlider) brSlider.value = s.brightness;
  document.getElementById('brightnessVal').textContent = `${s.brightness}%`;

  const volSlider = document.getElementById('volumeSlider');
  if (document.activeElement !== volSlider) volSlider.value = s.volume.percent;
  document.getElementById('volumeVal').textContent = `${s.volume.percent}%`;
}

async function init() {
  state = await window.teosShell.getState();
  document.querySelectorAll('#metroChips button').forEach(b => b.addEventListener('click', async () => {
    state.metroModes = {...state.metroModes, [state.era]: b.dataset.mode};
    await window.teosShell.setState(state);
    syncBodyAttrs();
    if (state.autoApplyGnome) await window.teosShell.applyEraToGnome(state.era,state.md3Palette,state.ios26IconMode,state.fluentMode);
  }));
  document.getElementById('autoApplyCheck').checked = state.autoApplyGnome !== false;
  syncBodyAttrs();
  updateClock();
  setInterval(updateClock, 10000);
  await refreshSystemStatus();
  setInterval(refreshSystemStatus, 4000);

  document.querySelectorAll('.app-tile').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const res = await window.teosShell.launchApp(btn.dataset.app);
      showToast(res.ok ? `Запуск ${btn.querySelector('.app-label').textContent}...` : `Ошибка запуска: ${res.error}`);
    });
  });

  document.getElementById('wifiPill').addEventListener('click', () => {
    window.teosShell.launchApp('wifi-settings');
  });

  document.getElementById('btnToggleWifi').addEventListener('click', async () => {
    const next = !(lastStatus && lastStatus.wifi && lastStatus.wifi.enabled);
    await window.teosShell.toggleWifi(next);
    await refreshSystemStatus();
  });

  document.getElementById('btnToggleOsk').addEventListener('click', async () => {
    const next = !(lastStatus && lastStatus.osk);
    await window.teosShell.toggleOsk(next);
    await refreshSystemStatus();
    showToast(next ? 'Экранная клавиатура включена' : 'Экранная клавиатура выключена');
  });

  document.getElementById('btnToggleMute').addEventListener('click', async () => {
    await window.teosShell.toggleMute();
    await refreshSystemStatus();
  });

  document.getElementById('brightnessSlider').addEventListener('input', (e) => {
    document.getElementById('brightnessVal').textContent = `${e.target.value}%`;
  });
  document.getElementById('brightnessSlider').addEventListener('change', async (e) => {
    await window.teosShell.setBrightness(e.target.value);
  });

  document.getElementById('volumeSlider').addEventListener('input', (e) => {
    document.getElementById('volumeVal').textContent = `${e.target.value}%`;
  });
  document.getElementById('volumeSlider').addEventListener('change', async (e) => {
    await window.teosShell.setVolume(e.target.value);
    await refreshSystemStatus();
  });

  document.getElementById('autoApplyCheck').addEventListener('change', async (e) => {
    state.autoApplyGnome = e.target.checked;
    await window.teosShell.setState(state);
  });

  document.querySelectorAll('#md3PaletteChips .opt-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.md3Palette = btn.dataset.palette;
      await window.teosShell.setState(state);
      syncBodyAttrs();
      if (state.autoApplyGnome) await window.teosShell.applyEraToGnome('md3', state.md3Palette, state.ios26IconMode, state.fluentMode);
    });
  });

  document.querySelectorAll('#ios26IconChips .opt-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.ios26IconMode = btn.dataset.iconMode;
      await window.teosShell.setState(state);
      syncBodyAttrs();
      if (state.autoApplyGnome) await window.teosShell.applyEraToGnome('ios-26', state.md3Palette, state.ios26IconMode, state.fluentMode);
    });
  });

  document.querySelectorAll('#fluentModeChips .opt-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.fluentMode = btn.dataset.fluentMode;
      await window.teosShell.setState(state);
      syncBodyAttrs();
      if (state.autoApplyGnome) {
        await window.teosShell.applyEraToGnome('win-fluent', state.md3Palette, state.ios26IconMode, state.fluentMode);
        showToast(state.fluentMode === 'win10' ? 'Включён Windows 10 (Fluent + Metro)' : 'Включён Windows 11 (Fluent)');
      }
    });
  });

  document.querySelectorAll('#classicStartChips .opt-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.classicStartStyle = btn.dataset.classicStart;
      await window.teosShell.setState(state);
      syncBodyAttrs();
      if (state.autoApplyGnome && state.era === 'win-classic') {
        await window.teosShell.applyEraToGnome('win-classic', state.md3Palette, state.ios26IconMode, state.fluentMode, undefined, state.accentColor, state.classicStartStyle);
        showToast(`Кнопка Пуск: ${state.classicStartStyle.toUpperCase()}`);
      }
    });
  });

  document.querySelectorAll('#accentChips .opt-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.accentColor = btn.dataset.accent;
      await window.teosShell.setState(state);
      if (state.accentColor) document.documentElement.style.setProperty('--accent', state.accentColor);
      else document.documentElement.style.removeProperty('--accent');
      syncBodyAttrs();
      if (state.autoApplyGnome) {
        await window.teosShell.applyEraToGnome(state.era, state.md3Palette, state.ios26IconMode, state.fluentMode, undefined, state.accentColor, state.classicStartStyle);
        showToast(state.accentColor ? `Акцент: ${state.accentColor}` : 'Акцент: Авто');
      }
    });
  });

  const accentPicker = document.getElementById('accentColorPicker');
  if (accentPicker) {
    accentPicker.addEventListener('change', async (e) => {
      state.accentColor = e.target.value;
      await window.teosShell.setState(state);
      document.documentElement.style.setProperty('--accent', state.accentColor);
      syncBodyAttrs();
      if (state.autoApplyGnome) {
        await window.teosShell.applyEraToGnome(state.era, state.md3Palette, state.ios26IconMode, state.fluentMode, undefined, state.accentColor, state.classicStartStyle);
        showToast(`Акцент: ${state.accentColor}`);
      }
    });
  }

  document.getElementById('btnApplyGnome').addEventListener('click', async () => {
    const res = await window.teosShell.applyEraToGnome(state.era, state.md3Palette, state.ios26IconMode, state.fluentMode, undefined, state.accentColor, state.classicStartStyle);
    showToast(res.ok ? `Весь GNOME обновлён под эпоху ${state.era}` : 'Не удалось применить к GNOME');
  });

  document.getElementById('btnResetGnome').addEventListener('click', async () => {
    await window.teosShell.resetGnome();
    showToast('Настройки GNOME сброшены к стандартным Ubuntu');
  });

  document.getElementById('btnExportProfile').addEventListener('click', async () => {
    const res = await window.teosShell.exportProfile(state);
    if (res.ok) showToast(`Профиль сохранён: ${res.filePath}`);
  });

  document.getElementById('btnImportProfile').addEventListener('click', async () => {
    const res = await window.teosShell.importProfile();
    if (res.ok && res.state) {
      state = res.state;
      syncBodyAttrs();
      if (state.autoApplyGnome) await window.teosShell.applyEraToGnome(state.era, state.md3Palette);
      showToast(`Профиль импортирован! Активна эпоха: ${state.era}`);
    }
  });
}

init();
