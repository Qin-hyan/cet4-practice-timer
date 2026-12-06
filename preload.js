'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('timerAPI', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:save', patch),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  flashWindow: () => ipcRenderer.invoke('window:flash'),
  stopFlash: () => ipcRenderer.invoke('window:stop-flash'),
  startShake: (durationMs) => ipcRenderer.invoke('window:shake-start', durationMs),
  stopShake: () => ipcRenderer.invoke('window:shake-stop'),
  shakePulse: () => ipcRenderer.invoke('window:shake-pulse'),
  getDataInfo: () => ipcRenderer.invoke('data:get-info'),
  chooseDataPath: () => ipcRenderer.invoke('data:choose'),
});