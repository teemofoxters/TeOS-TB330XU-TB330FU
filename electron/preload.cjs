const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('teosShell', {

  setLivePride:(id,speed,mode)=>ipcRenderer.invoke('live-pride:set',{id,speed,mode}),
  listThemes:()=>ipcRenderer.invoke('studio:list'),
  saveTheme:(name,colors)=>ipcRenderer.invoke('studio:save',{name,colors}),
  getColorMode: () =>
    ipcRenderer.invoke('gnome:get-color-mode'),
  setColorMode: (mode) =>
    ipcRenderer.invoke('gnome:set-color-mode', mode),
  getState: () => ipcRenderer.invoke('state:get'),
  setState: (patch) => ipcRenderer.invoke('state:set', patch),
  getSystemStatus: () => ipcRenderer.invoke('system:status'),
  setVolume: (percent) => ipcRenderer.invoke('system:set-volume', percent),
  toggleMute: () => ipcRenderer.invoke('system:toggle-mute'),
  setBrightness: (percent) => ipcRenderer.invoke('system:set-brightness', percent),
  toggleWifi: (enable) => ipcRenderer.invoke('system:toggle-wifi', enable),
  toggleOsk: (enable) => ipcRenderer.invoke('system:toggle-osk', enable),
  launchApp: (appId) => ipcRenderer.invoke('system:launch-app', appId),
  applyEraToGnome: (eraId, md3Palette, ios26IconMode, fluentMode, prideMode, accentColor, classicStartStyle) => ipcRenderer.invoke('gnome:apply-era', { eraId, md3Palette, ios26IconMode, fluentMode, prideMode, accentColor, classicStartStyle }),
  resetGnome: () => ipcRenderer.invoke('gnome:reset'),
  exportProfile: (state) => ipcRenderer.invoke('profile:export', state),
  importProfile: () => ipcRenderer.invoke('profile:import')
});
