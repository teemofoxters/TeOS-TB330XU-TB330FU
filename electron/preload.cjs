const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('teosShell', {
  getState: () => ipcRenderer.invoke('state:get'),
  setState: (patch) => ipcRenderer.invoke('state:set', patch),
  getSystemStatus: () => ipcRenderer.invoke('system:status'),
  setVolume: (percent) => ipcRenderer.invoke('system:set-volume', percent),
  toggleMute: () => ipcRenderer.invoke('system:toggle-mute'),
  setBrightness: (percent) => ipcRenderer.invoke('system:set-brightness', percent),
  toggleWifi: (enable) => ipcRenderer.invoke('system:toggle-wifi', enable),
  toggleOsk: (enable) => ipcRenderer.invoke('system:toggle-osk', enable),
  launchApp: (appId) => ipcRenderer.invoke('system:launch-app', appId),
  applyEraToGnome: (eraId, md3Palette, ios26IconMode, fluentMode) => ipcRenderer.invoke('gnome:apply-era', { eraId, md3Palette, ios26IconMode, fluentMode }),
  resetGnome: () => ipcRenderer.invoke('gnome:reset'),
  exportProfile: (state) => ipcRenderer.invoke('profile:export', state),
  importProfile: () => ipcRenderer.invoke('profile:import')
});
