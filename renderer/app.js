'use strict';

const PRACTICE_TASKS = Object.freeze([
  Object.freeze({
    id: 'writing',
    name: '写作',
    short: '写作',
    defaultMin: 30,
    hint: '短文写作，写在答题卡一',
  }),
  Object.freeze({
    id: 'careful-reading',
    name: '仔细阅读',
    short: '仔细',
    defaultMin: 10,
    hint: '仔细阅读，一篇控制在 10 分钟内',
  }),
  Object.freeze({
    id: 'info-matching',
    name: '信息匹配',
    short: '匹配',
    defaultMin: 15,
    hint: '长篇阅读，先看题干再回原文定位',
  }),
  Object.freeze({
    id: 'translation',
    name: '翻译',
    short: '翻译',
    defaultMin: 25,
    hint: '汉译英段落翻译',
  }),
  Object.freeze({
    id: 'banked-cloze',
    name: '选词填空',
    short: '选词',
    defaultMin: 5,
    hint: '选词填空，先判断词性再选词',
  }),
]);

const TASK_IDS = Object.freeze(PRACTICE_TASKS.map((task) => task.id));
const TASK_DEFAULT_MINUTES = Object.freeze(
  PRACTICE_TASKS.map((task) => task.defaultMin),
);
const TASK_BY_ID = Object.freeze(
  Object.fromEntries(PRACTICE_TASKS.map((task) => [task.id, task])),
);

// 四级官方流程（9:10 开考 → 11:20 结束，共 130 分钟）
const EXAM_PHASES = Object.freeze([
  Object.freeze({
    id: 'writing',
    name: '写作',
    short: '写作',
    minutes: 30,
    hint: '作文写在答题卡一',
  }),
  Object.freeze({
    id: 'listening',
    name: '听力',
    short: '听力',
    minutes: 25,
    hint: '边听边涂，结束即收答题卡一',
  }),
  Object.freeze({
    id: 'collect',
    name: '收答题卡一',
    short: '收卡',
    minutes: 5,
    hint: '停止作答，等待监考收卡',
  }),
  Object.freeze({
    id: 'reading',
    name: '阅读理解',
    short: '阅读',
    minutes: 40,
    hint: '选词填空 → 长篇阅读 → 仔细阅读',
  }),
  Object.freeze({
    id: 'translation',
    name: '翻译',
    short: '翻译',
    minutes: 30,
    hint: '汉译英段落翻译',
  }),
]);

const EXAM_TOTAL_MINUTES = 130;
const PRACTICE_TOTAL_MINUTES = 130;
const WARN_AT_MS = 30 * 60 * 1000;
const RED_START = 0.7;
const LIMITS = Object.freeze({ taskMin: 1, taskMax: 180 });
const SETTINGS_STORAGE_KEY = 'cet4-timer-settings-v2';

const DEFAULT_SETTINGS = Object.freeze({
  mode: 'practice',
  taskMinutes: [...TASK_DEFAULT_MINUTES],
  practiceOrder: [...TASK_IDS],
  practiceTotalEnabled: true,
  alwaysOnTop: true,
  soundEnabled: true,
  shakeEnabled: true,
  reddenEnabled: true,
});

const fallbackApi = {
  async getSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY));
      return { ...DEFAULT_SETTINGS, ...(raw || {}) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },
  async saveSettings(patch) {
    let current = { ...DEFAULT_SETTINGS };
    try {
      current = { ...current, ...(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)) || {}) };
    } catch {
      /* ignore */
    }
    const next = { ...current, ...(patch || {}) };
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    return next;
  },
  async closeWindow() {},
  async flashWindow() {},
  async stopFlash() {},
  async startShake() {},
  async stopShake() {},
};

const api = window.timerAPI || fallbackApi;

const els = {
  app: document.getElementById('app'),
  countdown: document.getElementById('countdown'),
  timerCaption: document.getElementById('timerCaption'),
  limitText: document.getElementById('limitText'),
  phaseHint: document.getElementById('phaseHint'),
  progressFill: document.getElementById('progressFill'),
  totalRow: document.getElementById('totalRow'),
  totalLabel: document.getElementById('totalLabel'),
  totalTime: document.getElementById('totalTime'),
  totalFill: document.getElementById('totalFill'),
  warningBanner: document.getElementById('warningBanner'),
  modeExam: document.getElementById('modeExam'),
  modePractice: document.getElementById('modePractice'),
  totalSwitch: document.getElementById('totalSwitch'),
  moduleBar: document.getElementById('moduleBar'),
  moduleHint: document.getElementById('moduleHint'),
  flowBtn: document.getElementById('flowBtn'),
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
  shakeSwitch: document.getElementById('shakeSwitch'),
  reddenSwitch: document.getElementById('reddenSwitch'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
};

let settings = cloneSettings(DEFAULT_SETTINGS);
let draftSettings = cloneSettings(DEFAULT_SETTINGS);
let session = null;
let chipEls = new Map();
let taskInputs = new Map();
let stepButtons = [];
let settingsOpen = false;
let resumeAfterSettings = false;
let toastTimer = null;
let audioContext = null;
let dragState = null;
let suppressClickUntil = 0;
let persistentShakeActive = false;

function cloneSettings(source) {
  return {
    ...source,
    taskMinutes: [...source.taskMinutes],
    practiceOrder: [...source.practiceOrder],
  };
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sanitizeTaskMinutes(raw) {
  const values = Array.isArray(raw) ? raw : [];
  return PRACTICE_TASKS.map((task, index) =>
    clampInt(values[index], LIMITS.taskMin, LIMITS.taskMax, task.defaultMin),
  );
}

function sanitizePracticeOrder(raw) {
  const order = [];
  const seen = new Set();
  if (Array.isArray(raw)) {
    raw.forEach((id) => {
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

function sanitizeSettings(raw = {}) {
  return {
    mode: raw.mode === 'exam' ? 'exam' : 'practice',
    taskMinutes: sanitizeTaskMinutes(raw.taskMinutes),
    practiceOrder: sanitizePracticeOrder(raw.practiceOrder),
    practiceTotalEnabled:
      typeof raw.practiceTotalEnabled === 'boolean'
        ? raw.practiceTotalEnabled
        : DEFAULT_SETTINGS.practiceTotalEnabled,
    alwaysOnTop:
      typeof raw.alwaysOnTop === 'boolean'
        ? raw.alwaysOnTop
        : DEFAULT_SETTINGS.alwaysOnTop,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    shakeEnabled:
      typeof raw.shakeEnabled === 'boolean'
        ? raw.shakeEnabled
        : DEFAULT_SETTINGS.shakeEnabled,
    reddenEnabled:
      typeof raw.reddenEnabled === 'boolean'
        ? raw.reddenEnabled
        : DEFAULT_SETTINGS.reddenEnabled,
  };
}

function createSession(mode) {
  const isExam = mode === 'exam';
  const definitions = isExam ? EXAM_PHASES : PRACTICE_TASKS;
  const definitionById = new Map(definitions.map((item) => [item.id, item]));
  const minutesById = new Map();

  if (isExam) {
    EXAM_PHASES.forEach((phase) => minutesById.set(phase.id, phase.minutes));
  } else {
    PRACTICE_TASKS.forEach((task, index) =>
      minutesById.set(task.id, settings.taskMinutes[index]),
    );
  }

  const order = isExam
    ? EXAM_PHASES.map((phase) => phase.id)
    : settings.practiceOrder.filter((id) => definitionById.has(id));

  const modules = order.map((id) => {
    const definition = definitionById.get(id);
    const minutes = minutesById.get(id) ?? definition.defaultMin ?? 1;
    return {
      id,
      name: definition.name,
      short: definition.short,
      hint: definition.hint || '',
      durationMs: Math.max(1, minutes) * 60 * 1000,
      elapsedMs: 0,
      alertFired: false,
    };
  });

  const totalMinutes = isExam ? EXAM_TOTAL_MINUTES : PRACTICE_TOTAL_MINUTES;

  return {
    mode,
    modules,
    activeIndex: 0,
    running: false,
    finished: false,
    flow: false,
    lastTick: 0,
    totalMs: totalMinutes * 60 * 1000,
    totalRemainingMs: totalMinutes * 60 * 1000,
    warned30: false,
  };
}

function activeModule() {
  return session.modules[session.activeIndex];
}

function totalVisible() {
  return Boolean(
    session && (session.mode === 'exam' || settings.practiceTotalEnabled),
  );
}

function sessionState() {
  if (session.finished) return 'finished';
  if (session.running) return 'running';
  if (session.modules.some((module) => module.elapsedMs > 0)) return 'paused';
  return 'idle';
}

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function formatElapsed(ms) {
  return formatClock(Math.max(0, ms) / 1000);
}

function formatCountdown(ms) {
  return formatClock(Math.max(0, Math.ceil(ms / 1000)));
}

function formatTotal(ms) {
  return formatCountdown(ms);
}

function showToast(message, duration = 1800) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show');
  }, duration);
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

function playWarning() {
  if (!settings.soundEnabled) return;

  const context = ensureAudioContext();
  if (!context) return;

  const start = context.currentTime + 0.03;
  [
    [659.25, 0.0],
    [880.0, 0.22],
    [659.25, 0.5],
    [880.0, 0.72],
  ].forEach(([frequency, offset]) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const noteStart = start + offset;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(0.1, noteStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.24);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.26);
  });
}

function safeStartShake(durationMs = 0) {
  api.startShake(durationMs).catch(() => {});
}

function safeStopShake() {
  api.stopShake().catch(() => {});
}

function syncShake() {
  if (!session) return;

  const module = activeModule();
  const shouldShake =
    settings.shakeEnabled &&
    session.running &&
    session.mode === 'practice' &&
    module.elapsedMs >= module.durationMs;

  if (shouldShake) {
    if (!persistentShakeActive) {
      persistentShakeActive = true;
      safeStartShake(0);
    }
    return;
  }

  if (persistentShakeActive) {
    persistentShakeActive = false;
    safeStopShake();
  }
}

function handleModuleOver(module) {
  if (module.alertFired) return;
  module.alertFired = true;
  if (settings.soundEnabled) playAlarm();
  if (session.running) {
    showToast(`${module.name}已到限时，超时计时中，点暂停停止抖动`, 3800);
  }
}

function triggerThirtyMinuteWarning() {
  if (session.warned30) return;
  session.warned30 = true;
  showToast('考试还剩 30 分钟', 5200);
  if (settings.soundEnabled) playWarning();
  if (settings.shakeEnabled) safeStartShake(12000);
}

function consumeTotal(ms) {
  if (!totalVisible()) return;
  session.totalRemainingMs = Math.max(0, session.totalRemainingMs - ms);
  if (
    session.totalMs > WARN_AT_MS &&
    !session.warned30 &&
    session.totalRemainingMs <= WARN_AT_MS
  ) {
    triggerThirtyMinuteWarning();
  }
}

function advanceExam() {
  const module = activeModule();
  const isLast = session.activeIndex >= session.modules.length - 1;

  if (isLast) {
    module.elapsedMs = module.durationMs;
    session.running = false;
    session.finished = true;
    session.lastTick = 0;
    session.totalRemainingMs = 0;
    showToast('考试结束', 5200);
    if (settings.soundEnabled) playAlarm();
    if (settings.shakeEnabled) safeStartShake(15000);
    return false;
  }

  const previousName = module.name;
  session.activeIndex += 1;
  showToast(`${previousName}结束，进入${activeModule().name}`, 2600);
  if (settings.soundEnabled) playAlarm();
  if (settings.shakeEnabled) safeStartShake(4500);
  return true;
}

function advanceFlow() {
  const module = activeModule();
  const isLast = session.activeIndex >= session.modules.length - 1;

  if (isLast) {
    session.running = false;
    session.finished = true;
    session.lastTick = 0;
    showToast(`全流程完成 · 总剩余 ${formatTotal(session.totalRemainingMs)}`, 5200);
    if (settings.soundEnabled) playAlarm();
    if (settings.shakeEnabled) safeStartShake(15000);
    return false;
  }

  const previousName = module.name;
  session.activeIndex += 1;
  showToast(`${previousName}到点，进入${activeModule().name}`, 2600);
  if (settings.soundEnabled) playAlarm();
  if (settings.shakeEnabled) safeStartShake(4500);
  return true;
}

function applyDelta(delta) {
  if (!session || !session.running) return;

  let remaining = Math.max(0, delta);
  if (remaining <= 0) return;

  if (session.mode === 'exam') {
    while (remaining > 0 && session.running && !session.finished) {
      const module = activeModule();
      const left = Math.max(0, module.durationMs - module.elapsedMs);
      if (left <= 0) {
        if (!advanceExam()) break;
        continue;
      }
      const used = Math.min(left, remaining);
      module.elapsedMs += used;
      remaining -= used;
      consumeTotal(used);
      if (module.elapsedMs >= module.durationMs) {
        if (!advanceExam()) break;
      }
    }
    return;
  }

  while (remaining > 0 && session.running) {
    const module = activeModule();

    if (!session.flow) {
      module.elapsedMs += remaining;
      consumeTotal(remaining);
      remaining = 0;
      if (module.elapsedMs >= module.durationMs) handleModuleOver(module);
      break;
    }

    const left = Math.max(0, module.durationMs - module.elapsedMs);
    if (left <= 0) {
      if (!advanceFlow()) break;
      continue;
    }

    const used = Math.min(left, remaining);
    module.elapsedMs += used;
    remaining -= used;
    consumeTotal(used);

    if (module.elapsedMs >= module.durationMs) {
      if (!advanceFlow()) break;
    }
  }

  if (session.running) syncShake();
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

function renderModeTabs() {
  const isExam = session.mode === 'exam';
  els.modeExam.classList.toggle('active', isExam);
  els.modePractice.classList.toggle('active', !isExam);
  els.modeExam.setAttribute('aria-selected', String(isExam));
  els.modePractice.setAttribute('aria-selected', String(!isExam));
  els.totalSwitch.classList.toggle('hidden', isExam);
  els.totalSwitch.setAttribute(
    'aria-checked',
    String(settings.practiceTotalEnabled),
  );
  els.flowBtn.classList.toggle('hidden', isExam);
}

function renderToggleButton(state) {
  let icon = '#i-play';
  let label = '开始计时';

  if (state === 'running') {
    icon = '#i-pause';
    label = '暂停计时';
  } else if (state === 'finished') {
    icon = '#i-restart';
    label = session.mode === 'exam' ? '重新开始' : '重新开始';
  } else if (state === 'paused') {
    label = '继续计时';
  }

  els.toggleIcon.setAttribute('href', icon);
  els.toggleBtn.setAttribute('aria-label', label);
  els.toggleBtn.title = `${label} (S)`;
}

function renderChips(state) {
  const isExam = session.mode === 'exam';

  session.modules.forEach((module, index) => {
    const chip = chipEls.get(module.id);
    if (!chip) return;

    const isActive = index === session.activeIndex;
    const over = module.elapsedMs >= module.durationMs;
    const ratio = over ? 1 : module.elapsedMs / module.durationMs;
    const urgent =
      settings.reddenEnabled && !over && ratio >= RED_START && state !== 'idle';
    const clock = isExam
      ? formatCountdown(Math.max(0, module.durationMs - module.elapsedMs))
      : formatElapsed(module.elapsedMs);

    chip.time.textContent = clock;
    chip.button.classList.toggle('active', isActive);
    chip.button.classList.toggle('done', over);
    chip.button.classList.toggle(
      'over',
      over && settings.reddenEnabled,
    );
    chip.button.classList.toggle('urgent', urgent);
    chip.button.setAttribute('aria-pressed', String(isActive));
    chip.button.setAttribute(
      'aria-label',
      isExam
        ? `${module.name}，剩余 ${clock}${isActive ? '，当前部分' : ''}${over ? '，已结束' : ''}`
        : `${module.name}，已用 ${clock}，限时 ${formatElapsed(module.durationMs)}${isActive ? '，当前模块' : ''}${over ? '，已超时' : ''}`,
    );
  });
}

function render() {
  if (!session) return;

  const module = activeModule();
  const state = sessionState();
  const ratio = module.durationMs > 0 ? module.elapsedMs / module.durationMs : 0;
  const over = module.elapsedMs >= module.durationMs;
  const urgent = settings.reddenEnabled && ratio >= RED_START;
  const alertLevel = settings.reddenEnabled
    ? clamp((ratio - RED_START) / (1 - RED_START), 0, 1)
    : 0;
  const clockMs =
    session.mode === 'exam'
      ? Math.max(0, module.durationMs - module.elapsedMs)
      : module.elapsedMs;

  els.app.dataset.state = state;
  els.app.dataset.mode = session.mode;
  els.app.style.setProperty('--alert', alertLevel.toFixed(3));
  els.app.classList.toggle('is-urgent', urgent);
  els.app.classList.toggle(
    'is-over',
    over && state !== 'idle' && settings.reddenEnabled,
  );
  els.countdown.textContent =
    session.mode === 'exam' ? formatCountdown(clockMs) : formatElapsed(clockMs);

  if (session.finished) {
    els.timerCaption.textContent =
      session.mode === 'exam' ? '考试结束' : '全流程完成';
  } else if (session.mode === 'exam') {
    const suffix = session.running
      ? over
        ? ' · 时间到'
        : ' · 考试中'
      : module.elapsedMs > 0
        ? ' · 已暂停'
        : ' · 待开始';
    els.timerCaption.textContent = `第 ${session.activeIndex + 1}/${session.modules.length} 部分 · ${module.name}${suffix}`;
  } else {
    const suffix = session.running
      ? over
        ? ' · 已超时'
        : ' · 计时中'
      : module.elapsedMs > 0
        ? over
          ? ' · 已超时'
          : ' · 已暂停'
        : ' · 待开始';
    els.timerCaption.textContent = `${module.name}${suffix}`;
  }

  els.limitText.textContent =
    session.mode === 'exam'
      ? `本部分 ${formatCountdown(module.durationMs)}`
      : `限时 ${formatElapsed(module.durationMs)}`;
  els.phaseHint.textContent = module.hint;
  els.phaseHint.title = module.hint;

  els.progressFill.style.width = `${clamp(ratio, 0, 1) * 100}%`;
  els.progressFill.classList.toggle(
    'is-low',
    settings.reddenEnabled && urgent && !over,
  );
  els.progressFill.classList.toggle(
    'is-critical',
    settings.reddenEnabled && over,
  );

  const showTotal = totalVisible();
  els.totalRow.classList.toggle('hidden', !showTotal);
  const totalRatio =
    session.totalMs > 0 ? session.totalRemainingMs / session.totalMs : 0;
  const totalWarning =
    showTotal &&
    !session.finished &&
    session.totalMs > WARN_AT_MS &&
    session.totalRemainingMs <= WARN_AT_MS;
  els.totalTime.textContent = formatTotal(session.totalRemainingMs);
  els.totalFill.style.width = `${clamp(totalRatio, 0, 1) * 100}%`;
  els.totalRow.classList.toggle('warning', totalWarning);
  els.totalLabel.textContent = totalWarning ? '考试剩余' : '总剩余';
  els.warningBanner.classList.toggle(
    'show',
    showTotal &&
      session.warned30 &&
      !session.finished &&
      session.totalRemainingMs > 0,
  );

  els.moduleHint.textContent =
    session.mode === 'exam'
      ? '官方流程 · 共 130 分钟'
      : session.running && session.flow
        ? '全流程进行中 · 到点自动切换'
        : '拖动排序 · 点击选择模块';
  els.flowBtn.disabled = session.running && session.flow;
  els.flowBtn.title =
    session.running && session.flow ? '全流程进行中' : '从第一个未完成模块自动计时';

  renderModeTabs();
  renderChips(state);
  renderToggleButton(state);

  const untouched =
    !session.running &&
    session.modules.every((item) => item.elapsedMs === 0) &&
    session.totalRemainingMs === session.totalMs;
  els.resetBtn.disabled = untouched;

  const isExam = session.mode === 'exam';
  els.nextBtn.title = isExam ? '下一部分 (N)' : '下一项 (N)';
  els.nextBtn.setAttribute(
    'aria-label',
    isExam ? '跳到下一部分' : '切换到下一项',
  );
  els.nextBtn.disabled =
    session.finished ||
    session.activeIndex >= session.modules.length - 1 ||
    (session.mode === 'practice' && session.running && session.flow);

  let title = '四级计时器';
  if (session.running) {
    title = `${els.countdown.textContent} · 四级计时器`;
  } else if (showTotal && session.warned30) {
    title = '还剩 30 分钟 · 四级计时器';
  }
  document.title = title;
}

function startSession() {
  if (!session || session.running || session.finished) return;
  ensureAudioContext();
  session.running = true;
  session.lastTick = Date.now();

  const module = activeModule();
  if (module.elapsedMs >= module.durationMs) handleModuleOver(module);
  syncShake();
  render();
}

function pauseSession() {
  if (!session || !session.running) return;

  applyDelta(Math.max(0, Date.now() - session.lastTick));
  session.lastTick = Date.now();

  if (session.running) {
    session.running = false;
    session.lastTick = 0;
  }

  persistentShakeActive = false;
  safeStopShake();
  render();
}

function resetSession({ announce = true } = {}) {
  persistentShakeActive = false;
  safeStopShake();
  session = createSession(settings.mode);
  buildModuleBar();
  render();
  if (announce) {
    showToast(session.mode === 'exam' ? '考试流程已重置' : '练习已重置');
  }
}

function toggleTimer() {
  if (settingsOpen || !session) return;

  if (session.finished) {
    const mode = session.mode;
    resetSession({ announce: false });
    if (mode === 'practice') {
      startFlow();
    } else {
      startSession();
    }
    showToast(mode === 'exam' ? '重新开始考试' : '重新开始全流程');
    return;
  }

  if (session.running) {
    pauseSession();
  } else {
    startSession();
  }
}

function selectModule(index) {
  if (!session || session.mode !== 'practice' || session.finished) return;
  if (session.running && session.flow) return;
  if (index < 0 || index >= session.modules.length) return;
  if (index === session.activeIndex) return;

  if (session.running) {
    applyDelta(Math.max(0, Date.now() - session.lastTick));
    session.lastTick = Date.now();
    if (!session.running) {
      render();
      return;
    }
  }

  persistentShakeActive = false;
  safeStopShake();
  session.flow = false;
  session.activeIndex = index;
  if (session.running) session.lastTick = Date.now();
  syncShake();
  render();
}

function goToNext() {
  if (!session || settingsOpen) return;

  if (session.mode === 'exam') {
    if (
      session.finished ||
      session.activeIndex >= session.modules.length - 1
    ) {
      return;
    }

    const module = activeModule();
    const left = Math.max(0, module.durationMs - module.elapsedMs);
    module.elapsedMs = module.durationMs;
    consumeTotal(left);

    const wasRunning = session.running;
    session.running = false;
    session.lastTick = 0;
    const continues = advanceExam();
    if (wasRunning && continues && !session.finished) {
      session.running = true;
      session.lastTick = Date.now();
    }
    render();
    return;
  }

  if (session.running && session.flow) return;
  selectModule(Math.min(session.activeIndex + 1, session.modules.length - 1));
}

function startFlow() {
  if (!session || session.mode !== 'practice' || settingsOpen) return;

  if (session.running && session.flow) {
    showToast('全流程进行中');
    return;
  }

  if (session.finished) resetSession({ announce: false });

  if (session.running) {
    applyDelta(Math.max(0, Date.now() - session.lastTick));
    session.lastTick = Date.now();
    if (!session.running) {
      render();
      return;
    }
  }

  const index = session.modules.findIndex(
    (module) => module.elapsedMs < module.durationMs,
  );
  if (index < 0) {
    showToast('所有模块已完成，请先重置');
    return;
  }

  ensureAudioContext();
  session.flow = true;
  session.activeIndex = index;
  session.running = true;
  session.finished = false;
  session.lastTick = Date.now();

  const module = activeModule();
  if (module.elapsedMs >= module.durationMs) handleModuleOver(module);
  syncShake();
  render();
  showToast(`全流程开始 · ${module.name}`, 2400);
}

function buildModuleBar() {
  els.moduleBar.innerHTML = '';
  chipEls = new Map();
  const isExam = session.mode === 'exam';

  session.modules.forEach((module, index) => {
    const chip = document.createElement('div');
    chip.className = 'module-chip';
    chip.dataset.id = module.id;
    chip.tabIndex = 0;
    chip.setAttribute('role', isExam ? 'listitem' : 'button');
    chip.setAttribute('aria-pressed', String(index === session.activeIndex));
    chip.title = isExam
      ? `${module.name} · ${formatCountdown(module.durationMs)}`
      : `${module.name} · 限时 ${formatElapsed(module.durationMs)} · 拖动排序`;

    const name = document.createElement('span');
    name.className = 'chip-name';
    name.textContent = module.short;

    const time = document.createElement('span');
    time.className = 'chip-time';
    time.textContent = isExam
      ? formatCountdown(module.durationMs)
      : formatElapsed(0);

    chip.append(name, time);
    els.moduleBar.append(chip);

    chip.addEventListener('click', (event) => {
      if (isExam) return;
      if (Date.now() < suppressClickUntil) {
        event.preventDefault();
        return;
      }
      const currentIndex = session.modules.findIndex(
        (item) => item.id === module.id,
      );
      selectModule(currentIndex);
    });

    chip.addEventListener('keydown', (event) => {
      if (isExam) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      const currentIndex = session.modules.findIndex(
        (item) => item.id === module.id,
      );
      selectModule(currentIndex);
    });

    chip.addEventListener('pointerdown', (event) => {
      if (isExam || event.button !== 0) return;
      if (session.running && session.flow) return;
      dragState = {
        id: module.id,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
        pointerId: event.pointerId,
        ghost: null,
        originRect: null,
      };
      try {
        chip.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    });

    chipEls.set(module.id, { button: chip, name, time });
  });
}

function targetIndexFor(clientX, draggedId) {
  let index = 0;
  session.modules.forEach((module) => {
    if (module.id === draggedId) return;
    const chip = chipEls.get(module.id);
    if (!chip) return;
    const rect = chip.button.getBoundingClientRect();
    if (clientX > rect.left + rect.width / 2) index += 1;
  });
  return clamp(index, 0, session.modules.length - 1);
}

function reorderChipDom() {
  session.modules.forEach((module) => {
    const chip = chipEls.get(module.id);
    if (chip) els.moduleBar.append(chip.button);
  });
}

function moveModule(id, targetIndex) {
  const from = session.modules.findIndex((module) => module.id === id);
  if (from < 0 || targetIndex === from) return;

  const activeId = session.modules[session.activeIndex].id;
  const [module] = session.modules.splice(from, 1);
  session.modules.splice(clamp(targetIndex, 0, session.modules.length), 0, module);
  session.activeIndex = session.modules.findIndex((item) => item.id === activeId);
  reorderChipDom();
}

function beginDragGhost(chip) {
  const rect = chip.getBoundingClientRect();
  const ghost = chip.cloneNode(true);
  ghost.classList.remove('dragging', 'active');
  ghost.classList.add('drag-ghost');
  ghost.removeAttribute('tabindex');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;
  document.body.append(ghost);
  if (dragState) {
    dragState.ghost = ghost;
    dragState.originRect = rect;
  }
  return ghost;
}

function onPointerMove(event) {
  if (!dragState) return;
  const dx = event.clientX - dragState.startX;
  const dy = event.clientY - dragState.startY;

  if (!dragState.moved) {
    if (Math.hypot(dx, dy) < 6) return;
    dragState.moved = true;
    const chip = chipEls.get(dragState.id);
    if (chip) {
      chip.button.classList.add('dragging');
      beginDragGhost(chip.button);
    }
  }

  if (dragState.ghost && dragState.originRect) {
    const origin = dragState.originRect;
    const bounds = els.app.getBoundingClientRect();
    const offsetX = clamp(
      dx,
      bounds.left + 2 - origin.left,
      bounds.right - 2 - origin.right,
    );
    const offsetY = clamp(
      dy,
      bounds.top + 2 - origin.top,
      bounds.bottom - 2 - origin.bottom,
    );
    dragState.ghost.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(1.04)`;
  }

  const targetIndex = targetIndexFor(event.clientX, dragState.id);
  moveModule(dragState.id, targetIndex);
  event.preventDefault();
}

function onPointerUp() {
  if (!dragState) return;

  const { id, moved, pointerId, ghost } = dragState;
  const chip = chipEls.get(id);
  if (ghost) ghost.remove();
  if (chip) {
    chip.button.classList.remove('dragging');
    try {
      chip.button.releasePointerCapture(pointerId);
    } catch {
      /* ignore */
    }
  }
  dragState = null;

  if (!moved) return;

  suppressClickUntil = Date.now() + 260;
  settings.practiceOrder = session.modules.map((module) => module.id);
  draftSettings = cloneSettings(settings);
  render();
  persistPatch({ practiceOrder: settings.practiceOrder });
  showToast('模块顺序已更新', 1400);
}

function createStepButton(id, delta) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'step-btn';
  button.dataset.taskId = id;
  button.dataset.delta = String(delta);
  button.textContent = delta < 0 ? '−' : '+';
  button.setAttribute(
    'aria-label',
    `${delta < 0 ? '减少' : '增加'}${TASK_BY_ID[id].name}时长`,
  );
  button.addEventListener('click', () => stepTask(id, delta));
  return button;
}

function buildSettingsForm() {
  els.taskSettings.innerHTML = '';
  taskInputs = new Map();
  stepButtons = [];

  const order = sanitizePracticeOrder(draftSettings.practiceOrder);

  order.forEach((id) => {
    const task = TASK_BY_ID[id];
    if (!task) return;
    const canonicalIndex = TASK_IDS.indexOf(id);

    const row = document.createElement('div');
    row.className = 'task-setting';

    const label = document.createElement('label');
    label.className = 'task-setting-name';
    label.htmlFor = `minutes-${id}`;
    label.textContent = task.name;

    const stepper = document.createElement('div');
    stepper.className = 'stepper';

    const minus = createStepButton(id, -1);
    const input = document.createElement('input');
    input.id = `minutes-${id}`;
    input.className = 'task-input';
    input.type = 'number';
    input.min = String(LIMITS.taskMin);
    input.max = String(LIMITS.taskMax);
    input.step = '1';
    input.inputMode = 'numeric';
    input.value = String(draftSettings.taskMinutes[canonicalIndex]);
    input.setAttribute('aria-label', `${task.name}分钟数`);
    input.addEventListener('change', () => normalizeTaskInput(id));

    const unit = document.createElement('span');
    unit.className = 'stepper-unit';
    unit.textContent = '分';

    const plus = createStepButton(id, 1);

    stepper.append(minus, input, unit, plus);
    row.append(label, stepper);
    els.taskSettings.append(row);

    taskInputs.set(id, input);
    stepButtons.push(minus, plus);
  });
}

function inputTaskIndex(id) {
  return TASK_IDS.indexOf(id);
}

function readTaskInput(id) {
  const input = taskInputs.get(id);
  const index = inputTaskIndex(id);
  return clampInt(
    input ? input.value : draftSettings.taskMinutes[index],
    LIMITS.taskMin,
    LIMITS.taskMax,
    draftSettings.taskMinutes[index],
  );
}

function normalizeTaskInput(id) {
  const value = readTaskInput(id);
  const index = inputTaskIndex(id);
  draftSettings.taskMinutes[index] = value;
  const input = taskInputs.get(id);
  if (input) input.value = String(value);
  syncStepperState();
}

function stepTask(id, delta) {
  const index = inputTaskIndex(id);
  const current = readTaskInput(id);
  const next = clampInt(
    current + delta,
    LIMITS.taskMin,
    LIMITS.taskMax,
    current,
  );
  draftSettings.taskMinutes[index] = next;
  const input = taskInputs.get(id);
  if (input) input.value = String(next);
  syncStepperState();
}

function syncStepperState() {
  stepButtons.forEach((button) => {
    const id = button.dataset.taskId;
    const delta = Number(button.dataset.delta);
    const value = readTaskInput(id);
    button.disabled =
      (delta < 0 && value <= LIMITS.taskMin) ||
      (delta > 0 && value >= LIMITS.taskMax);
  });
}

function syncSettingsForm() {
  taskInputs.forEach((input, id) => {
    input.value = String(draftSettings.taskMinutes[inputTaskIndex(id)]);
  });
  els.topSwitch.setAttribute('aria-checked', String(draftSettings.alwaysOnTop));
  els.soundSwitch.setAttribute(
    'aria-checked',
    String(draftSettings.soundEnabled),
  );
  els.shakeSwitch.setAttribute(
    'aria-checked',
    String(draftSettings.shakeEnabled),
  );
  els.reddenSwitch.setAttribute(
    'aria-checked',
    String(draftSettings.reddenEnabled),
  );
  syncStepperState();
}

async function persistPatch(patch) {
  try {
    const saved = sanitizeSettings(await api.saveSettings(patch));
    settings = saved;
    draftSettings = cloneSettings(saved);
    if (!settings.shakeEnabled && persistentShakeActive) {
      persistentShakeActive = false;
      safeStopShake();
    }
    renderPinButton();
    render();
    return saved;
  } catch {
    showToast('设置保存失败，请重试');
    return null;
  }
}

function openSettings() {
  if (settingsOpen || !session) return;

  settingsOpen = true;
  resumeAfterSettings = session.running;
  if (session.running) pauseSession();

  draftSettings = cloneSettings(settings);
  buildSettingsForm();
  syncSettingsForm();
  els.settingsPanel.classList.add('open');
  els.settingsPanel.setAttribute('aria-hidden', 'false');

  setTimeout(() => {
    const firstInput = els.taskSettings.querySelector('input');
    if (firstInput) firstInput.focus({ preventScroll: true });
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
    resume && resumeAfterSettings && session && !session.finished;

  resumeAfterSettings = false;
  if (shouldResume) {
    startSession();
  } else {
    render();
  }
}

async function saveSettings() {
  const minutes = TASK_IDS.map((id) => {
    const input = taskInputs.get(id);
    const index = TASK_IDS.indexOf(id);
    return clampInt(
      input ? input.value : draftSettings.taskMinutes[index],
      LIMITS.taskMin,
      LIMITS.taskMax,
      draftSettings.taskMinutes[index],
    );
  });

  const next = sanitizeSettings({ ...draftSettings, taskMinutes: minutes });
  const durationChanged = minutes.some(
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
  if (!settings.shakeEnabled) {
    persistentShakeActive = false;
    safeStopShake();
  }
  renderPinButton();
  els.saveSettingsBtn.disabled = false;
  els.saveSettingsBtn.textContent = '保存设置';

  const needsReset = session.mode === 'practice' && durationChanged;
  closeSettings({ resume: !needsReset });
  if (needsReset) {
    resetSession({ announce: false });
    showToast('设置已保存，本轮已重置');
  } else {
    showToast('设置已保存');
  }
}

async function togglePin() {
  const nextAlwaysOnTop = !settings.alwaysOnTop;
  settings.alwaysOnTop = nextAlwaysOnTop;
  renderPinButton();
  const saved = await persistPatch({ alwaysOnTop: nextAlwaysOnTop });
  if (saved) {
    showToast(settings.alwaysOnTop ? '已固定在最上层' : '已取消置顶');
  }
}

async function switchMode(mode) {
  if (!session || session.mode === mode) return;
  if (settingsOpen) closeSettings({ resume: false });

  persistentShakeActive = false;
  safeStopShake();
  settings.mode = mode;
  session = createSession(mode);
  buildModuleBar();
  render();
  await persistPatch({ mode });
  showToast(
    mode === 'exam' ? '考试模式 · 完整流程 130 分钟' : '练习模式 · 拖动排序',
    2400,
  );
}

async function togglePracticeTotal() {
  if (!session || session.mode !== 'practice') return;
  settings.practiceTotalEnabled = !settings.practiceTotalEnabled;
  render();
  const saved = await persistPatch({
    practiceTotalEnabled: settings.practiceTotalEnabled,
  });
  if (saved) {
    showToast(settings.practiceTotalEnabled ? '总计时已开启' : '总计时已关闭');
  }
}

function bindEvents() {
  els.toggleBtn.addEventListener('click', toggleTimer);
  els.resetBtn.addEventListener('click', () => resetSession());
  els.nextBtn.addEventListener('click', goToNext);
  els.pinBtn.addEventListener('click', togglePin);
  els.settingsBtn.addEventListener('click', openSettings);
  els.closeBtn.addEventListener('click', () => {
    api.closeWindow().catch(() => {});
  });

  els.modeExam.addEventListener('click', () => switchMode('exam'));
  els.modePractice.addEventListener('click', () => switchMode('practice'));
  els.totalSwitch.addEventListener('click', togglePracticeTotal);
  els.flowBtn.addEventListener('click', startFlow);

  els.settingsCloseBtn.addEventListener('click', () => closeSettings());
  els.saveSettingsBtn.addEventListener('click', saveSettings);

  const bindSwitch = (element, key) => {
    element.addEventListener('click', () => {
      draftSettings[key] = !draftSettings[key];
      element.setAttribute('aria-checked', String(draftSettings[key]));
    });
  };
  bindSwitch(els.topSwitch, 'alwaysOnTop');
  bindSwitch(els.soundSwitch, 'soundEnabled');
  bindSwitch(els.shakeSwitch, 'shakeEnabled');
  bindSwitch(els.reddenSwitch, 'reddenEnabled');

  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && settingsOpen) {
      event.preventDefault();
      closeSettings();
      return;
    }
    if (settingsOpen || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.repeat) return;

    const target = event.target;
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
      return;
    }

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
      goToNext();
      return;
    }

    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      resetSession();
      return;
    }

    if (/^[1-9]$/.test(event.key) && session.mode === 'practice') {
      const index = Number(event.key) - 1;
      if (index < session.modules.length) {
        event.preventDefault();
        selectModule(index);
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

function tick() {
  if (!session || !session.running) return;
  const now = Date.now();
  const delta = Math.max(0, now - session.lastTick);
  session.lastTick = now;
  if (delta > 0) applyDelta(delta);
  render();
}

async function init() {
  try {
    settings = sanitizeSettings(await api.getSettings());
  } catch {
    settings = cloneSettings(DEFAULT_SETTINGS);
  }

  draftSettings = cloneSettings(settings);
  session = createSession(settings.mode);
  buildModuleBar();
  buildSettingsForm();
  bindEvents();
  syncSettingsForm();
  renderPinButton();
  render();

  setInterval(tick, 200);
}

init();