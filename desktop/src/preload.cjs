'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('reedDesktop', {
  isDesktop: true,
  platform: process.platform,
  getState: () => ipcRenderer.invoke('reed:get-state'),
  openPrompter: (payload) => ipcRenderer.invoke('reed:open-prompter', payload),
  closePrompter: () => ipcRenderer.invoke('reed:close-prompter'),
  syncPrompter: (payload) => ipcRenderer.send('reed:sync-prompter', payload),
  setPrompterSize: (size) => ipcRenderer.send('reed:set-prompter-size', size),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('reed:toggle-always-on-top'),
  toggleClickThrough: () => ipcRenderer.invoke('reed:toggle-click-through'),
  onStateChange: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, state) => listener(state);
    ipcRenderer.on('reed:state-change', handler);
    return () => {
      ipcRenderer.removeListener('reed:state-change', handler);
    };
  },
  onPrompterSettingsChange: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, patch) => listener(patch);
    ipcRenderer.on('reed:prompter-settings-change', handler);
    return () => {
      ipcRenderer.removeListener('reed:prompter-settings-change', handler);
    };
  },
  onPrompterSizeChange: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const handler = (_event, size) => listener(size);
    ipcRenderer.on('reed:prompter-size-change', handler);
    return () => {
      ipcRenderer.removeListener('reed:prompter-size-change', handler);
    };
  },
});
