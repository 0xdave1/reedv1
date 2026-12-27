'use strict';

const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
  shell,
  session,
  systemPreferences,
} = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

let server = null;
let appOrigin = null;
let mainWindow = null;
let prompterWindow = null;
let tray = null;
let isQuitting = false;

let currentPayload = {
  title: 'Untitled script',
  body: '',
  settings: {
    wpm: 160,
    fontSize: 32,
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 500,
    textAlign: 'left',
    lineSpacing: 1.5,
    textColor: 'white',
    bgTransparency: 85,
    mirrorText: false,
    countdown: 3,
    readingWidth: 85,
  },
};

let currentWindowSize = { width: 580, height: 300 };
let isProgrammaticResize = false;

const desktopState = {
  prompterOpen: false,
  alwaysOnTop: true,
  clickThrough: false,
  platform: process.platform,
};

function sanitizeNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeWindowSize(raw) {
  if (!raw || typeof raw !== 'object') return currentWindowSize;
  return {
    width: Math.round(sanitizeNumber(raw.width, 320, 1080, currentWindowSize.width)),
    height: Math.round(sanitizeNumber(raw.height, 160, 620, currentWindowSize.height)),
  };
}

function sanitizeSettingsPatch(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const patch = {};
  if (raw.wpm !== undefined) patch.wpm = Math.round(sanitizeNumber(raw.wpm, 60, 300, currentPayload.settings.wpm));
  if (raw.fontSize !== undefined) patch.fontSize = Math.round(sanitizeNumber(raw.fontSize, 20, 48, currentPayload.settings.fontSize));
  if (raw.bgTransparency !== undefined) {
    patch.bgTransparency = Math.round(sanitizeNumber(raw.bgTransparency, 15, 100, currentPayload.settings.bgTransparency));
  }
  if (typeof raw.mirrorText === 'boolean') patch.mirrorText = raw.mirrorText;
  return Object.keys(patch).length > 0 ? patch : null;
}

function sanitizePayload(raw) {
  if (!raw || typeof raw !== 'object') return currentPayload;
  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const allowedFonts = ['Plus Jakarta Sans', 'Inter', 'JetBrains Mono'];
  const allowedAlign = ['left', 'center', 'right'];
  const allowedColors = ['white', 'cream', 'amber'];
  const allowedWeights = [400, 500, 600];
  const allowedSpacing = [1.3, 1.5, 1.8];
  const allowedCountdowns = [0, 3, 5, 10];

  const weight = Number(s.fontWeight);
  const spacing = Number(s.lineSpacing);
  const countdown = Number(s.countdown);

  return {
    title: typeof raw.title === 'string' ? raw.title.slice(0, 200) : 'Untitled script',
    body: typeof raw.body === 'string' ? raw.body.slice(0, 200000) : '',
    settings: {
      wpm: sanitizeNumber(s.wpm, 60, 300, currentPayload.settings.wpm),
      fontSize: sanitizeNumber(s.fontSize, 20, 48, currentPayload.settings.fontSize),
      fontFamily: allowedFonts.includes(s.fontFamily) ? s.fontFamily : currentPayload.settings.fontFamily,
      fontWeight: allowedWeights.includes(weight) ? weight : currentPayload.settings.fontWeight,
      textAlign: allowedAlign.includes(s.textAlign) ? s.textAlign : currentPayload.settings.textAlign,
      lineSpacing: allowedSpacing.includes(spacing) ? spacing : currentPayload.settings.lineSpacing,
      textColor: allowedColors.includes(s.textColor) ? s.textColor : currentPayload.settings.textColor,
      bgTransparency: sanitizeNumber(s.bgTransparency, 15, 100, currentPayload.settings.bgTransparency),
      mirrorText: Boolean(s.mirrorText),
      countdown: allowedCountdowns.includes(countdown) ? countdown : currentPayload.settings.countdown,
      readingWidth: sanitizeNumber(s.readingWidth, 60, 100, currentPayload.settings.readingWidth),
    },
  };
}

function resolveDistDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'dist');
  }
  return path.resolve(__dirname, '..', '..', 'dist');
}

function startStaticServer(distDir) {
  const normalizedRoot = path.resolve(distDir);
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405);
          res.end();
          return;
        }
        let decodedPath;
        try {
          decodedPath = decodeURIComponent(reqUrl.pathname);
        } catch {
          res.writeHead(400);
          res.end();
          return;
        }
        const safeRel = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
        let filePath = path.resolve(normalizedRoot, safeRel);
        if (filePath !== normalizedRoot && !filePath.startsWith(normalizedRoot + path.sep)) {
          res.writeHead(403);
          res.end();
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          if (path.extname(safeRel)) {
            res.writeHead(404);
            res.end('Not found');
            return;
          }
          filePath = path.join(normalizedRoot, 'index.html');
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(filePath).pipe(res);
      } catch {
        res.writeHead(500);
        res.end();
      }
    });
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to start local server'));
        return;
      }
      server = srv;
      appOrigin = `http://127.0.0.1:${addr.port}`;
      resolve(appOrigin);
    });
  });
}

function broadcastState() {
  desktopState.prompterOpen = Boolean(prompterWindow && !prompterWindow.isDestroyed() && prompterWindow.isVisible());
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('reed:state-change', { ...desktopState });
  }
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    prompterWindow.webContents.send('prompter:state', {
      alwaysOnTop: desktopState.alwaysOnTop,
      clickThrough: desktopState.clickThrough,
    });
  }
  updateTrayMenu();
}

function isSameAppOrigin(urlString) {
  if (!appOrigin || typeof urlString !== 'string') return false;
  try {
    return new URL(urlString).origin === appOrigin;
  } catch {
    return false;
  }
}

function setupPermissions() {
  const defaultSession = session.defaultSession;
  defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const allowed = ['media', 'mediaKeySystem', 'clipboard-read', 'clipboard-sanitized-write'];
    const requestingUrl = details?.requestingUrl || webContents.getURL();
    callback(allowed.includes(permission) && isSameAppOrigin(requestingUrl));
  });
  defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    const allowed = ['media', 'mediaKeySystem', 'clipboard-read', 'clipboard-sanitized-write'];
    const origin = requestingOrigin || (webContents ? webContents.getURL() : '');
    return allowed.includes(permission) && isSameAppOrigin(origin);
  });
}

async function requestMacMediaAccessIfNeeded() {
  if (process.platform !== 'darwin') return;
  try {
    if (systemPreferences.getMediaAccessStatus('camera') === 'not-determined') {
      await systemPreferences.askForMediaAccess('camera');
    }
    if (systemPreferences.getMediaAccessStatus('microphone') === 'not-determined') {
      await systemPreferences.askForMediaAccess('microphone');
    }
  } catch {
    // User can grant permissions in System Settings when recording starts.
  }
}

function createMainWindow(url) {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#F9FAF6',
    title: 'REED',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 16, y: 16 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    // Allow Firebase Auth popup flows when opened on HTTPS OAuth hosts; open everything else externally.
    if (targetUrl.startsWith('https://') && /accounts\.google\.com|firebaseapp\.com|googleapis\.com/.test(targetUrl)) {
      return { action: 'allow' };
    }
    if (targetUrl.startsWith('https://') || targetUrl.startsWith('http://')) {
      void shell.openExternal(targetUrl);
    }
    return { action: 'deny' };
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  void win.loadURL(url);
  mainWindow = win;
  return win;
}

function applyPrompterSize(rawSize) {
  const next = sanitizeWindowSize(rawSize);
  currentWindowSize = next;
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    const bounds = prompterWindow.getBounds();
    const display = screen.getDisplayMatching(bounds);
    const workArea = display.workArea;
    const centerX = bounds.x + Math.round(bounds.width / 2);
    const targetX = Math.max(
      workArea.x,
      Math.min(workArea.x + workArea.width - next.width, centerX - Math.round(next.width / 2))
    );
    const targetY = Math.max(
      workArea.y,
      Math.min(workArea.y + workArea.height - next.height, bounds.y)
    );
    isProgrammaticResize = true;
    prompterWindow.setBounds({ x: targetX, y: targetY, width: next.width, height: next.height });
    setTimeout(() => {
      isProgrammaticResize = false;
    }, 80);
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('reed:prompter-size-change', { ...next });
  }
  if (prompterWindow && !prompterWindow.isDestroyed() && !prompterWindow.webContents.isLoading()) {
    prompterWindow.webContents.send('prompter:state', {
      alwaysOnTop: desktopState.alwaysOnTop,
      clickThrough: desktopState.clickThrough,
      windowSize: { ...next },
    });
  }
  return next;
}

function createPrompterWindow() {
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    return prompterWindow;
  }

  const primary = screen.getPrimaryDisplay();
  const workArea = primary.workArea;
  const width = Math.min(workArea.width, currentWindowSize.width);
  const height = Math.min(workArea.height, currentWindowSize.height);
  const x = Math.round(workArea.x + (workArea.width - width) / 2);
  const y = Math.round(workArea.y + 12);

  const win = new BrowserWindow({
    width,
    height,
    minWidth: 320,
    minHeight: 160,
    maxWidth: 1080,
    maxHeight: 620,
    x,
    y,
    frame: false,
    transparent: true,
    type: process.platform === 'darwin' ? 'panel' : undefined,
    alwaysOnTop: desktopState.alwaysOnTop,
    hasShadow: false,
    resizable: true,
    movable: true,
    fullscreenable: false,
    backgroundColor: '#00000000',
    title: 'REED Floating Prompter',
    webPreferences: {
      preload: path.join(__dirname, 'prompter-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (desktopState.alwaysOnTop) {
    win.setAlwaysOnTop(true, 'screen-saver');
  }
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  win.on('show', broadcastState);
  win.on('hide', broadcastState);
  win.on('resize', () => {
    if (isProgrammaticResize || win.isDestroyed()) return;
    const { width: w, height: h } = win.getBounds();
    currentWindowSize = sanitizeWindowSize({ width: w, height: h });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('reed:prompter-size-change', { ...currentWindowSize });
    }
    if (!win.webContents.isLoading()) {
      win.webContents.send('prompter:state', {
        alwaysOnTop: desktopState.alwaysOnTop,
        clickThrough: desktopState.clickThrough,
        windowSize: { ...currentWindowSize },
      });
    }
  });
  win.on('closed', () => {
    prompterWindow = null;
    desktopState.prompterOpen = false;
    desktopState.clickThrough = false;
    broadcastState();
  });

  win.webContents.on('did-finish-load', () => {
    win.webContents.send('prompter:update', currentPayload);
    win.webContents.send('prompter:state', {
      alwaysOnTop: desktopState.alwaysOnTop,
      clickThrough: desktopState.clickThrough,
      windowSize: { ...currentWindowSize },
    });
  });

  void win.loadFile(path.join(__dirname, 'prompter.html'));
  prompterWindow = win;
  return win;
}

function showPrompter(payload) {
  if (payload) {
    currentPayload = sanitizePayload(payload);
    if (payload.windowSize) {
      currentWindowSize = sanitizeWindowSize(payload.windowSize);
    }
  }
  const win = createPrompterWindow();
  if (payload?.windowSize) {
    applyPrompterSize(payload.windowSize);
  }
  if (desktopState.clickThrough) {
    win.showInactive();
  } else {
    win.show();
    win.focus();
  }
  if (!win.webContents.isLoading()) {
    win.webContents.send('prompter:update', currentPayload);
  }
  broadcastState();
  return { ...desktopState };
}

function hidePrompter() {
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    prompterWindow.hide();
  }
  broadcastState();
  return { ...desktopState };
}

function setClickThrough(enabled) {
  desktopState.clickThrough = Boolean(enabled);
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    prompterWindow.setIgnoreMouseEvents(desktopState.clickThrough, { forward: true });
  }
  broadcastState();
  return desktopState.clickThrough;
}

function setAlwaysOnTop(enabled) {
  desktopState.alwaysOnTop = Boolean(enabled);
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    prompterWindow.setAlwaysOnTop(desktopState.alwaysOnTop, desktopState.alwaysOnTop ? 'screen-saver' : 'normal');
  }
  broadcastState();
  return desktopState.alwaysOnTop;
}

function sendPrompterCommand(command) {
  if (prompterWindow && !prompterWindow.isDestroyed()) {
    prompterWindow.webContents.send('prompter:command', command);
  }
}

function updateTrayMenu() {
  if (!tray) return;
  const open = Boolean(prompterWindow && !prompterWindow.isDestroyed() && prompterWindow.isVisible());
  const mod = process.platform === 'darwin' ? 'Cmd+Shift' : 'Ctrl+Shift';
  const menu = Menu.buildFromTemplate([
    {
      label: 'Open REED Studio',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.show();
          mainWindow.focus();
        } else if (appOrigin) {
          createMainWindow(appOrigin);
        }
      },
    },
    { type: 'separator' },
    {
      label: open ? `Hide Floating Prompter (${mod}+H)` : `Show Floating Prompter (${mod}+H)`,
      click: () => (open ? hidePrompter() : showPrompter()),
    },
    {
      label: `Play / Pause (${mod}+Space)`,
      enabled: open,
      click: () => sendPrompterCommand({ type: 'toggle-play' }),
    },
    {
      label: `Restart Script (${mod}+R)`,
      enabled: open,
      click: () => sendPrompterCommand({ type: 'restart' }),
    },
    { type: 'separator' },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: desktopState.alwaysOnTop,
      click: (item) => setAlwaysOnTop(item.checked),
    },
    {
      label: 'Click-Through Mode',
      type: 'checkbox',
      checked: desktopState.clickThrough,
      enabled: open,
      click: (item) => setClickThrough(item.checked),
    },
    { type: 'separator' },
    {
      label: 'Quit REED',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  const trayPath = path.join(__dirname, '..', 'assets', 'tray.png');
  if (!fs.existsSync(trayPath)) return;
  let icon = nativeImage.createFromPath(trayPath);
  if (process.platform === 'darwin') {
    icon = icon.resize({ width: 18, height: 18 });
  }
  tray = new Tray(icon);
  tray.setToolTip('REED — Teleprompter Studio');
  tray.on('click', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  updateTrayMenu();
}

function registerGlobalShortcuts() {
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    sendPrompterCommand({ type: 'toggle-play' });
  });
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (prompterWindow && !prompterWindow.isDestroyed() && prompterWindow.isVisible()) {
      hidePrompter();
    } else {
      showPrompter();
    }
  });
  globalShortcut.register('CommandOrControl+Shift+R', () => {
    sendPrompterCommand({ type: 'restart' });
  });
  globalShortcut.register('CommandOrControl+Shift+Up', () => {
    sendPrompterCommand({ type: 'wpm-delta', delta: 10 });
  });
  globalShortcut.register('CommandOrControl+Shift+Down', () => {
    sendPrompterCommand({ type: 'wpm-delta', delta: -10 });
  });
  globalShortcut.register('CommandOrControl+Shift+M', () => {
    sendPrompterCommand({ type: 'toggle-mirror' });
  });
}

function registerIpcHandlers() {
  ipcMain.handle('reed:get-state', () => ({ ...desktopState }));
  ipcMain.handle('reed:open-prompter', (_event, payload) => showPrompter(payload));
  ipcMain.handle('reed:close-prompter', () => hidePrompter());
  ipcMain.on('reed:sync-prompter', (_event, payload) => {
    currentPayload = sanitizePayload(payload);
    if (prompterWindow && !prompterWindow.isDestroyed() && !prompterWindow.webContents.isLoading()) {
      prompterWindow.webContents.send('prompter:update', currentPayload);
    }
  });
  ipcMain.on('reed:set-prompter-size', (_event, size) => {
    applyPrompterSize(size);
  });
  ipcMain.handle('reed:toggle-always-on-top', () => setAlwaysOnTop(!desktopState.alwaysOnTop));
  ipcMain.handle('reed:toggle-click-through', () => setClickThrough(!desktopState.clickThrough));

  // Prompter-window scoped IPC handlers
  ipcMain.on('prompter:close', () => {
    hidePrompter();
  });
  ipcMain.on('prompter:set-click-through', (_event, enabled) => {
    setClickThrough(enabled);
  });
  ipcMain.on('prompter:set-size', (_event, size) => {
    applyPrompterSize(size);
  });
  ipcMain.on('prompter:settings-change', (_event, rawPatch) => {
    const patch = sanitizeSettingsPatch(rawPatch);
    if (!patch) return;
    currentPayload = {
      ...currentPayload,
      settings: { ...currentPayload.settings, ...patch },
    };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('reed:prompter-settings-change', patch);
    }
  });
  ipcMain.on('prompter:focus-studio', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    app.setName('REED');
    setupPermissions();
    await requestMacMediaAccessIfNeeded();
    registerIpcHandlers();

    const distDir = resolveDistDir();
    const url = await startStaticServer(distDir);
    createMainWindow(url);
    createTray();
    registerGlobalShortcuts();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0 && appOrigin) {
        createMainWindow(appOrigin);
      } else if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
      }
    });
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (server) {
      server.close();
      server = null;
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' || isQuitting) {
      app.quit();
    }
  });
}
