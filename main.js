'use strict';

const { app, BrowserWindow, ipcMain, Menu, screen, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_NAME = 'CET46练习计时器';
const DISPLAY_NAME = 'CET-4/6练习计时器';
const APP_ID = 'com.cet46.practice-timer';
const WINDOW_WIDTH = 376;
const WINDOW_HEIGHT = 424;

const TASK_IDS = Object.freeze([
  'writing',
  'listening',
  'reading',
  'translation',
]);
const TASK_DEFAULT_MINUTES = Object.freeze([30, 25, 40, 30]);
const READING_DEFAULT_MINUTES = Object.freeze({
  combined: 20,
  single1: 10,
  single2: 10,
  long: 15,
  vocab: 5,
});
const READING_IDS = Object.freeze([
  'careful',
  'careful-1',
  'careful-2',
  'long',
  'vocab',
]);
const READING_DEFAULT_ORDER = Object.freeze({
  combined: Object.freeze(['careful', 'long', 'vocab']),
  split: Object.freeze(['careful-1', 'careful-2', 'long', 'vocab']),
});
const DEFAULT_SETTINGS = Object.freeze({
  mode: 'practice',
  taskMinutes: [...TASK_DEFAULT_MINUTES],
  practiceOrder: [...TASK_IDS],
  practiceTotalEnabled: true,
  readingMinutes: { ...READING_DEFAULT_MINUTES },
  readingOrder: {
    combined: [...READING_DEFAULT_ORDER.combined],
    split: [...READING_DEFAULT_ORDER.split],
  },
  readingSplit: false,
  readingMidpointEnabled: true,
  readingOverWarningSuppressed: false,
  examSimulation: false,
  examLevel: 'cet4',
  seenGuides: Object.freeze({ exam: false, practice: false, reading: false }),
  alwaysOnTop: true,
  soundEnabled: true,
  shakeEnabled: true,
  reddenEnabled: true,
});

// 抖动：每 3.5 秒抖一次，一次约 0.4 秒；持续抖动直到用户暂停/重置。
const SHAKE_INTERVAL_MS = 3500;
const SHAKE_SEQUENCE = Object.freeze([
  [14, 0],
  [11, 0],
  [8, 0],
  [5, 0],
  [2, 0],
  [0, 0],
  [-14, 0],
  [-11, 0],
  [-8, 0],
  [-5, 0],
  [-2, 0],
  [0, 0],
]);

app.setName(APP_NAME);

const DATA_LOCATION_FILE = 'cet46-practice-timer-location.json';
const LEGACY_DATA_LOCATION_FILE = 'cet4-practice-timer-location.json';
const LEGACY_APP_NAMES = Object.freeze(['四级练习计时器', '四级阅读计时器']);

function legacyUserDataDirs() {
  return LEGACY_APP_NAMES.map((name) => path.join(app.getPath('appData'), name));
}

function defaultUserDataDir() {
  return path.join(app.getPath('appData'), APP_NAME);
}

function pointerFilePath() {
  return path.join(app.getPath('appData'), DATA_LOCATION_FILE);
}

function readPointedDataDir() {
  for (const fileName of [DATA_LOCATION_FILE, LEGACY_DATA_LOCATION_FILE]) {
    try {
      const data = JSON.parse(
        fs.readFileSync(path.join(app.getPath('appData'), fileName), 'utf8'),
      );
      if (typeof data.dataDir === 'string' && path.isAbsolute(data.dataDir)) {
        return data.dataDir;
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

function copyIfMissing(fromDir, toDir, fileName) {
  const from = path.join(fromDir, fileName);
  const to = path.join(toDir, fileName);
  if (fs.existsSync(from) && !fs.existsSync(to)) {
    try {
      fs.mkdirSync(toDir, { recursive: true });
      fs.copyFileSync(from, to);
    } catch {
      /* ignore */
    }
  }
}

function resolveUserDataDir() {
  if (process.env.CET4_TIMER_USER_DATA) {
    return path.resolve(process.env.CET4_TIMER_USER_DATA);
  }

  const pointed = readPointedDataDir();
  if (pointed) {
    fs.mkdirSync(pointed, { recursive: true });
    return pointed;
  }

  const target = defaultUserDataDir();
  legacyUserDataDirs().forEach((legacy) => {
    if (target !== legacy) {
      copyIfMissing(legacy, target, 'settings.json');
      copyIfMissing(legacy, target, 'window-state.json');
    }
  });
  return target;
}

const userDataDir = resolveUserDataDir();
fs.mkdirSync(userDataDir, { recursive: true });
app.setPath('userData', userDataDir);

let mainWindow = null;
let settings = { ...DEFAULT_SETTINGS };
let settingsPath = '';
let windowStatePath = '';
let moveSaveTimer = null;
let flashTimer = null;

let shaking = false;
let shakeBase = null;
let shakeInterval = null;
let shakeBurstTimer = null;
let shakeStopTimer = null;
let shakeInfinite = false;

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

function sanitizePracticeOrder(input) {
  const order = [];
  const seen = new Set();
  if (Array.isArray(input)) {
    input.forEach((id) => {
      if (TASK_IDS.includes(id) && !seen.has(id)) {
        seen.add(id);
        order.push(id);
      }
    });
  }
  TASK_IDS.forEach((id) => {
    if (!seen.has(id)) order.push(id);
  });
  return order;
}

function sanitizeReadingMinutes(input) {
  const source = input && typeof input === 'object' ? input : {};
  return {
    combined: clampInt(
      source.combined,
      1,
      180,
      READING_DEFAULT_MINUTES.combined,
    ),
    single1: clampInt(source.single1, 1, 180, READING_DEFAULT_MINUTES.single1),
    single2: clampInt(source.single2, 1, 180, READING_DEFAULT_MINUTES.single2),
    long: clampInt(source.long, 1, 180, READING_DEFAULT_MINUTES.long),
    vocab: clampInt(source.vocab, 1, 180, READING_DEFAULT_MINUTES.vocab),
  };
}

function sanitizeOrderList(input, allowedIds, fallback) {
  const order = [];
  const seen = new Set();
  if (Array.isArray(input)) {
    input.forEach((id) => {
      if (allowedIds.includes(id) && !seen.has(id)) {
        seen.add(id);
        order.push(id);
      }
    });
  }
  fallback.forEach((id) => {
    if (!seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  });
  return order;
}

function sanitizeReadingOrder(input) {
  const source = input && typeof input === 'object' ? input : {};
  return {
    combined: sanitizeOrderList(
      source.combined,
      ['careful', 'long', 'vocab'],
      READING_DEFAULT_ORDER.combined,
    ),
    split: sanitizeOrderList(
      source.split,
      ['careful-1', 'careful-2', 'long', 'vocab'],
      READING_DEFAULT_ORDER.split,
    ),
  };
}

function sanitizeSeenGuides(input) {
  const source = input && typeof input === 'object' ? input : {};
  return {
    exam: source.exam === true,
    practice: source.practice === true,
    reading: source.reading === true,
  };
}

function isValidPracticeOrder(input) {
  return (
    Array.isArray(input) &&
    input.length === TASK_IDS.length &&
    new Set(input).size === TASK_IDS.length &&
    input.every((id) => TASK_IDS.includes(id))
  );
}

function sanitizeSettings(input = {}) {
  const orderValid = isValidPracticeOrder(input.practiceOrder);
  const mode =
    input.mode === 'exam' || input.mode === 'reading' ? input.mode : 'practice';
  return {
    mode,
    taskMinutes: orderValid
      ? sanitizeTaskMinutes(input.taskMinutes)
      : [...TASK_DEFAULT_MINUTES],
    practiceOrder: sanitizePracticeOrder(input.practiceOrder),
    practiceTotalEnabled:
      typeof input.practiceTotalEnabled === 'boolean'
        ? input.practiceTotalEnabled
        : DEFAULT_SETTINGS.practiceTotalEnabled,
    readingMinutes: sanitizeReadingMinutes(input.readingMinutes),
    readingOrder: sanitizeReadingOrder(input.readingOrder),
    readingSplit:
      typeof input.readingSplit === 'boolean'
        ? input.readingSplit
        : DEFAULT_SETTINGS.readingSplit,
    readingMidpointEnabled:
      typeof input.readingMidpointEnabled === 'boolean'
        ? input.readingMidpointEnabled
        : DEFAULT_SETTINGS.readingMidpointEnabled,
    readingOverWarningSuppressed:
      typeof input.readingOverWarningSuppressed === 'boolean'
        ? input.readingOverWarningSuppressed
        : DEFAULT_SETTINGS.readingOverWarningSuppressed,
    examSimulation:
      typeof input.examSimulation === 'boolean'
        ? input.examSimulation
        : DEFAULT_SETTINGS.examSimulation,
    examLevel: input.examLevel === 'cet6' ? 'cet6' : 'cet4',
    seenGuides: sanitizeSeenGuides(input.seenGuides),
    alwaysOnTop:
      typeof input.alwaysOnTop === 'boolean'
        ? input.alwaysOnTop
        : DEFAULT_SETTINGS.alwaysOnTop,
    soundEnabled:
      typeof input.soundEnabled === 'boolean'
        ? input.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    shakeEnabled:
      typeof input.shakeEnabled === 'boolean'
        ? input.shakeEnabled
        : DEFAULT_SETTINGS.shakeEnabled,
    reddenEnabled:
      typeof input.reddenEnabled === 'boolean'
        ? input.reddenEnabled
        : DEFAULT_SETTINGS.reddenEnabled,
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
      width: WINDOW_WIDTH,
      height: WINDOW_HEIGHT,
    };
    const workArea = screen.getDisplayMatching(desired).workArea;
    return {
      x: Math.min(
        Math.max(desired.x, workArea.x),
        workArea.x + workArea.width - WINDOW_WIDTH,
      ),
      y: Math.min(
        Math.max(desired.y, workArea.y),
        workArea.y + workArea.height - WINDOW_HEIGHT,
      ),
    };
  }

  const workArea = screen.getPrimaryDisplay().workArea;
  return {
    x: workArea.x + workArea.width - WINDOW_WIDTH - 24,
    y: workArea.y + 24,
  };
}

function persistWindowPosition() {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMinimized()) return;
  if (shaking) return;
  const [x, y] = mainWindow.getPosition();
  writeJsonAtomic(windowStatePath, { x, y });
}

function scheduleWindowPositionSave() {
  if (shaking) return;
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

function runShakeBurst() {
  if (!shaking || !mainWindow || mainWindow.isDestroyed() || !shakeBase) return;

  clearTimeout(shakeBurstTimer);
  let index = 0;

  const step = () => {
    if (!shaking || !mainWindow || mainWindow.isDestroyed() || !shakeBase) return;
    if (index >= SHAKE_SEQUENCE.length) {
      mainWindow.setPosition(shakeBase.x, shakeBase.y, false);
      return;
    }
    const [dx, dy] = SHAKE_SEQUENCE[index];
    index += 1;
    mainWindow.setPosition(shakeBase.x + dx, shakeBase.y + dy, false);
    shakeBurstTimer = setTimeout(step, 30);
  };

  step();
}

function startShake(durationMs = 0) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!settings.shakeEnabled) return;

  const bounded = Number(durationMs) > 0 ? Number(durationMs) : 0;

  if (!shaking) {
    const [baseX, baseY] = mainWindow.getPosition();
    shakeBase = { x: baseX, y: baseY };
    shaking = true;
    shakeInfinite = false;
    runShakeBurst();
    shakeInterval = setInterval(runShakeBurst, SHAKE_INTERVAL_MS);
  }

  if (bounded === 0) {
    // 无限抖动（到点后一直抖，直到用户暂停/停止计时）
    shakeInfinite = true;
    clearTimeout(shakeStopTimer);
    shakeStopTimer = null;
    return;
  }

  if (shakeInfinite) return;

  clearTimeout(shakeStopTimer);
  shakeStopTimer = setTimeout(stopShake, bounded);
}

function stopShake() {
  const wasShaking = shaking;
  shaking = false;
  shakeInfinite = false;
  clearInterval(shakeInterval);
  clearTimeout(shakeBurstTimer);
  clearTimeout(shakeStopTimer);
  shakeInterval = null;
  shakeBurstTimer = null;
  shakeStopTimer = null;

  if (wasShaking && shakeBase && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setPosition(shakeBase.x, shakeBase.y, false);
  }
  shakeBase = null;

  if (wasShaking) {
    clearTimeout(moveSaveTimer);
    moveSaveTimer = setTimeout(persistWindowPosition, 120);
  }
}

function pulseShake() {
  if (!mainWindow || mainWindow.isDestroyed() || !settings.shakeEnabled) return;

  if (shaking) {
    if (!shakeInfinite) {
      clearTimeout(shakeStopTimer);
      shakeStopTimer = setTimeout(stopShake, 560);
    }
    runShakeBurst();
    return;
  }

  const [baseX, baseY] = mainWindow.getPosition();
  shakeBase = { x: baseX, y: baseY };
  shaking = true;
  shakeInfinite = false;
  runShakeBurst();
  clearInterval(shakeInterval);
  shakeInterval = null;
  clearTimeout(shakeStopTimer);
  shakeStopTimer = setTimeout(stopShake, 560);
}

function createWindow() {
  const position = initialWindowPosition();

  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    useContentSize: true,
    x: position.x,
    y: position.y,
    title: DISPLAY_NAME,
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
    mainWindow.setContentSize(WINDOW_WIDTH, WINDOW_HEIGHT);
    mainWindow.show();
  });

  mainWindow.on('moved', scheduleWindowPositionSave);
  mainWindow.on('focus', stopFlash);
  mainWindow.on('close', () => {
    stopShake();
    persistWindowPosition();
  });
  mainWindow.on('closed', () => {
    clearTimeout(moveSaveTimer);
    clearTimeout(flashTimer);
    clearInterval(shakeInterval);
    clearTimeout(shakeBurstTimer);
    clearTimeout(shakeStopTimer);
    shaking = false;
    shakeBase = null;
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

    if (mainWindow && !mainWindow.isDestroyed()) {
      if (previous.alwaysOnTop !== settings.alwaysOnTop) {
        mainWindow.setAlwaysOnTop(settings.alwaysOnTop, 'floating');
      }
      if (!settings.shakeEnabled) stopShake();
    }

    return settings;
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    return true;
  });

  ipcMain.handle('data:get-info', () => ({
    dataDir: app.getPath('userData'),
    locked: Boolean(process.env.CET4_TIMER_USER_DATA),
  }));

  ipcMain.handle('data:choose', async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return null;

    const currentDir = app.getPath('userData');
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择数据保存位置',
      defaultPath: currentDir,
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const selected = path.resolve(result.filePaths[0]);
    if (selected === path.resolve(currentDir)) {
      return { dataDir: currentDir, restart: false };
    }

    try {
      fs.mkdirSync(selected, { recursive: true });
      copyIfMissing(currentDir, selected, 'settings.json');
      copyIfMissing(currentDir, selected, 'window-state.json');
      writeJsonAtomic(pointerFilePath(), { dataDir: selected });
    } catch {
      return { error: '无法写入该目录，请选择有权限的位置。' };
    }

    const choice = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['立即重启', '稍后'],
      defaultId: 0,
      cancelId: 1,
      title: '数据保存位置已更改',
      message: '数据保存位置已更改为：',
      detail: `${selected}\n\n重启应用后生效。`,
    });

    if (choice.response === 0) {
      app.relaunch();
      app.exit(0);
      return { dataDir: selected, restart: true };
    }

    return { dataDir: selected, restart: false };
  });

  ipcMain.handle('window:flash', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    mainWindow.flashFrame(true);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(stopFlash, 15000);
    return true;
  });

  ipcMain.handle('window:stop-flash', () => {
    stopFlash();
    return true;
  });

  ipcMain.handle('window:shake-start', (_event, durationMs) => {
    startShake(durationMs);
    return true;
  });

  ipcMain.handle('window:shake-stop', () => {
    stopShake();
    return true;
  });

  ipcMain.handle('window:shake-pulse', () => {
    pulseShake();
    return true;
  });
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