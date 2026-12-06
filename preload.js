'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('timerAPI', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  flashWindow: () => ipcRenderer.invoke('window:flash'),
  stopFlash: () => ipcRenderer.invoke('window:stop-flash'),
});
