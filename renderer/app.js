'use strict';

const TASKS = Object.freeze([
  Object.freeze({ id: 'writing', name: '写作', short: '写作', defaultMin: 30 }),
  Object.freeze({ id: 'careful-reading', name: '仔细阅读一篇', short: '仔细阅读', defaultMin: 10 }),
  Object.freeze({ id: 'info-matching', name: '信息匹配', short: '信息匹配', defaultMin: 15 }),
  Object.freeze({ id: 'translation', name: '翻译', short: '翻译', defaultMin: 25 }),
  Object.freeze({ id: 'banked-cloze', name: '选词填空', short: '选词填空', defaultMin: 5 }),
]);

const LIMITS = Object.freeze({ taskMin: 1, taskMax: 180 });

const DEFAULT_SETTINGS = Object.freeze({
  taskMinutes: Object.freeze(TASKS.map((task) => task.defaultMin)),
  alwaysOnTop: true,
  soundEnabled: true,
});

const SETTINGS_STORAGE_KEY = 'cet4-timer-settings';

const api = window.timerAPI || {
  async getSettings() {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)) || DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  },
  async saveSettings(nextSettings) {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    return nextSettings;
  },
  async closeWindow() {},
  async flashWindow() {},
  async stopFlash() {},
};

const els = {
  app: document.getElementById('app'),
  countdown: document.getElementById('countdown'),
  timerCaption: document.getElementById('timerCaption'),
  progressFill: document.getElementById('progressFill'),
  taskMeta: document.getElementById('taskMeta'),
  totalTime: document.getElementById('totalTime'),
  taskGrid: document.getElementById('taskGrid'),
  pinBtn: document.getElementById('pinBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  closeBtn: document.getElementById('closeBtn'),
  resetBtn: document.getElementById('resetBtn'),
  toggleBtn: document.getElementById('toggleBtn'),
  toggleIcon: document.getElementById('toggleIcon'),
  nextBtn: document.getElementById('nextBtn'),
  toast: document.getElementById('toast'),
  settingsPanel: document.getElementById('settingsPanel'),
  settingsCloseBtn: document.getElementById('settingsCloseBtn'),
  taskSettings: document.getElementById('taskSettings'),
  topSwitch: document.getElementById('topSwitch'),
  soundSwitch: document.getElementById('soundSwitch'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
};

let settings = cloneSettings(DEFAULT_SETTINGS);
let draftSettings = cloneSettings(DEFAULT_SETTINGS);
let session = null;
let chips = [];
let taskInputs = [];
let stepButtons = [];
let settingsOpen = false;
let resumeAfterSettings = false;
let toastTimer = null;
let audioContext = null;

function cloneSettings(source) {
  return { ...source, taskMinutes: [...source.taskMinutes] };
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function sanitizeTaskMinutes(raw) {
  const values = Array.isArray(raw) ? raw : [];
  return TASKS.map((task, index) =>
    clampInt(values[index], LIMITS.taskMin, LIMITS.taskMax, task.defaultMin),
  );
}

function sanitizeSettings(raw = {}) {
  return {
    taskMinutes: sanitizeTaskMinutes(raw.taskMinutes),
    alwaysOnTop:
      typeof raw.alwaysOnTop === 'boolean' ? raw.alwaysOnTop : DEFAULT_SETTINGS.alwaysOnTop,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
  };
}

function createSession(config) {
  return {
    tasks: TASKS.map((task, index) => {
      const durationMs = config.taskMinutes[index] * 60 * 1000;
      return { durationMs, remainingMs: durationMs };
    }),
    activeIndex: 0,
    running: false,
    lastTick: 0,
  };
}

function activeTask() {
  return session.tasks[session.activeIndex];
}

function activeState() {
  const task = activeTask();
  if (task.remainingMs <= 0) return 'finished';
  if (session.running) return 'running';
  if (task.remainingMs < task.durationMs) return 'paused';
  return 'idle';
}

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function formatTotal(totalMs) {
  const seconds = Math.max(0, Math.ceil(totalMs / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function showToast(message, duration = 1800) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show');
  }, duration);
}

function buildTaskGrid() {
  els.taskGrid.innerHTML = '';
  chips = [];
  els.taskGrid.style.setProperty('--q-cols', String(TASKS.length));

  TASKS.forEach((task, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'q-chip';
    button.title = `${task.name}，点击切换`;

    const name = document.createElement('span');
    name.className = 'q-name';
    name.textContent = task.short;

    const time = document.createElement('span');
    time.className = 'q-time';
    time.textContent = '00:00';

    button.append(name, time);
    button.addEventListener('click', () => selectTask(index));
    els.taskGrid.append(button);
    chips.push({ button, time });
  });
}

function renderPinButton() {
  els.pinBtn.setAttribute('aria-pressed', String(settings.alwaysOnTop));
  els.pinBtn.setAttribute(
    'title',
    settings.alwaysOnTop ? '已置顶，点击取消' : '窗口置顶',
  );
  els.pinBtn.setAttribute(
    'aria-label',
    settings.alwaysOnTop ? '取消窗口置顶' : '窗口置顶',
  );
}

function renderToggleButton() {
  let icon = '#i-play';
  let label = '开始计时';
  const state = activeState();

  if (state === 'running') {
    icon = '#i-pause';
    label = '暂停计时';
  } else if (state === 'finished') {
    icon = '#i-restart';
    label = '重新开始';
  } else if (state === 'paused') {
    label = '继续计时';
  }

  els.toggleIcon.setAttribute('href', icon);
  els.toggleBtn.setAttribute('aria-label', label);
  els.toggleBtn.title = `${label} (S)`;
}

function render() {
  if (!session) return;

  const task = activeTask();
  const definition = TASKS[session.activeIndex];
  const remainingSeconds = Math.ceil(task.remainingMs / 1000);
  const ratio = task.durationMs > 0 ? task.remainingMs / task.durationMs : 0;
  const state = activeState();

  els.app.dataset.state = state;
  els.countdown.textContent = formatClock(remainingSeconds);
  els.progressFill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
  els.progressFill.classList.toggle('is-low', ratio <= 0.15 && ratio > 0.06);
  els.progressFill.classList.toggle('is-critical', ratio <= 0.06);

  els.timerCaption.textContent =
    state === 'finished'
      ? `${definition.short} · 时间到`
      : state === 'running'
        ? `${definition.short} · 计时中`
        : state === 'paused'
          ? `${definition.short} · 已暂停`
          : `${definition.short} · 限时`;

  els.taskMeta.textContent = `第 ${session.activeIndex + 1} / ${TASKS.length} 项`;
  const totalRemaining = session.tasks.reduce((sum, item) => sum + item.remainingMs, 0);
  els.totalTime.textContent = `总剩余 ${formatTotal(totalRemaining)}`;

  chips.forEach((chip, index) => {
    const item = session.tasks[index];
    const clock = formatClock(Math.ceil(item.remainingMs / 1000));
    const isActive = index === session.activeIndex;
    const isDone = item.remainingMs <= 0;

    chip.time.textContent = clock;
    chip.button.classList.toggle('active', isActive);
    chip.button.classList.toggle('done', isDone);
    chip.button.setAttribute(
      'aria-label',
      `${TASKS[index].short}，剩余 ${clock}${isActive ? '，当前项' : ''}${isDone ? '，已完成' : ''}`,
    );
  });

  renderToggleButton();

  const untouched =
    !session.running &&
    session.tasks.every((item) => item.remainingMs === item.durationMs);
  els.resetBtn.disabled = untouched;
  els.nextBtn.disabled = session.activeIndex >= TASKS.length - 1;

  document.title =
    state === 'running' || state === 'paused'
      ? `${formatClock(remainingSeconds)} · 四级阅读计时器`
      : '四级阅读计时器';
}

function consumeElapsed() {
  if (!session.running) return false;

  const now = Date.now();
  const delta = Math.max(0, now - session.lastTick);
  session.lastTick = now;

  const task = activeTask();
  const used = Math.min(delta, task.remainingMs);
  task.remainingMs = Math.max(0, task.remainingMs - used);

  if (task.remainingMs <= 0) {
    finishTask();
    return true;
  }

  return false;
}

function finishTask() {
  session.running = false;
  session.lastTick = 0;
  render();

  const definition = TASKS[session.activeIndex];
  const hasNext = session.activeIndex < TASKS.length - 1;
  showToast(
    hasNext ? `${definition.short}时间到，点下一项继续` : `${definition.short}时间到`,
    2600,
  );
  api.flashWindow().catch(() => {});
  playAlarm();
}

function tick() {
  if (!session || !session.running) return;
  if (consumeElapsed()) return;
  render();
}

function ensureAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function playAlarm() {
  if (!settings.soundEnabled) return;

  const context = ensureAudioContext();
  if (!context) return;

  const start = context.currentTime + 0.03;
  const notes = [
    [880.0, 0.0],
    [1108.73, 0.24],
    [1318.51, 0.48],
    [880.0, 0.9],
    [1108.73, 1.14],
    [1318.51, 1.38],
  ];

  notes.forEach(([frequency, offset]) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const noteStart = start + offset;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(0.13, noteStart + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.33);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.35);
  });
}

function startSession() {
  if (!session || activeState() === 'finished') return;
  ensureAudioContext();
  session.running = true;
  session.lastTick = Date.now();
  render();
}

function pauseSession() {
  if (!session || !session.running) return;
  consumeElapsed();
  if (session.running === false) return;
  session.running = false;
  session.lastTick = 0;
  render();
}

function restartActiveTask() {
  const task = activeTask();
  task.remainingMs = task.durationMs;
  session.lastTick = 0;
}

function toggleTimer() {
  if (settingsOpen) return;

  if (activeState() === 'finished') {
    restartActiveTask();
    startSession();
    showToast(`${TASKS[session.activeIndex].short}重新计时`);
    return;
  }

  if (session.running) {
    pauseSession();
  } else {
    startSession();
  }
}

function resetSession({ announce = true } = {}) {
  session = createSession(settings);
  render();
  if (announce) showToast('五项已重置');
}

function selectTask(index) {
  if (!session) return;
  if (index < 0 || index >= TASKS.length || index === session.activeIndex) return;

  consumeElapsed();
  session.activeIndex = index;
  if (session.running) session.lastTick = Date.now();
  render();
}

function goToNextTask() {
  if (!session || session.activeIndex >= TASKS.length - 1) return;
  selectTask(session.activeIndex + 1);
}

function createStepButton(index, delta) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'step-btn';
  button.dataset.taskIndex = String(index);
  button.dataset.delta = String(delta);
  button.textContent = delta < 0 ? '−' : '+';
  button.setAttribute(
    'aria-label',
    `${delta < 0 ? '减少' : '增加'}${TASKS[index].name}时长`,
  );
  button.addEventListener('click', () => stepTask(index, delta));
  return button;
}

function buildSettingsForm() {
  els.taskSettings.innerHTML = '';
  taskInputs = [];
  stepButtons = [];

  TASKS.forEach((task, index) => {
    const row = document.createElement('div');
    row.className = 'task-setting';

    const label = document.createElement('label');
    label.className = 'task-setting-name';
    label.htmlFor = `taskInput-${index}`;
    label.textContent = task.name;

    const stepper = document.createElement('div');
    stepper.className = 'stepper';

    const minus = createStepButton(index, -1);
    const input = document.createElement('input');
    input.id = `taskInput-${index}`;
    input.className = 'task-input';
    input.type = 'number';
    input.min = String(LIMITS.taskMin);
    input.max = String(LIMITS.taskMax);
    input.step = '1';
    input.inputMode = 'numeric';
    input.setAttribute('aria-label', `${task.name}分钟数`);

    const unit = document.createElement('span');
    unit.className = 'stepper-unit';
    unit.textContent = '分';

    const plus = createStepButton(index, 1);
    stepper.append(minus, input, unit, plus);
    row.append(label, stepper);
    els.taskSettings.append(row);

    taskInputs.push(input);
    stepButtons.push(minus, plus);

    input.addEventListener('change', () => normalizeTaskInput(index));
  });
}

function normalizeTaskInput(index) {
  const input = taskInputs[index];
  const value = clampInt(
    input.value,
    LIMITS.taskMin,
    LIMITS.taskMax,
    draftSettings.taskMinutes[index],
  );
  draftSettings.taskMinutes[index] = value;
  input.value = String(value);
  syncStepperState();
}

function stepTask(index, delta) {
  const input = taskInputs[index];
  const current = clampInt(
    input.value,
    LIMITS.taskMin,
    LIMITS.taskMax,
    draftSettings.taskMinutes[index],
  );
  const next = clampInt(current + delta, LIMITS.taskMin, LIMITS.taskMax, current);
  draftSettings.taskMinutes[index] = next;
  input.value = String(next);
  syncStepperState();
}

function syncStepperState() {
  stepButtons.forEach((button) => {
    const index = Number(button.dataset.taskIndex);
    const delta = Number(button.dataset.delta);
    const value = clampInt(
      taskInputs[index].value,
      LIMITS.taskMin,
      LIMITS.taskMax,
      draftSettings.taskMinutes[index],
    );
    button.disabled =
      (delta < 0 && value <= LIMITS.taskMin) ||
      (delta > 0 && value >= LIMITS.taskMax);
  });
}

function syncSettingsForm() {
  taskInputs.forEach((input, index) => {
    input.value = String(draftSettings.taskMinutes[index]);
  });
  els.topSwitch.setAttribute('aria-checked', String(draftSettings.alwaysOnTop));
  els.soundSwitch.setAttribute('aria-checked', String(draftSettings.soundEnabled));
  syncStepperState();
}

function openSettings() {
  if (settingsOpen) return;

  settingsOpen = true;
  resumeAfterSettings = session.running;
  if (session.running) pauseSession();

  draftSettings = cloneSettings(settings);
  syncSettingsForm();
  els.settingsPanel.classList.add('open');
  els.settingsPanel.setAttribute('aria-hidden', 'false');

  setTimeout(() => {
    if (taskInputs[0]) taskInputs[0].focus({ preventScroll: true });
  }, 40);
}

function closeSettings({ resume = true } = {}) {
  if (!settingsOpen) return;

  settingsOpen = false;
  els.settingsPanel.classList.remove('open');
  els.settingsPanel.setAttribute('aria-hidden', 'true');
  els.app.scrollTop = 0;
  els.app.scrollLeft = 0;

  const shouldResume =
    resume &&
    resumeAfterSettings &&
    activeState() !== 'finished';

  resumeAfterSettings = false;
  if (shouldResume) {
    startSession();
  } else {
    render();
  }
}

async function saveSettings() {
  const next = sanitizeSettings({
    ...draftSettings,
    taskMinutes: taskInputs.map((input, index) =>
      clampInt(
        input.value,
        LIMITS.taskMin,
        LIMITS.taskMax,
        draftSettings.taskMinutes[index],
      ),
    ),
  });
  const needsReset = next.taskMinutes.some(
    (value, index) => value !== settings.taskMinutes[index],
  );

  els.saveSettingsBtn.disabled = true;
  els.saveSettingsBtn.textContent = '保存中…';

  let saved;
  try {
    saved = sanitizeSettings(await api.saveSettings(next));
  } catch {
    els.saveSettingsBtn.disabled = false;
    els.saveSettingsBtn.textContent = '保存设置';
    showToast('设置保存失败，请重试');
    return;
  }

  settings = saved;
  draftSettings = cloneSettings(saved);
  renderPinButton();
  els.saveSettingsBtn.disabled = false;
  els.saveSettingsBtn.textContent = '保存设置';

  closeSettings({ resume: !needsReset });
  if (needsReset) {
    resetSession({ announce: false });
    showToast('设置已保存，本轮已重置');
  } else {
    showToast('设置已保存');
  }
}

async function togglePin() {
  const next = cloneSettings(settings);
  next.alwaysOnTop = !settings.alwaysOnTop;

  try {
    const saved = sanitizeSettings(await api.saveSettings(next));
    settings = saved;
    draftSettings = cloneSettings(saved);
    renderPinButton();
    showToast(settings.alwaysOnTop ? '已固定在最上层' : '已取消置顶');
  } catch {
    showToast('置顶状态保存失败');
  }
}

function bindEvents() {
  els.toggleBtn.addEventListener('click', toggleTimer);
  els.resetBtn.addEventListener('click', () => resetSession());
  els.nextBtn.addEventListener('click', goToNextTask);
  els.pinBtn.addEventListener('click', togglePin);
  els.settingsBtn.addEventListener('click', openSettings);
  els.closeBtn.addEventListener('click', () => {
    api.closeWindow().catch(() => {});
  });

  els.settingsCloseBtn.addEventListener('click', () => closeSettings());
  els.saveSettingsBtn.addEventListener('click', saveSettings);

  els.topSwitch.addEventListener('click', () => {
    draftSettings.alwaysOnTop = !draftSettings.alwaysOnTop;
    els.topSwitch.setAttribute('aria-checked', String(draftSettings.alwaysOnTop));
  });

  els.soundSwitch.addEventListener('click', () => {
    draftSettings.soundEnabled = !draftSettings.soundEnabled;
    els.soundSwitch.setAttribute('aria-checked', String(draftSettings.soundEnabled));
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && settingsOpen) {
      event.preventDefault();
      closeSettings();
      return;
    }
    if (settingsOpen || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.repeat) return;

    const target = event.target;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

    if (event.code === 'Space') {
      if (target instanceof Element && target.closest('button')) return;
      event.preventDefault();
      toggleTimer();
      return;
    }

    if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      toggleTimer();
      return;
    }

    if (event.key === 'n' || event.key === 'N') {
      event.preventDefault();
      goToNextTask();
      return;
    }

    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      resetSession();
      return;
    }

    if (/^[1-9]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (index < TASKS.length) {
        event.preventDefault();
        selectTask(index);
      }
    }
  });

  document.addEventListener('pointerup', (event) => {
    const button = event.target.closest('button');
    if (button) {
      window.setTimeout(() => button.blur(), 0);
    }
  });
}

async function init() {
  buildSettingsForm();
  bindEvents();

  try {
    settings = sanitizeSettings(await api.getSettings());
  } catch {
    settings = cloneSettings(DEFAULT_SETTINGS);
  }

  draftSettings = cloneSettings(settings);
  session = createSession(settings);
  buildTaskGrid();
  renderPinButton();
  syncSettingsForm();
  render();

  setInterval(tick, 200);
}

init();
