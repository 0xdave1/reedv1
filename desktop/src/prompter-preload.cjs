'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('reedPrompter', {
  close: () => ipcRenderer.send('prompter:close'),
  setClickThrough: (enabled) => ipcRenderer.send('prompter:set-click-through', Boolean(enabled)),
  setSize: (size) => ipcRenderer.send('prompter:set-size', size),
  notifySettingsChange: (patch) => ipcRenderer.send('prompter:settings-change', patch),
  focusStudio: () => ipcRenderer.send('prompter:focus-studio'),
  onUpdate: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, payload) => listener(payload);
    ipcRenderer.on('prompter:update', handler);
    return () => ipcRenderer.removeListener('prompter:update', handler);
  },
  onCommand: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, command) => listener(command);
    ipcRenderer.on('prompter:command', handler);
    return () => ipcRenderer.removeListener('prompter:command', handler);
  },
  onState: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, state) => listener(state);
    ipcRenderer.on('prompter:state', handler);
    return () => ipcRenderer.removeListener('prompter:state', handler);
  },
});
