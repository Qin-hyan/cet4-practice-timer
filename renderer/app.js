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
    id: 'listening',
    name: '听力',
    short: '听力',
    defaultMin: 25,
    hint: '边听边涂答题卡，听力结束即收卡',
  }),
  Object.freeze({
    id: 'reading',
    name: '阅读理解',
    short: '阅读',
    defaultMin: 40,
    hint: '选词填空 → 长篇阅读 → 仔细阅读',
  }),
  Object.freeze({
    id: 'translation',
    name: '翻译',
    short: '翻译',
    defaultMin: 30,
    hint: '汉译英段落翻译',
  }),
]);

const TASK_IDS = Object.freeze(PRACTICE_TASKS.map((task) => task.id));
const TASK_DEFAULT_MINUTES = Object.freeze(
  PRACTICE_TASKS.map((task) => task.defaultMin),
);
const TASK_BY_ID = Object.freeze(
  Object.fromEntries(PRACTICE_TASKS.map((task) => [task.id, task])),
);

const EXAM_LEVELS = Object.freeze({
  cet4: 'CET-4',
  cet6: 'CET-6',
});

const EXAM_DEFINITIONS = Object.freeze({
  cet4: Object.freeze({
    id: 'cet4',
    label: 'CET-4',
    totalMinutes: 130,
    phases: Object.freeze([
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
    ]),
    simulation: Object.freeze({
      startSeconds: 8 * 3600 + 55 * 60,
      totalMs: 8700 * 1000,
      phases: Object.freeze([
        Object.freeze({
          id: 'waiting',
          name: '候考',
          short: '候考',
          hint: '等待发卷',
          startMs: 0,
          durationMs: 900 * 1000,
        }),
        Object.freeze({
          id: 'writing',
          name: '写作',
          short: '写作',
          hint: '9:10—9:40 写作',
          startMs: 900 * 1000,
          durationMs: 1800 * 1000,
        }),
        Object.freeze({
          id: 'listening',
          name: '听力',
          short: '听力',
          hint: '9:40—10:05 听力',
          startMs: 2700 * 1000,
          durationMs: 1500 * 1000,
        }),
        Object.freeze({
          id: 'collect',
          name: '收答题卡一',
          short: '收卡',
          hint: '10:05—10:10 收卷',
          startMs: 4200 * 1000,
          durationMs: 300 * 1000,
        }),
        Object.freeze({
          id: 'reading',
          name: '阅读理解',
          short: '阅读',
          hint: '10:10—10:50 阅读',
          startMs: 4500 * 1000,
          durationMs: 2400 * 1000,
        }),
        Object.freeze({
          id: 'translation',
          name: '翻译',
          short: '翻译',
          hint: '10:50—11:20 翻译',
          startMs: 6900 * 1000,
          durationMs: 1800 * 1000,
        }),
      ]),
      events: Object.freeze([
        Object.freeze({
          at: 0,
          type: 'intro',
          text: '请将准考证、身份证放在桌面，调整耳机，等待监考员发卷。',
        }),
        Object.freeze({
          at: 300 * 1000,
          type: 'distribute',
          text: '现在开始发放答题卡和试题册，请核对条形码并填写个人信息。',
        }),
        Object.freeze({
          at: 600 * 1000,
          type: 'paper',
          text: '收到试题，作文在最后一面，准备写作文前先检查准考证号是否正确填涂、准备填写的答题卡是否为答题卡1',
        }),
        Object.freeze({ at: 900 * 1000, type: 'writing' }),
        Object.freeze({
          at: 2400 * 1000,
          type: 'warning',
          text: '还有五分钟开始听力',
        }),
        Object.freeze({
          at: 2700 * 1000,
          type: 'listening',
          text: '请开始做听力',
        }),
        Object.freeze({
          at: 4200 * 1000,
          type: 'collect',
          text: '现在请开始浏览阅读部分，不要动笔',
        }),
        Object.freeze({
          at: 4500 * 1000,
          type: 'reading',
          text: '请开始做阅读',
        }),
        Object.freeze({
          at: 6900 * 1000,
          type: 'translation',
          text: '请开始做翻译',
        }),
        Object.freeze({
          at: 7800 * 1000,
          type: 'warning',
          text: '距离考试结束还有 15 分钟',
        }),
        Object.freeze({
          at: 8400 * 1000,
          type: 'warning',
          text: '最后 5 分钟，请检查答题卡填涂',
        }),
        Object.freeze({ at: 8700 * 1000, type: 'finish' }),
      ]),
    }),
  }),
  cet6: Object.freeze({
    id: 'cet6',
    label: 'CET-6',
    totalMinutes: 135,
    phases: Object.freeze([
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
        minutes: 30,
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
    ]),
    simulation: Object.freeze({
      startSeconds: 14 * 3600 + 55 * 60,
      totalMs: 9000 * 1000,
      phases: Object.freeze([
        Object.freeze({
          id: 'waiting',
          name: '候考',
          short: '候考',
          hint: '等待发卷',
          startMs: 0,
          durationMs: 900 * 1000,
        }),
        Object.freeze({
          id: 'writing',
          name: '写作',
          short: '写作',
          hint: '15:10—15:40 写作',
          startMs: 900 * 1000,
          durationMs: 1800 * 1000,
        }),
        Object.freeze({
          id: 'listening',
          name: '听力',
          short: '听力',
          hint: '15:40—16:10 听力',
          startMs: 2700 * 1000,
          durationMs: 1800 * 1000,
        }),
        Object.freeze({
          id: 'collect',
          name: '收答题卡一',
          short: '收卡',
          hint: '16:10—16:15 收卷',
          startMs: 4500 * 1000,
          durationMs: 300 * 1000,
        }),
        Object.freeze({
          id: 'reading',
          name: '阅读理解',
          short: '阅读',
          hint: '16:15—16:55 阅读',
          startMs: 4800 * 1000,
          durationMs: 2400 * 1000,
        }),
        Object.freeze({
          id: 'translation',
          name: '翻译',
          short: '翻译',
          hint: '16:55—17:25 翻译',
          startMs: 7200 * 1000,
          durationMs: 1800 * 1000,
        }),
      ]),
      events: Object.freeze([
        Object.freeze({
          at: 0,
          type: 'intro',
          text: '请将准考证、身份证放在桌面，调整耳机，等待监考员发卷。',
        }),
        Object.freeze({
          at: 300 * 1000,
          type: 'distribute',
          text: '现在开始发放答题卡和试题册，请核对条形码并填写个人信息。',
        }),
        Object.freeze({
          at: 600 * 1000,
          type: 'paper',
          text: '收到试题，作文在最后一面，准备写作文前先检查准考证号是否正确填涂、准备填写的答题卡是否为答题卡1',
        }),
        Object.freeze({ at: 900 * 1000, type: 'writing' }),
        Object.freeze({
          at: 2400 * 1000,
          type: 'warning',
          text: '还有五分钟开始听力',
        }),
        Object.freeze({
          at: 2700 * 1000,
          type: 'listening',
          text: '请开始做听力',
        }),
        Object.freeze({
          at: 4500 * 1000,
          type: 'collect',
          text: '现在请开始浏览阅读部分，不要动笔',
        }),
        Object.freeze({
          at: 4800 * 1000,
          type: 'reading',
          text: '请开始做阅读',
        }),
        Object.freeze({
          at: 7200 * 1000,
          type: 'translation',
          text: '请开始做翻译',
        }),
        Object.freeze({
          at: 8100 * 1000,
          type: 'warning',
          text: '距离考试结束还有 15 分钟',
        }),
        Object.freeze({
          at: 8700 * 1000,
          type: 'warning',
          text: '最后 5 分钟，请检查答题卡填涂',
        }),
        Object.freeze({ at: 9000 * 1000, type: 'finish' }),
      ]),
    }),
  }),
});

function getExamDefinition(level = settings.examLevel) {
  return EXAM_DEFINITIONS[level] || EXAM_DEFINITIONS.cet4;
}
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
const READING_BUDGET_MINUTES = 40;
const TRANSLATION_TOTAL_MINUTES = 30;
const TRANSLATION_MIN_MINUTES = 15;
const WARN_AT_MS = 30 * 60 * 1000;
const RED_START = 0.7;
const LIMITS = Object.freeze({ taskMin: 1, taskMax: 180 });
const SETTINGS_STORAGE_KEY = 'cet4-timer-settings-v2';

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
  seenGuides: { exam: false, practice: false, reading: false },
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
  async shakePulse() {},
  async getDataInfo() {
    return { dataDir: '浏览器预览模式（无本地数据目录）', locked: true };
  },
  async chooseDataPath() {
    return null;
  },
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
  modeReading: document.getElementById('modeReading'),
  totalToggleWrap: document.getElementById('totalToggleWrap'),
  simToggleWrap: document.getElementById('simToggleWrap'),
  totalSwitch: document.getElementById('totalSwitch'),
  simSwitch: document.getElementById('simSwitch'),
  moduleBar: document.getElementById('moduleBar'),
  moduleHint: document.getElementById('moduleHint'),
  examLevelSwitch: document.getElementById('examLevelSwitch'),
  examLevelCet4: document.getElementById('examLevelCet4'),
  examLevelCet6: document.getElementById('examLevelCet6'),
  flowBtn: document.getElementById('flowBtn'),
  flowLabel: document.getElementById('flowLabel'),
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
  settingsTabPractice: document.getElementById('settingsTabPractice'),
  settingsTabReading: document.getElementById('settingsTabReading'),
  practiceSettings: document.getElementById('practiceSettings'),
  readingSettings: document.getElementById('readingSettings'),
  practiceTotalNote: document.getElementById('practiceTotalNote'),
  taskSettings: document.getElementById('taskSettings'),
  readingTaskSettings: document.getElementById('readingTaskSettings'),
  readingSummary: document.getElementById('readingSummary'),
  readModeCombined: document.getElementById('readModeCombined'),
  readModeSplit: document.getElementById('readModeSplit'),
  midpointSettingRow: document.getElementById('midpointSettingRow'),
  midpointSettingLabel: document.getElementById('midpointSettingLabel'),
  midpointSwitch: document.getElementById('midpointSwitch'),
  restoreReadingWarning: document.getElementById('restoreReadingWarning'),
  dataPathBtn: document.getElementById('dataPathBtn'),
  dataPathText: document.getElementById('dataPathText'),
  glassOverlay: document.getElementById('glassOverlay'),
  glassMessage: document.getElementById('glassMessage'),
  guideOverlay: document.getElementById('guideOverlay'),
  guideHole: document.getElementById('guideHole'),
  guideCard: document.getElementById('guideCard'),
  guideStep: document.getElementById('guideStep'),
  guideTitle: document.getElementById('guideTitle'),
  guideText: document.getElementById('guideText'),
  guideSkip: document.getElementById('guideSkip'),
  guideNext: document.getElementById('guideNext'),
  midpointNotice: document.getElementById('midpointNotice'),
  midpointClose: document.getElementById('midpointClose'),
  midpointText: document.getElementById('midpointText'),
  midpointSwitchQuick: document.getElementById('midpointSwitchQuick'),
  midpointSettings: document.getElementById('midpointSettings'),
  midpointOk: document.getElementById('midpointOk'),
  readingWarningModal: document.getElementById('readingWarningModal'),
  readingWarningTitle: document.getElementById('readingWarningTitle'),
  readingWarningText: document.getElementById('readingWarningText'),
  readingWarningCheckRow: document.getElementById('readingWarningCheckRow'),
  readingWarningCheck: document.getElementById('readingWarningCheck'),
  readingWarningCancel: document.getElementById('readingWarningCancel'),
  readingWarningConfirm: document.getElementById('readingWarningConfirm'),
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
let readingInputs = new Map();
let stepButtons = [];
let readingStepButtons = [];
let settingsSection = 'practice';
let pendingReadingSettings = null;
let pendingReadingForced = false;
let settingsOpen = false;
let resumeAfterSettings = false;
let toastTimer = null;
let glassTimer = null;
let audioContext = null;
let dragState = null;
let suppressClickUntil = 0;
let persistentShakeActive = false;
let guideState = null;

const GUIDES = Object.freeze({
  practice: Object.freeze([
    Object.freeze({
      selector: '.mode-tabs',
      title: '三种计时模式',
      text: '考试模式、练习模式、阅读精练可随时切换。先去练习模式熟悉一下？',
    }),
    Object.freeze({
      selector: '#totalToggleWrap',
      title: '总计时可以关',
      text: '练习模式右上角的「总计时」是一个开关；关掉后不再显示总剩余和 30 分钟提醒。',
    }),
    Object.freeze({
      selector: '.module-bar',
      title: '拖动排序，点击先做',
      text: '按住模块可拖动排序，越靠左越先进入全流程；点击某个模块可以先单独计时它。',
    }),
    Object.freeze({
      selector: '#toggleBtn',
      title: '开始后会进入专注视图',
      text: '点开始后时间会平滑放大，其他内容收起；暂停后恢复完整界面。',
    }),
  ]),
  exam: Object.freeze([
    Object.freeze({
      selector: '.mode-tabs',
      title: '考试模式',
      text: 'CET-4 130 分钟 / CET-6 135 分钟真实流程，按部分自动推进。',
    }),
    Object.freeze({
      selector: '#simToggleWrap',
      title: '考场模拟版',
      text: '打开「考场模拟」后，CET-4 从 8:55、CET-6 从 14:55 开始，包含发卷、收卷、换段和最后 15/5 分钟提醒。',
    }),
    Object.freeze({
      selector: '.module-bar',
      title: '五个部分',
      text: '写作、听力、收答题卡一、阅读、翻译；模块条右侧可切换 CET-4 / CET-6，上方显示整场总剩余。',
    }),
    Object.freeze({
      selector: '#toggleBtn',
      title: '开始考试',
      text: '开始后进入专注视图，时间放大；暂停可回到完整界面。',
    }),
  ]),
  reading: Object.freeze([
    Object.freeze({
      selector: '.mode-tabs',
      title: '阅读精练',
      text: '40 分钟阅读预算：仔细阅读 20 + 长篇 15 + 选词 5。',
    }),
    Object.freeze({
      selector: '.module-bar',
      title: '可以拖动排序',
      text: '和练习模式一样，按住模块拖动即可调整顺序，点击可先做某一项。',
    }),
    Object.freeze({
      selector: '#totalRow',
      title: '阅读剩余',
      text: '顶部显示整个阅读精练的剩余时间；仔细阅读到一半会提醒换篇。',
    }),
    Object.freeze({
      selector: '#toggleBtn',
      title: '开始阅读',
      text: '开始后进入专注视图；设置里可以改成两篇单篇分别计时。',
    }),
  ]),
});

function cloneSettings(source) {
  return {
    ...source,
    taskMinutes: [...source.taskMinutes],
    practiceOrder: [...source.practiceOrder],
    readingMinutes: { ...source.readingMinutes },
    readingOrder: {
      combined: [...source.readingOrder.combined],
      split: [...source.readingOrder.split],
    },
    seenGuides: { ...source.seenGuides },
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

function isValidPracticeOrder(raw) {
  return (
    Array.isArray(raw) &&
    raw.length === TASK_IDS.length &&
    new Set(raw).size === TASK_IDS.length &&
    raw.every((id) => TASK_IDS.includes(id))
  );
}

function sanitizeReadingMinutes(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    combined: clampInt(
      source.combined,
      LIMITS.taskMin,
      LIMITS.taskMax,
      READING_DEFAULT_MINUTES.combined,
    ),
    single1: clampInt(
      source.single1,
      LIMITS.taskMin,
      LIMITS.taskMax,
      READING_DEFAULT_MINUTES.single1,
    ),
    single2: clampInt(
      source.single2,
      LIMITS.taskMin,
      LIMITS.taskMax,
      READING_DEFAULT_MINUTES.single2,
    ),
    long: clampInt(
      source.long,
      LIMITS.taskMin,
      LIMITS.taskMax,
      READING_DEFAULT_MINUTES.long,
    ),
    vocab: clampInt(
      source.vocab,
      LIMITS.taskMin,
      LIMITS.taskMax,
      READING_DEFAULT_MINUTES.vocab,
    ),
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

function sanitizeSettings(raw = {}) {
  const orderValid = isValidPracticeOrder(raw.practiceOrder);
  return {
    mode:
      raw.mode === 'exam' || raw.mode === 'reading' ? raw.mode : 'practice',
    taskMinutes: orderValid
      ? sanitizeTaskMinutes(raw.taskMinutes)
      : [...TASK_DEFAULT_MINUTES],
    practiceOrder: sanitizePracticeOrder(raw.practiceOrder),
    practiceTotalEnabled:
      typeof raw.practiceTotalEnabled === 'boolean'
        ? raw.practiceTotalEnabled
        : DEFAULT_SETTINGS.practiceTotalEnabled,
    readingMinutes: sanitizeReadingMinutes(raw.readingMinutes),
    readingOrder: sanitizeReadingOrder(raw.readingOrder),
    readingSplit:
      typeof raw.readingSplit === 'boolean'
        ? raw.readingSplit
        : DEFAULT_SETTINGS.readingSplit,
    readingMidpointEnabled:
      typeof raw.readingMidpointEnabled === 'boolean'
        ? raw.readingMidpointEnabled
        : DEFAULT_SETTINGS.readingMidpointEnabled,
    readingOverWarningSuppressed:
      typeof raw.readingOverWarningSuppressed === 'boolean'
        ? raw.readingOverWarningSuppressed
        : DEFAULT_SETTINGS.readingOverWarningSuppressed,
    examSimulation:
      typeof raw.examSimulation === 'boolean'
        ? raw.examSimulation
        : DEFAULT_SETTINGS.examSimulation,
    examLevel: raw.examLevel === 'cet6' ? 'cet6' : 'cet4',
    seenGuides: sanitizeSeenGuides(raw.seenGuides),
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

function createReadingModules() {
  const minutes = settings.readingMinutes;
  const modules = new Map();

  if (settings.readingSplit) {
    modules.set('careful-1', {
      id: 'careful-1',
      name: '仔细阅读 第1篇',
      short: '仔细1',
      hint: '第 1 篇，做完点下一项',
      durationMs: minutes.single1 * 60 * 1000,
      midpointMs: 0,
    });
    modules.set('careful-2', {
      id: 'careful-2',
      name: '仔细阅读 第2篇',
      short: '仔细2',
      hint: '第 2 篇，做完点下一项',
      durationMs: minutes.single2 * 60 * 1000,
      midpointMs: 0,
    });
  } else {
    const durationMs = minutes.combined * 60 * 1000;
    modules.set('careful', {
      id: 'careful',
      name: '仔细阅读（两篇）',
      short: '仔细',
      hint: `两篇共 ${formatElapsed(durationMs)}，中点提醒换篇`,
      durationMs,
      midpointMs: durationMs / 2,
    });
  }

  modules.set('long', {
    id: 'long',
    name: '长篇阅读',
    short: '长篇',
    hint: '先看题干，再回原文定位',
    durationMs: minutes.long * 60 * 1000,
    midpointMs: 0,
  });
  modules.set('vocab', {
    id: 'vocab',
    name: '选词填空',
    short: '选词',
    hint: '先判断词性再选词',
    durationMs: minutes.vocab * 60 * 1000,
    midpointMs: 0,
  });

  const variant = settings.readingSplit ? 'split' : 'combined';
  const order = settings.readingOrder[variant];

  return order
    .map((id) => modules.get(id))
    .filter(Boolean)
    .map((module) => ({
      ...module,
      elapsedMs: 0,
      alertFired: false,
      midpointShown: false,
    }));
}

function createSimulationSession() {
  const definition = getExamDefinition();
  const config = definition.simulation;
  const modules = config.phases.map((phase) => ({
    ...phase,
    elapsedMs: 0,
    alertFired: false,
  }));

  return {
    mode: 'exam',
    simulation: true,
    examLevel: definition.id,
    simConfig: config,
    modules,
    activeIndex: 0,
    running: false,
    finished: false,
    flow: false,
    lastTick: 0,
    totalMs: config.totalMs,
    totalRemainingMs: config.totalMs,
    warned30: false,
    simElapsedMs: 0,
    simEventIndex: 0,
    simNote: '',
    introFired: false,
  };
}

function createSession(mode) {
  const isExam = mode === 'exam';
  const isReading = mode === 'reading';

  if (isExam && settings.examSimulation) {
    return createSimulationSession();
  }

  const definition = isExam ? getExamDefinition() : null;
  const definitions = isExam ? definition.phases : PRACTICE_TASKS;
  const definitionById = new Map(definitions.map((item) => [item.id, item]));
  const minutesById = new Map();

  if (isExam) {
    definition.phases.forEach((phase) => minutesById.set(phase.id, phase.minutes));
  } else if (!isReading) {
    PRACTICE_TASKS.forEach((task, index) =>
      minutesById.set(task.id, settings.taskMinutes[index]),
    );
  }

  const order = isExam
    ? definition.phases.map((phase) => phase.id)
    : isReading
      ? []
      : settings.practiceOrder.filter((id) => definitionById.has(id));

  const modules = isReading
    ? createReadingModules()
    : order.map((id) => {
        const definition = definitionById.get(id);
        const minutes = minutesById.get(id) ?? definition.defaultMin ?? 1;
        return {
          id,
          name: definition.name,
          short: definition.short,
          hint: definition.hint || '',
          durationMs: Math.max(1, minutes) * 60 * 1000,
          midpointMs: 0,
          elapsedMs: 0,
          alertFired: false,
          midpointShown: false,
        };
      });

  const totalMs = isExam
    ? definition.totalMinutes * 60 * 1000
    : modules.reduce((sum, module) => sum + module.durationMs, 0);

  return {
    mode,
    examLevel: isExam ? definition.id : undefined,
    modules,
    activeIndex: 0,
    running: false,
    finished: false,
    flow: false,
    lastTick: 0,
    totalMs,
    totalRemainingMs: totalMs,
    warned30: false,
  };
}

function activeModule() {
  return session.modules[session.activeIndex];
}

function totalVisible() {
  return Boolean(
    session &&
      (session.mode === 'exam' ||
        session.mode === 'reading' ||
        settings.practiceTotalEnabled),
  );
}

function sessionState() {
  if (session.finished) return 'finished';
  if (session.running) return 'running';
  if (session.simulation && session.simElapsedMs > 0) return 'paused';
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

function formatWallClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function formatWallShort(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}:${String(minutes).padStart(2, '0')}`;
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

function playChime(frequency, duration = 0.3, volume = 0.15) {
  if (!settings.soundEnabled) return;

  const context = ensureAudioContext();
  if (!context) return;

  const start = context.currentTime + 0.02;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playAlarm() {
  // 到点只响一下，不在抖动期间重复响铃。
  playChime(1046.5, 0.3, 0.16);
}

function playWarning() {
  playChime(659.25, 0.32, 0.12);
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
  if (session.mode === 'reading') return;
  if (
    session.totalMs > WARN_AT_MS &&
    !session.warned30 &&
    session.totalRemainingMs <= WARN_AT_MS
  ) {
    triggerThirtyMinuteWarning();
  }
}

function maybeShowReadingMidpoint(module) {
  if (session.mode !== 'reading' || settings.readingSplit) return;
  if (module.id !== 'careful' || !module.midpointMs) return;
  if (!settings.readingMidpointEnabled || module.midpointShown) return;
  if (module.elapsedMs < module.midpointMs) return;
  if (module.elapsedMs >= module.durationMs) return;

  module.midpointShown = true;
  showMidpointNotice(module);
}

function advanceExam() {
  hideMidpointNotice();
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
  hideMidpointNotice();
  const module = activeModule();
  const isLast = session.activeIndex >= session.modules.length - 1;

  if (isLast) {
    session.running = false;
    session.finished = true;
    session.lastTick = 0;
    const doneLabel =
      session.mode === 'reading' ? '阅读精练完成' : '全流程完成';
    showToast(`${doneLabel} · 总剩余 ${formatTotal(session.totalRemainingMs)}`, 5200);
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

function showGlass(text, durationMs = 5600) {
  clearTimeout(glassTimer);
  els.glassMessage.textContent = text;
  els.glassOverlay.classList.add('show');
  els.glassOverlay.setAttribute('aria-hidden', 'false');
  glassTimer = setTimeout(() => {
    hideGlass();
  }, durationMs);
}

function hideGlass() {
  clearTimeout(glassTimer);
  glassTimer = null;
  els.glassOverlay.classList.remove('show');
  els.glassOverlay.setAttribute('aria-hidden', 'true');
}

function shakeTwice() {
  api.shakePulse().catch(() => {});
  setTimeout(() => {
    api.shakePulse().catch(() => {});
  }, 420);
}

function updateSimulationPhase() {
  let index = 0;
  session.simConfig.phases.forEach((phase, phaseIndex) => {
    if (session.simElapsedMs >= phase.startMs) index = phaseIndex;
  });
  session.activeIndex = index;
}

function fireSimulationEvent(event) {
  if (!session || !session.simulation) return;

  switch (event.type) {
    case 'intro':
      showGlass(event.text, 5600);
      break;
    case 'bell':
      if (settings.soundEnabled) playAlarm();
      break;
    case 'distribute':
      if (settings.soundEnabled) playAlarm();
      showGlass(event.text, 5600);
      break;
    case 'paper':
      showGlass(event.text, 5600);
      break;
    case 'writing':
      if (settings.soundEnabled) playAlarm();
      showGlass('请开始写作文', 1800);
      break;
    case 'warning':
      if (settings.soundEnabled) playWarning();
      showGlass(event.text, 5600);
      break;
    case 'listening':
      if (settings.soundEnabled) playAlarm();
      if (settings.shakeEnabled) shakeTwice();
      showGlass(event.text, 1800);
      break;
    case 'collect':
      session.simNote = event.text;
      if (settings.soundEnabled) playAlarm();
      if (settings.shakeEnabled) shakeTwice();
      showGlass(event.text, 5600);
      break;
    case 'reading':
      session.simNote = '';
      if (settings.soundEnabled) playWarning();
      showGlass(event.text, 5600);
      break;
    case 'translation':
      session.simNote = '';
      if (settings.soundEnabled) playWarning();
      showGlass(event.text, 5600);
      break;
    case 'finish':
      finishSimulation();
      break;
    default:
      break;
  }
}

function applySimulationDelta(delta) {
  if (!session || !session.simulation) return;

  const previous = session.simElapsedMs;
  session.simElapsedMs = Math.min(
    session.simConfig.totalMs,
    session.simElapsedMs + delta,
  );

  while (session.simEventIndex < session.simConfig.events.length) {
    const event = session.simConfig.events[session.simEventIndex];
    if (event.at > session.simElapsedMs) break;
    session.simEventIndex += 1;
    fireSimulationEvent(event);
    if (session.finished) break;
  }

  updateSimulationPhase();

  if (session.simElapsedMs >= session.simConfig.totalMs && !session.finished) {
    finishSimulation();
  }
}

function finishSimulation() {
  if (!session || !session.simulation || session.finished) return;
  session.simElapsedMs = session.simConfig.totalMs;
  session.totalRemainingMs = 0;
  updateSimulationPhase();
  session.running = false;
  session.finished = true;
  session.lastTick = 0;
  session.simNote = '';
  hideGlass();
  if (settings.soundEnabled) playAlarm();
  if (settings.shakeEnabled) shakeTwice();
  showToast('考试结束', 5200);
}

function maybeStartSimulationIntro() {
  if (!session || !session.simulation || session.introFired) return;
  session.introFired = true;
  session.simEventIndex = 1;
  fireSimulationEvent(session.simConfig.events[0]);
}

function applyDelta(delta) {
  if (!session || !session.running) return;

  let remaining = Math.max(0, delta);
  if (remaining <= 0) return;

  if (session.simulation) {
    applySimulationDelta(remaining);
    return;
  }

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
      maybeShowReadingMidpoint(module);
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
    maybeShowReadingMidpoint(module);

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
  const mode = session.mode;
  const isPractice = mode === 'practice';
  const tabs = [
    [els.modeExam, 'exam'],
    [els.modePractice, 'practice'],
    [els.modeReading, 'reading'],
  ];
  tabs.forEach(([element, value]) => {
    element.classList.toggle('active', mode === value);
    element.setAttribute('aria-selected', String(mode === value));
  });
  els.totalToggleWrap.classList.toggle('hidden', !isPractice);
  els.totalSwitch.setAttribute(
    'aria-checked',
    String(settings.practiceTotalEnabled),
  );
  els.simToggleWrap.classList.toggle('hidden', mode !== 'exam');
  els.simSwitch.setAttribute('aria-checked', String(settings.examSimulation));
  els.examLevelSwitch.classList.toggle('hidden', mode !== 'exam');
  els.examLevelCet4.classList.toggle('active', settings.examLevel === 'cet4');
  els.examLevelCet6.classList.toggle('active', settings.examLevel === 'cet6');
  els.flowBtn.classList.toggle('hidden', mode === 'exam');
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

function renderSimulationChips() {
  session.modules.forEach((phase, index) => {
    const chip = chipEls.get(phase.id);
    if (!chip) return;

    const end = phase.startMs + phase.durationMs;
    const done = session.simElapsedMs >= end;
    const active = index === session.activeIndex;
    const startClock = formatWallShort(
      session.simConfig.startSeconds + phase.startMs / 1000,
    );

    chip.time.textContent = startClock;
    chip.button.classList.toggle('active', active);
    chip.button.classList.toggle('done', done);
    chip.button.classList.remove('over', 'urgent');
    chip.button.setAttribute('aria-pressed', String(active));
    chip.button.setAttribute(
      'aria-label',
      `${phase.name}，${startClock} 开始${active ? '，当前部分' : ''}${done ? '，已结束' : ''}`,
    );
  });
}

function render() {
  if (!session) return;

  const sim = session.simulation === true;
  const examDefinition = getExamDefinition(
    session.examLevel || settings.examLevel,
  );
  const module = activeModule();
  const state = sessionState();
  const simElapsed = sim ? session.simElapsedMs : 0;
  const phaseRemaining = sim
    ? Math.max(
        0,
        module.startMs + module.durationMs - session.simElapsedMs,
      )
    : 0;
  let ratio =
    module.durationMs > 0 ? module.elapsedMs / module.durationMs : 0;
  let over = module.elapsedMs >= module.durationMs;
  let urgent = settings.reddenEnabled && ratio >= RED_START;
  let alertLevel = settings.reddenEnabled
    ? clamp((ratio - RED_START) / (1 - RED_START), 0, 1)
    : 0;

  if (sim) {
    ratio = session.totalMs > 0 ? session.simElapsedMs / session.totalMs : 0;
    over = false;
    urgent = false;
    alertLevel = 0;
  }

  const clockMs =
    session.mode === 'exam'
      ? Math.max(0, module.durationMs - module.elapsedMs)
      : module.elapsedMs;
  const totalRemaining = sim
    ? Math.max(0, session.totalMs - session.simElapsedMs)
    : session.totalRemainingMs;

  els.app.dataset.state = state;
  els.app.dataset.mode = session.mode;
  els.app.dataset.simulation = sim ? 'true' : 'false';
  els.app.classList.toggle('sim-mode', sim);
  els.app.style.setProperty('--alert', alertLevel.toFixed(3));
  els.app.classList.toggle('is-urgent', urgent);
  els.app.classList.toggle(
    'is-over',
    over && state !== 'idle' && settings.reddenEnabled,
  );
  const focusMode = session.running && !settingsOpen;
  els.app.classList.toggle('is-focus', focusMode);
  els.app.classList.toggle(
    'flow-active',
    focusMode && session.flow && !session.finished,
  );
  els.countdown.textContent = sim
    ? formatWallClock(session.simConfig.startSeconds + simElapsed / 1000)
    : session.mode === 'exam'
      ? formatCountdown(clockMs)
      : formatElapsed(clockMs);

  if (session.finished) {
    els.timerCaption.textContent =
      session.mode === 'exam'
        ? '考试结束'
        : session.mode === 'reading'
          ? '阅读精练完成'
          : '全流程完成';
  } else if (focusMode) {
    els.timerCaption.textContent =
      session.mode === 'exam' ? '考试模式' : module.short;
  } else if (sim) {
    els.timerCaption.textContent = `考场模拟 ${examDefinition.label} · ${module.name}${
      session.running ? ' · 进行中' : session.simElapsedMs > 0 ? ' · 已暂停' : ' · 待开始'
    }`;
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

  if (sim) {
    els.limitText.textContent = session.simNote
      ? session.simNote
      : module.id === 'waiting'
        ? `距开考 ${formatCountdown(phaseRemaining)}`
        : `${module.short}剩余 ${formatCountdown(phaseRemaining)}`;
    els.phaseHint.textContent = module.hint;
    els.phaseHint.title = module.hint;
  } else {
    els.limitText.textContent =
      session.mode === 'exam'
        ? `本部分 ${formatCountdown(module.durationMs)}`
        : `限时 ${formatElapsed(module.durationMs)}`;
    els.phaseHint.textContent = module.hint;
    els.phaseHint.title = module.hint;
  }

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
    session.totalMs > 0 ? totalRemaining / session.totalMs : 0;
  const totalWarning =
    !sim &&
    showTotal &&
    session.mode !== 'reading' &&
    !session.finished &&
    session.totalMs > WARN_AT_MS &&
    totalRemaining <= WARN_AT_MS;
  els.totalTime.textContent = formatTotal(totalRemaining);
  els.totalFill.style.width = `${clamp(totalRatio, 0, 1) * 100}%`;
  els.totalRow.classList.toggle('warning', totalWarning);
  els.totalLabel.textContent = sim
    ? '距考试结束'
    : session.mode === 'reading'
      ? '阅读剩余'
      : session.mode === 'practice'
        ? '在考试里你还剩：'
        : totalWarning
          ? '考试剩余'
          : '总剩余';
  els.warningBanner.classList.toggle(
    'show',
    !sim &&
      showTotal &&
      session.warned30 &&
      !session.finished &&
      totalRemaining > 0,
  );
  els.app.classList.toggle(
    'has-total-warning',
    !sim &&
      showTotal &&
      session.warned30 &&
      !session.finished &&
      totalRemaining > 0,
  );

  els.moduleHint.textContent = sim
    ? `考场模拟 · ${examDefinition.label} ${formatWallShort(
        session.simConfig.startSeconds,
      )}—${formatWallShort(
        session.simConfig.startSeconds + session.simConfig.totalMs / 1000,
      )}`
    : session.mode === 'exam'
      ? `官方流程 · ${examDefinition.label} ${examDefinition.totalMinutes} 分钟`
      : session.mode === 'reading'
        ? session.running && session.flow
          ? '阅读精练进行中 · 到点自动切换'
          : '拖动排序 · 点击选择模块'
        : session.running && session.flow
          ? '全流程进行中 · 到点自动切换'
          : '拖动排序 · 点击选择模块';
  const flowActive = session.flow && !session.finished;
  els.flowBtn.disabled = false;
  els.flowBtn.classList.toggle('is-active', flowActive);
  els.flowBtn.setAttribute('aria-pressed', String(flowActive));
  els.flowLabel.textContent = flowActive ? '退出全流程' : '全流程';
  els.flowBtn.title = flowActive
    ? '退出全流程，改为手动计时'
    : '从第一个未完成模块自动计时';

  renderModeTabs();
  if (sim) {
    renderSimulationChips();
  } else {
    renderChips(state);
  }
  renderToggleButton(state);

  const untouched =
    !session.running &&
    (sim
      ? session.simElapsedMs === 0
      : session.modules.every((item) => item.elapsedMs === 0)) &&
    totalRemaining === session.totalMs;
  els.resetBtn.disabled = untouched;

  const isExam = session.mode === 'exam';
  els.nextBtn.title = isExam ? '下一部分 (N)' : '下一项 (N)';
  els.nextBtn.setAttribute(
    'aria-label',
    isExam ? '跳到下一部分' : '切换到下一项',
  );
  els.nextBtn.disabled =
    sim ||
    session.finished ||
    session.activeIndex >= session.modules.length - 1 ||
    (session.mode !== 'exam' && session.running && session.flow);

  let title = 'CET-4/6练习计时器';
  if (session.running) {
    title = `${els.countdown.textContent} · CET-4/6练习计时器`;
  } else if (showTotal && session.warned30) {
    title = '还剩 30 分钟 · CET-4/6练习计时器';
  }
  document.title = title;
}

function startSession() {
  if (!session || session.running || session.finished) return;
  ensureAudioContext();
  session.running = true;
  session.lastTick = Date.now();

  if (session.simulation) {
    maybeStartSimulationIntro();
  } else {
    const module = activeModule();
    if (module.elapsedMs >= module.durationMs) handleModuleOver(module);
    maybeShowReadingMidpoint(module);
    syncShake();
  }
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
  hideMidpointNotice();
  hideGlass();
  session = createSession(settings.mode);
  buildModuleBar();
  render();
  if (announce) {
    showToast(
      session.mode === 'exam'
        ? '考试流程已重置'
        : session.mode === 'reading'
          ? '阅读精练已重置'
          : '练习已重置',
    );
  }
}

function toggleTimer() {
  if (settingsOpen || !session) return;

  if (session.finished) {
    const mode = session.mode;
    resetSession({ announce: false });
    if (mode === 'exam') {
      startSession();
    } else {
      startFlow();
    }
    showToast(
      mode === 'exam'
        ? '重新开始考试'
        : mode === 'reading'
          ? '重新开始阅读精练'
          : '重新开始全流程',
    );
    return;
  }

  if (session.running) {
    pauseSession();
  } else {
    startSession();
  }
}

function selectModule(index) {
  if (!session || session.mode === 'exam' || session.finished) return;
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
  if (!session || settingsOpen || session.simulation) return;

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

function toggleFlow() {
  if (!session || session.mode === 'exam' || settingsOpen) return;
  if (session.flow && !session.finished) {
    exitFlow();
    return;
  }
  startFlow();
}

function exitFlow() {
  if (!session || !session.flow || session.finished) return;

  if (session.running) {
    applyDelta(Math.max(0, Date.now() - session.lastTick));
    session.lastTick = Date.now();
  }

  session.flow = false;
  if (session.running) {
    session.running = false;
    session.lastTick = 0;
  }
  persistentShakeActive = false;
  safeStopShake();
  hideMidpointNotice();
  render();
  showToast('已退出全流程，可手动选择模块计时', 2600);
}

function startFlow() {
  if (!session || session.mode === 'exam' || settingsOpen) return;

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
  const isPractice = session.mode === 'practice';
  const isReading = session.mode === 'reading';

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
      if (performance.now() < suppressClickUntil) {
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
      if ((!isPractice && !isReading) || event.button !== 0) return;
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

  suppressClickUntil = performance.now() + 260;
  if (session.mode === 'practice') {
    settings.practiceOrder = session.modules.map((module) => module.id);
    draftSettings = cloneSettings(settings);
    render();
    persistPatch({ practiceOrder: settings.practiceOrder });
  } else if (session.mode === 'reading') {
    const variant = settings.readingSplit ? 'split' : 'combined';
    settings.readingOrder[variant] = session.modules.map(
      (module) => module.id,
    );
    draftSettings = cloneSettings(settings);
    render();
    persistPatch({ readingOrder: settings.readingOrder });
  }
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
  buildPracticeSettingsForm();
  buildReadingSettingsForm();
}

function buildPracticeSettingsForm() {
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
  updatePracticeTotalNote();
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
  updatePracticeTotalNote();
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

const READING_ROW_LABELS = Object.freeze({
  combined: '仔细阅读（两篇总长）',
  single1: '仔细阅读 第1篇',
  single2: '仔细阅读 第2篇',
  long: '长篇阅读',
  vocab: '选词填空',
});

function createReadingStepButton(key, delta) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'step-btn';
  button.dataset.readingKey = key;
  button.dataset.delta = String(delta);
  button.textContent = delta < 0 ? '−' : '+';
  button.setAttribute(
    'aria-label',
    `${delta < 0 ? '减少' : '增加'}${READING_ROW_LABELS[key]}时长`,
  );
  button.addEventListener('click', () => stepReading(key, delta));
  return button;
}

function addReadingRow(key) {
  const row = document.createElement('div');
  row.className = 'task-setting';

  const label = document.createElement('label');
  label.className = 'task-setting-name';
  label.htmlFor = `minutes-${key}`;
  label.textContent = READING_ROW_LABELS[key];

  const stepper = document.createElement('div');
  stepper.className = 'stepper';

  const minus = createReadingStepButton(key, -1);
  const input = document.createElement('input');
  input.id = `minutes-${key}`;
  input.className = 'task-input';
  input.type = 'number';
  input.min = String(LIMITS.taskMin);
  input.max = String(LIMITS.taskMax);
  input.step = '1';
  input.inputMode = 'numeric';
  input.value = String(draftSettings.readingMinutes[key]);
  input.setAttribute('aria-label', `${READING_ROW_LABELS[key]}分钟数`);
  input.addEventListener('input', () => {
    draftSettings.readingMinutes[key] = clampInt(
      input.value,
      LIMITS.taskMin,
      LIMITS.taskMax,
      draftSettings.readingMinutes[key],
    );
    updateReadingSummary();
  });
  input.addEventListener('change', () => normalizeReadingInput(key));

  const unit = document.createElement('span');
  unit.className = 'stepper-unit';
  unit.textContent = '分';

  const plus = createReadingStepButton(key, 1);

  stepper.append(minus, input, unit, plus);
  row.append(label, stepper);
  els.readingTaskSettings.append(row);

  readingInputs.set(key, input);
  readingStepButtons.push(minus, plus);
}

function buildReadingSettingsForm() {
  collectReadingInputs();
  els.readingTaskSettings.innerHTML = '';
  readingInputs = new Map();
  readingStepButtons = [];

  const keys = draftSettings.readingSplit
    ? ['single1', 'single2', 'long', 'vocab']
    : ['combined', 'long', 'vocab'];
  keys.forEach(addReadingRow);
  syncReadingStepperState();
  updateReadingSummary();
}

function collectReadingInputs() {
  const result = { ...draftSettings.readingMinutes };
  readingInputs.forEach((input, key) => {
    result[key] = clampInt(
      input.value,
      LIMITS.taskMin,
      LIMITS.taskMax,
      draftSettings.readingMinutes[key],
    );
  });
  draftSettings.readingMinutes = result;
  return result;
}

function readReadingInput(key) {
  const input = readingInputs.get(key);
  return clampInt(
    input ? input.value : draftSettings.readingMinutes[key],
    LIMITS.taskMin,
    LIMITS.taskMax,
    draftSettings.readingMinutes[key],
  );
}

function normalizeReadingInput(key) {
  const value = readReadingInput(key);
  draftSettings.readingMinutes[key] = value;
  const input = readingInputs.get(key);
  if (input) input.value = String(value);
  syncReadingStepperState();
  updateReadingSummary();
}

function stepReading(key, delta) {
  const current = readReadingInput(key);
  const next = clampInt(
    current + delta,
    LIMITS.taskMin,
    LIMITS.taskMax,
    current,
  );
  draftSettings.readingMinutes[key] = next;
  const input = readingInputs.get(key);
  if (input) input.value = String(next);
  syncReadingStepperState();
  updateReadingSummary();
}

function syncReadingStepperState() {
  readingStepButtons.forEach((button) => {
    const key = button.dataset.readingKey;
    const delta = Number(button.dataset.delta);
    const value = readReadingInput(key);
    button.disabled =
      (delta < 0 && value <= LIMITS.taskMin) ||
      (delta > 0 && value >= LIMITS.taskMax);
  });
}

function readingTotalMinutes(minutes, split) {
  if (split) {
    return (
      minutes.single1 + minutes.single2 + minutes.long + minutes.vocab
    );
  }
  return minutes.combined + minutes.long + minutes.vocab;
}

function syncSettingsForm() {
  taskInputs.forEach((input, id) => {
    input.value = String(draftSettings.taskMinutes[inputTaskIndex(id)]);
  });
  readingInputs.forEach((input, key) => {
    input.value = String(draftSettings.readingMinutes[key]);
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
  els.midpointSwitch.setAttribute(
    'aria-checked',
    String(draftSettings.readingMidpointEnabled),
  );
  els.readModeCombined.classList.toggle('active', !draftSettings.readingSplit);
  els.readModeSplit.classList.toggle('active', draftSettings.readingSplit);
  syncStepperState();
  syncReadingStepperState();
  updateSettingsSections();
  updatePracticeTotalNote();
  updateReadingSummary();
}

function updateSettingsSections() {
  const isReading = settingsSection === 'reading';
  els.practiceSettings.classList.toggle('hidden', isReading);
  els.readingSettings.classList.toggle('hidden', !isReading);
  els.settingsTabPractice.classList.toggle('active', !isReading);
  els.settingsTabReading.classList.toggle('active', isReading);
  els.settingsTabPractice.setAttribute('aria-selected', String(!isReading));
  els.settingsTabReading.setAttribute('aria-selected', String(isReading));
}

function updatePracticeTotalNote() {
  const total = draftSettings.taskMinutes.reduce((sum, value) => sum + value, 0);
  els.practiceTotalNote.textContent = `练习总剩余 = ${formatTotal(total * 60 * 1000)}（下面各计时项之和，可在主界面关闭）。`;
}

function readingOverrunState() {
  const minutes = collectReadingInputs();
  const total = readingTotalMinutes(minutes, draftSettings.readingSplit);
  const overrun = Math.max(0, total - READING_BUDGET_MINUTES);
  const translationLeft = Math.max(
    0,
    TRANSLATION_TOTAL_MINUTES - overrun,
  );
  return {
    total,
    overrun,
    translationLeft,
    forced: total > READING_BUDGET_MINUTES + (TRANSLATION_TOTAL_MINUTES - TRANSLATION_MIN_MINUTES),
  };
}

function updateReadingSummary() {
  const state = readingOverrunState();
  let text = `当前阅读总时长 <b class="stat-num safe-num">${state.total}</b> min，预算 <b class="stat-num safe-num">${READING_BUDGET_MINUTES}</b> min。`;
  if (state.total > READING_BUDGET_MINUTES) {
    if (state.forced) {
      text = `当前设置的阅读总长已达 <b class="danger-num">${state.total}</b> min，翻译只剩 <b class="danger-num">${state.translationLeft}</b> min！建议翻译不要少于 ${TRANSLATION_MIN_MINUTES} min。`;
    } else {
      text = `当前阅读时长为 <b class="danger-num">${state.total}</b> min，阅读总时长为 ${READING_BUDGET_MINUTES} min，你现在偷走了翻译时长的 <b class="danger-num">${state.overrun}</b> min。${
        draftSettings.readingOverWarningSuppressed ? '保存时不再弹窗。' : ''
      }`;
    }
  }
  els.readingSummary.innerHTML = text;
  els.restoreReadingWarning.classList.toggle(
    'hidden',
    !draftSettings.readingOverWarningSuppressed,
  );

  const midpointMs = draftSettings.readingMinutes.combined * 30 * 1000;
  els.midpointSettingLabel.textContent = `${formatElapsed(midpointMs)} 换篇提醒`;
  els.midpointSettingRow.classList.toggle('hidden', draftSettings.readingSplit);
  els.midpointSwitch.setAttribute(
    'aria-checked',
    String(draftSettings.readingMidpointEnabled),
  );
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

function openSettings(options = {}) {
  if (settingsOpen || !session) return;

  hideMidpointNotice();
  els.toast.classList.remove('show');
  settingsOpen = true;
  resumeAfterSettings = session.running;
  if (session.running) pauseSession();

  draftSettings = cloneSettings(settings);
  settingsSection =
    options.section === 'reading' || options.section === 'practice'
      ? options.section
      : session.mode === 'reading'
        ? 'reading'
        : 'practice';

  if (options.enableSplit && !draftSettings.readingSplit) {
    const combined = draftSettings.readingMinutes.combined;
    const first = Math.max(1, Math.ceil(combined / 2));
    draftSettings.readingMinutes.single1 = first;
    draftSettings.readingMinutes.single2 = Math.max(1, combined - first);
    draftSettings.readingSplit = true;
  }

  buildSettingsForm();
  syncSettingsForm();
  els.settingsPanel.classList.add('open');
  els.settingsPanel.setAttribute('aria-hidden', 'false');

  setTimeout(() => {
    const container = els.readingSettings.classList.contains('hidden')
      ? els.taskSettings
      : els.readingTaskSettings;
    const firstInput = container.querySelector('input');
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

const READING_MINUTE_KEYS = Object.freeze([
  'combined',
  'single1',
  'single2',
  'long',
  'vocab',
]);

function readingSettingsChanged(a, b) {
  return (
    a.readingSplit !== b.readingSplit ||
    READING_MINUTE_KEYS.some(
      (key) => a.readingMinutes[key] !== b.readingMinutes[key],
    )
  );
}

async function commitSettings(next) {
  const practiceChanged = next.taskMinutes.some(
    (value, index) => value !== settings.taskMinutes[index],
  );
  const readingChanged = readingSettingsChanged(next, settings);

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

  const needsReset =
    (session.mode === 'practice' && practiceChanged) ||
    (session.mode === 'reading' && readingChanged);

  closeSettings({ resume: !needsReset });
  if (needsReset) {
    resetSession({ announce: false });
  }

  const total = readingTotalMinutes(
    saved.readingMinutes,
    saved.readingSplit,
  );
  if (readingChanged && total > READING_BUDGET_MINUTES) {
    showToast(
      saved.readingOverWarningSuppressed
        ? '已保存，超时长弹窗已关闭'
        : '阅读时长设置已保存',
      3000,
    );
  } else {
    showToast(needsReset ? '设置已保存，本轮已重置' : '设置已保存');
  }
}

function hideReadingWarning() {
  pendingReadingSettings = null;
  pendingReadingForced = false;
  els.readingWarningModal.classList.remove('show');
  els.readingWarningModal.setAttribute('aria-hidden', 'true');
}

function showReadingWarning(next, forced) {
  pendingReadingSettings = next;
  pendingReadingForced = forced;

  const total = readingTotalMinutes(next.readingMinutes, next.readingSplit);
  const overrun = Math.max(0, total - READING_BUDGET_MINUTES);
  const translationLeft = Math.max(0, TRANSLATION_TOTAL_MINUTES - overrun);

  if (forced) {
    els.readingWarningTitle.textContent = '阅读时长过长';
    els.readingWarningText.innerHTML = `当前设置的阅读总长已达 <b class="danger-num">${total}</b> min，翻译只剩 <b class="danger-num">${translationLeft}</b> min！建议翻译不要少于 ${TRANSLATION_MIN_MINUTES} min，请慎重考虑阅读时长设置！`;
    els.readingWarningCheckRow.classList.add('hidden');
    els.readingWarningCheck.checked = false;
    els.readingWarningConfirm.textContent = '我就要这么久';
  } else {
    els.readingWarningTitle.textContent = '阅读时长超出 40 分钟';
    els.readingWarningText.innerHTML = `当前阅读时长为 <b class="danger-num">${total}</b> min，阅读总时长为 ${READING_BUDGET_MINUTES} min，你现在正在偷走翻译的时长，是否继续？`;
    els.readingWarningCheckRow.classList.remove('hidden');
    els.readingWarningCheck.checked = false;
    els.readingWarningConfirm.textContent = '是，保存';
  }

  els.readingWarningModal.classList.add('show');
  els.readingWarningModal.setAttribute('aria-hidden', 'false');
  setTimeout(() => els.readingWarningConfirm.focus({ preventScroll: true }), 30);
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

  const reading = collectReadingInputs();
  const next = sanitizeSettings({
    ...draftSettings,
    taskMinutes: minutes,
    readingMinutes: reading,
  });
  const practiceChanged = minutes.some(
    (value, index) => value !== settings.taskMinutes[index],
  );
  const readingChanged = readingSettingsChanged(next, settings);
  const total = readingTotalMinutes(next.readingMinutes, next.readingSplit);

  if (readingChanged && total > READING_BUDGET_MINUTES) {
    const forced =
      total >
      READING_BUDGET_MINUTES +
        (TRANSLATION_TOTAL_MINUTES - TRANSLATION_MIN_MINUTES);
    if (forced) {
      showReadingWarning(next, true);
      return;
    }
    if (!next.readingOverWarningSuppressed) {
      showReadingWarning(next, false);
      return;
    }
  }

  await commitSettings(next);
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

  hideMidpointNotice();
  hideGlass();
  persistentShakeActive = false;
  safeStopShake();
  settings.mode = mode;
  session = createSession(mode);
  buildModuleBar();
  render();
  await persistPatch({ mode });
  const examDefinition = getExamDefinition();
  const message =
    mode === 'exam'
      ? `考试模式 · ${examDefinition.label} ${examDefinition.totalMinutes} 分钟`
      : mode === 'reading'
        ? '阅读精练 · 40 分钟阅读预算'
        : '练习模式 · 考试四项';
  showToast(message, 2400);
  setTimeout(() => maybeShowGuide(mode), 350);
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

async function toggleExamSimulation() {
  if (!session) return;
  hideGlass();
  hideMidpointNotice();
  settings.examSimulation = !settings.examSimulation;
  settings.mode = 'exam';
  session = createSession('exam');
  buildModuleBar();
  render();
  await persistPatch({ examSimulation: settings.examSimulation, mode: 'exam' });
  const examDefinition = getExamDefinition();
  const config = examDefinition.simulation;
  showToast(
    settings.examSimulation
      ? `考场模拟已开启 · ${examDefinition.label} ${formatWallShort(
          config.startSeconds,
        )}—${formatWallShort(config.startSeconds + config.totalMs / 1000)}`
      : `已切回普通考试模式 · ${examDefinition.label}`,
    2600,
  );
}

async function setExamLevel(level) {
  if (!session || (level !== 'cet4' && level !== 'cet6')) return;
  if (settings.examLevel === level && session.mode === 'exam') return;

  hideGlass();
  hideMidpointNotice();
  settings.examLevel = level;
  settings.mode = 'exam';
  session = createSession('exam');
  buildModuleBar();
  render();
  await persistPatch({ examLevel: level, mode: 'exam' });
  const examDefinition = getExamDefinition(level);
  showToast(
    `${examDefinition.label} 已切换 · 考试 ${examDefinition.totalMinutes} 分钟`,
    2600,
  );
  setTimeout(() => maybeShowGuide('exam'), 350);
}

function showMidpointNotice(module) {
  els.midpointText.innerHTML = `仔细阅读已过 <b>${formatElapsed(module.midpointMs)}</b>，两篇共 <b>${formatElapsed(module.durationMs)}</b>，现在该做下一篇了。`;
  els.midpointSwitchQuick.setAttribute(
    'aria-checked',
    String(settings.readingMidpointEnabled),
  );
  els.midpointNotice.classList.add('show');
  els.midpointNotice.setAttribute('aria-hidden', 'false');
}

function hideMidpointNotice() {
  els.midpointNotice.classList.remove('show');
  els.midpointNotice.setAttribute('aria-hidden', 'true');
}

async function toggleMidpointSetting() {
  settings.readingMidpointEnabled = !settings.readingMidpointEnabled;
  draftSettings = cloneSettings(settings);
  els.midpointSwitchQuick.setAttribute(
    'aria-checked',
    String(settings.readingMidpointEnabled),
  );
  els.midpointSwitch.setAttribute(
    'aria-checked',
    String(settings.readingMidpointEnabled),
  );
  await persistPatch({
    readingMidpointEnabled: settings.readingMidpointEnabled,
  });
  showToast(
    settings.readingMidpointEnabled
      ? '已开启换篇提醒'
      : '已关闭换篇提醒，到点才提醒',
    2200,
  );
}

function setReadingSplit(split) {
  collectReadingInputs();
  if (draftSettings.readingSplit === split) return;

  if (split) {
    const combined = draftSettings.readingMinutes.combined;
    const first = Math.max(1, Math.ceil(combined / 2));
    draftSettings.readingMinutes.single1 = first;
    draftSettings.readingMinutes.single2 = Math.max(1, combined - first);
  } else {
    draftSettings.readingMinutes.combined =
      draftSettings.readingMinutes.single1 +
      draftSettings.readingMinutes.single2;
  }

  draftSettings.readingSplit = split;
  buildReadingSettingsForm();
  syncSettingsForm();
}

async function loadDataPathText() {
  try {
    const info = await api.getDataInfo();
    els.dataPathText.textContent = info.locked
      ? `${info.dataDir}（测试模式，不可更改）`
      : info.dataDir;
    els.dataPathBtn.disabled = Boolean(info.locked);
  } catch {
    els.dataPathText.textContent = '无法读取数据保存位置';
  }
}

async function chooseDataPath() {
  try {
    const result = await api.chooseDataPath();
    if (!result) return;
    if (result.error) {
      showToast(result.error, 3200);
      return;
    }
    els.dataPathText.textContent = result.dataDir;
    if (!result.restart) {
      showToast('数据位置已更改，重启后生效', 3200);
    }
  } catch {
    showToast('更改数据位置失败', 2600);
  }
}

function positionGuideCard(targetRect) {
  const cardWidth = Math.min(300, window.innerWidth - 28);
  const cardHeight = els.guideCard.offsetHeight;
  let top = targetRect.bottom + 14;
  if (top + cardHeight > window.innerHeight - 14) {
    top = targetRect.top - cardHeight - 14;
  }
  top = clamp(top, 14, window.innerHeight - cardHeight - 14);
  const left = clamp(
    targetRect.left + targetRect.width / 2 - cardWidth / 2,
    14,
    window.innerWidth - cardWidth - 14,
  );
  els.guideCard.style.top = `${top}px`;
  els.guideCard.style.left = `${left}px`;
}

function renderGuideStep() {
  if (!guideState) return;
  const steps = GUIDES[guideState.mode];
  const step = steps[guideState.index];
  const target = document.querySelector(step.selector) || els.app;
  const rect = target.getBoundingClientRect();
  const pad = 6;

  els.guideHole.style.left = `${Math.max(4, rect.left - pad)}px`;
  els.guideHole.style.top = `${Math.max(4, rect.top - pad)}px`;
  els.guideHole.style.width = `${Math.min(
    window.innerWidth - 8,
    rect.width + pad * 2,
  )}px`;
  els.guideHole.style.height = `${rect.height + pad * 2}px`;

  els.guideStep.textContent = `${guideState.index + 1} / ${steps.length}`;
  els.guideTitle.textContent = step.title;
  els.guideText.textContent = step.text;
  els.guideNext.textContent =
    guideState.index === steps.length - 1 ? '知道了' : '下一步';

  requestAnimationFrame(() => positionGuideCard(rect));
}

function maybeShowGuide(mode) {
  if (!session || settingsOpen || guideState) return;
  if (!GUIDES[mode] || settings.seenGuides[mode]) return;
  guideState = { mode, index: 0 };
  els.toast.classList.remove('show');
  els.guideOverlay.classList.add('show');
  els.guideOverlay.setAttribute('aria-hidden', 'false');
  renderGuideStep();
}

function finishGuide({ skipped = false } = {}) {
  if (!guideState) return;
  const mode = guideState.mode;
  settings.seenGuides[mode] = true;
  draftSettings = cloneSettings(settings);
  guideState = null;
  els.guideOverlay.classList.remove('show');
  els.guideOverlay.setAttribute('aria-hidden', 'true');
  persistPatch({ seenGuides: settings.seenGuides });
  if (!skipped) showToast('引导已完成', 2000);
}

function nextGuideStep() {
  if (!guideState) return;
  const steps = GUIDES[guideState.mode];
  if (guideState.index >= steps.length - 1) {
    finishGuide();
    return;
  }
  guideState.index += 1;
  renderGuideStep();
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
  els.modeReading.addEventListener('click', () => switchMode('reading'));
  els.totalSwitch.addEventListener('click', togglePracticeTotal);
  els.simSwitch.addEventListener('click', toggleExamSimulation);
  els.examLevelCet4.addEventListener('click', () => setExamLevel('cet4'));
  els.examLevelCet6.addEventListener('click', () => setExamLevel('cet6'));
  els.flowBtn.addEventListener('click', toggleFlow);

  els.settingsCloseBtn.addEventListener('click', () => closeSettings());
  els.saveSettingsBtn.addEventListener('click', saveSettings);
  els.settingsTabPractice.addEventListener('click', () => {
    settingsSection = 'practice';
    updateSettingsSections();
  });
  els.settingsTabReading.addEventListener('click', () => {
    settingsSection = 'reading';
    updateSettingsSections();
  });
  els.readModeCombined.addEventListener('click', () => setReadingSplit(false));
  els.readModeSplit.addEventListener('click', () => setReadingSplit(true));
  els.midpointSwitch.addEventListener('click', () => {
    draftSettings.readingMidpointEnabled =
      !draftSettings.readingMidpointEnabled;
    els.midpointSwitch.setAttribute(
      'aria-checked',
      String(draftSettings.readingMidpointEnabled),
    );
  });
  els.midpointSwitchQuick.addEventListener('click', toggleMidpointSetting);
  els.midpointClose.addEventListener('click', hideMidpointNotice);
  els.midpointOk.addEventListener('click', hideMidpointNotice);
  els.midpointSettings.addEventListener('click', () => {
    hideMidpointNotice();
    openSettings({ section: 'reading', enableSplit: true });
  });
  els.restoreReadingWarning.addEventListener('click', () => {
    draftSettings.readingOverWarningSuppressed = false;
    updateReadingSummary();
    showToast('已恢复超时长弹窗提醒');
  });
  els.dataPathBtn.addEventListener('click', chooseDataPath);
  els.guideNext.addEventListener('click', nextGuideStep);
  els.guideSkip.addEventListener('click', () => finishGuide({ skipped: true }));
  els.readingWarningCancel.addEventListener('click', () => {
    hideReadingWarning();
    els.saveSettingsBtn.focus({ preventScroll: true });
  });
  els.readingWarningConfirm.addEventListener('click', () => {
    if (!pendingReadingSettings) return;
    const next = pendingReadingSettings;
    if (!pendingReadingForced && els.readingWarningCheck.checked) {
      next.readingOverWarningSuppressed = true;
    }
    hideReadingWarning();
    commitSettings(next);
  });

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
    if (guideState) {
      if (event.key === 'Escape') {
        event.preventDefault();
        finishGuide({ skipped: true });
      }
      return;
    }

    if (els.readingWarningModal.classList.contains('show')) {
      if (event.key === 'Escape') {
        event.preventDefault();
        hideReadingWarning();
        els.saveSettingsBtn.focus({ preventScroll: true });
      }
      return;
    }

    if (els.midpointNotice.classList.contains('show')) {
      if (event.key === 'Escape') {
        event.preventDefault();
        hideMidpointNotice();
      }
      return;
    }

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

    if (/^[1-9]$/.test(event.key) && session.mode !== 'exam') {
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
  loadDataPathText();

  setTimeout(() => maybeShowGuide(settings.mode), 500);
  setInterval(tick, 200);
}

init();