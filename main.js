'use strict';

const { app, BrowserWindow, ipcMain, Menu, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_NAME = '四级阅读计时器';
const APP_ID = 'com.cet4.reading-timer';
const WINDOW_SIZE = 288;
const TASK_DEFAULT_MINUTES = Object.freeze([30, 10, 15, 25, 5]);
const DEFAULT_SETTINGS = Object.freeze({
  taskMinutes: [...TASK_DEFAULT_MINUTES],
  alwaysOnTop: true,
  soundEnabled: true,
});

app.setName(APP_NAME);

if (process.env.CET4_TIMER_USER_DATA) {
  app.setPath('userData', path.resolve(process.env.CET4_TIMER_USER_DATA));
}

let mainWindow = null;
let settings = { ...DEFAULT_SETTINGS };
let settingsPath = '';
let windowStatePath = '';
let moveSaveTimer = null;
let flashTimer = null;

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function sanitizeTaskMinutes(input) {
  const values = Array.isArray(input) ? input : [];
  return TASK_DEFAULT_MINUTES.map((fallback, index) =>
    clampInt(values[index], 1, 180, fallback),
  );
}

function sanitizeSettings(input = {}) {
  return {
    taskMinutes: sanitizeTaskMinutes(input.taskMinutes),
    alwaysOnTop:
      typeof input.alwaysOnTop === 'boolean'
        ? input.alwaysOnTop
        : DEFAULT_SETTINGS.alwaysOnTop,
    soundEnabled:
      typeof input.soundEnabled === 'boolean'
        ? input.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
  };
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(file, data) {
  const tempFile = `${file}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tempFile, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tempFile, file);
}

function loadSettings() {
  settingsPath = path.join(app.getPath('userData'), 'settings.json');
  settings = sanitizeSettings(readJson(settingsPath, DEFAULT_SETTINGS));
}

function persistSettings() {
  writeJsonAtomic(settingsPath, settings);
}

function initialWindowPosition() {
  const saved = readJson(windowStatePath, null);
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    const desired = {
      x: Math.round(saved.x),
      y: Math.round(saved.y),
      width: WINDOW_SIZE,
      height: WINDOW_SIZE,
    };
    const workArea = screen.getDisplayMatching(desired).workArea;
    return {
      x: Math.min(Math.max(desired.x, workArea.x), workArea.x + workArea.width - WINDOW_SIZE),
      y: Math.min(Math.max(desired.y, workArea.y), workArea.y + workArea.height - WINDOW_SIZE),
    };
  }

  const workArea = screen.getPrimaryDisplay().workArea;
  return {
    x: workArea.x + workArea.width - WINDOW_SIZE - 24,
    y: workArea.y + 24,
  };
}

function persistWindowPosition() {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMinimized()) return;
  const [x, y] = mainWindow.getPosition();
  writeJsonAtomic(windowStatePath, { x, y });
}

function scheduleWindowPositionSave() {
  clearTimeout(moveSaveTimer);
  moveSaveTimer = setTimeout(persistWindowPosition, 350);
}

function stopFlash() {
  clearTimeout(flashTimer);
  flashTimer = null;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.flashFrame(false);
  }
}

function createWindow() {
  const position = initialWindowPosition();

  mainWindow = new BrowserWindow({
    width: WINDOW_SIZE,
    height: WINDOW_SIZE,
    useContentSize: true,
    x: position.x,
    y: position.y,
    title: APP_NAME,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    frame: false,
    thickFrame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    roundedCorners: false,
    hasShadow: false,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      spellcheck: false,
    },
  });

  mainWindow.setAlwaysOnTop(settings.alwaysOnTop, 'floating');
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.setContentSize(WINDOW_SIZE, WINDOW_SIZE);
    mainWindow.show();
  });

  mainWindow.on('moved', scheduleWindowPositionSave);
  mainWindow.on('focus', stopFlash);
  mainWindow.on('close', persistWindowPosition);
  mainWindow.on('closed', () => {
    clearTimeout(moveSaveTimer);
    clearTimeout(flashTimer);
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });
}

function registerIpcHandlers() {
  ipcMain.handle('settings:get', () => settings);

  ipcMain.handle('settings:save', (_event, patch) => {
    const previous = settings;
    settings = sanitizeSettings({ ...settings, ...(patch || {}) });
    persistSettings();

    if (
      mainWindow &&
      !mainWindow.isDestroyed() &&
      previous.alwaysOnTop !== settings.alwaysOnTop
    ) {
      mainWindow.setAlwaysOnTop(settings.alwaysOnTop, 'floating');
    }

    return settings;
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  });

  ipcMain.handle('window:flash', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.flashFrame(true);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(stopFlash, 15000);
  });

  ipcMain.handle('window:stop-flash', stopFlash);
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId(APP_ID);
    Menu.setApplicationMenu(null);
    loadSettings();
    windowStatePath = path.join(app.getPath('userData'), 'window-state.json');
    registerIpcHandlers();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
