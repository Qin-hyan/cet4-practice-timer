'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const testDataDir = path.join(rootDir, '.test-user-data');
const screenshotsDir = path.join(rootDir, 'test', 'screenshots');
const PRACTICE_NAMES = ['写作', '听力', '阅读', '翻译'];
const EXAM_NAMES = ['写作', '听力', '收卡', '阅读', '翻译'];
const READING_NAMES = ['仔细', '长篇', '选词'];
let currentApp = null;

function launchEnv() {
  const env = { ...process.env, CET4_TIMER_USER_DATA: testDataDir };
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

async function launchApp() {
  const app = await electron.launch({
    args: ['.'],
    cwd: rootDir,
    env: launchEnv(),
  });
  currentApp = app;
  app.process().stderr?.on('data', (data) => {
    const text = data.toString();
    if (!text.includes('Debugger ending')) process.stderr.write(`[main] ${text}`);
  });
  const page = await app.firstWindow();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.waitForSelector('#countdown');
  await page.waitForTimeout(900);
  return { app, page, pageErrors };
}

async function windowState(app) {
  return app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    return {
      alwaysOnTop: win.isAlwaysOnTop(),
      contentBounds: win.getContentBounds(),
      position: win.getPosition(),
      title: win.getTitle(),
    };
  });
}

async function pagePosition(app) {
  return app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].getPosition(),
  );
}

async function setClockOffset(page, seconds) {
  await page.evaluate((value) => {
    if (!window.__realNow) window.__realNow = Date.now.bind(Date);
    Date.now = () => window.__realNow() + value * 1000;
  }, seconds);
}

function secondsFromClock(clock) {
  const parts = clock.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] * 60 + parts[1];
}

async function openSettings(page) {
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(280);
}

async function saveSettings(page) {
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(450);
}

async function setSwitch(page, selector, desired) {
  const checked = await page.locator(selector).getAttribute('aria-checked');
  if (checked !== String(desired)) await page.locator(selector).click();
}

async function screenshot(page, name) {
  await page.screenshot({
    path: path.join(screenshotsDir, name),
    omitBackground: true,
  });
}

function readSettingsFile() {
  return JSON.parse(
    fs.readFileSync(path.join(testDataDir, 'settings.json'), 'utf8'),
  );
}

async function guideVisible(page) {
  return page
    .locator('#guideOverlay')
    .evaluate((node) => node.classList.contains('show'));
}

async function skipGuide(page) {
  if (await guideVisible(page)) {
    await page.locator('#guideSkip').click();
    await page.waitForTimeout(450);
  }
}

async function finishGuide(page) {
  if (!(await guideVisible(page))) return;
  for (let index = 0; index < 6; index += 1) {
    if (!(await guideVisible(page))) break;
    await page.locator('#guideNext').click();
    await page.waitForTimeout(180);
  }
  await page.waitForTimeout(400);
}

async function dragChip(page, id, targetX) {
  const chip = page.locator(`.module-chip[data-id="${id}"]`);
  const box = await chip.boundingBox();
  const bar = await page.locator('.module-bar').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetX ?? bar.x + 4, box.y + box.height / 2, {
    steps: 16,
  });
  await page.waitForTimeout(200);
  await page.mouse.up();
  await page.waitForTimeout(450);
}

async function run() {
  fs.rmSync(testDataDir, { recursive: true, force: true });
  fs.mkdirSync(screenshotsDir, { recursive: true });

  let { app, page, pageErrors } = await launchApp();

  const initialWindow = await windowState(app);
  assert.equal(initialWindow.alwaysOnTop, true);
  assert.deepEqual(
    {
      width: initialWindow.contentBounds.width,
      height: initialWindow.contentBounds.height,
    },
    { width: 376, height: 424 },
  );
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'practice');
  assert.equal(await page.locator('#countdown').textContent(), '00:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:05:00');
  assert.equal(await page.locator('#totalLabel').textContent(), '在考试里你还剩：');
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    PRACTICE_NAMES,
  );

  // 首次打开：分步引导
  assert.equal(await guideVisible(page), true, 'first practice visit should guide');
  await screenshot(page, '01-guide.png');
  await finishGuide(page);
  assert.equal(await guideVisible(page), false);
  assert.equal(readSettingsFile().seenGuides.practice, true);
  await screenshot(page, '02-practice.png');

  // 设置：大字号、可滚动、保存按钮固定
  await openSettings(page);
  assert.equal(await page.locator('#minutes-writing').inputValue(), '30');
  assert.equal(await page.locator('#minutes-listening').inputValue(), '25');
  assert.equal(await page.locator('#minutes-reading').inputValue(), '40');
  assert.equal(await page.locator('#minutes-translation').inputValue(), '30');
  const scrollInfo = await page.evaluate(() => {
    const scroll = document.querySelector('.settings-scroll');
    const footer = document.querySelector('.settings-footer').getBoundingClientRect();
    const panel = document.getElementById('settingsPanel').getBoundingClientRect();
    return {
      scrollHeight: scroll.scrollHeight,
      clientHeight: scroll.clientHeight,
      footerInside: footer.bottom <= panel.bottom + 1,
      footerTop: footer.top,
    };
  });
  assert.ok(
    scrollInfo.scrollHeight > scrollInfo.clientHeight,
    'settings content should be scrollable',
  );
  assert.equal(scrollInfo.footerInside, true, 'save footer should stay inside panel');
  assert.match(await page.locator('#dataPathText').textContent(), /测试模式/);
  await screenshot(page, '03-settings.png');

  // 练习时长合计与总剩余
  await page.locator('#minutes-writing').fill('1');
  await page.locator('#minutes-listening').fill('2');
  await page.locator('#minutes-reading').fill('2');
  await page.locator('#minutes-translation').fill('2');
  await saveSettings(page);
  assert.equal(await page.locator('#totalTime').textContent(), '07:00');
  assert.equal(await page.locator('#limitText').textContent(), '限时 01:00');

  // 专注视图 + 正计时
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(1300);
  assert.equal(
    await page.locator('#app').evaluate((node) => node.classList.contains('is-focus')),
    true,
  );
  assert.equal(await page.locator('#countdown').textContent(), '00:01');
  assert.equal(await page.locator('#timerCaption').textContent(), '写作');
  await screenshot(page, '04-focus.png');
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  assert.equal(
    await page.locator('#app').evaluate((node) => node.classList.contains('is-focus')),
    false,
  );
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);

  // 临界变色、整块背景变红、超时抖动
  await setClockOffset(page, 45);
  await page.waitForTimeout(450);
  const urgent = await page.evaluate(() => ({
    urgent: document.getElementById('app').classList.contains('is-urgent'),
    alert: Number(getComputedStyle(document.getElementById('app')).getPropertyValue('--alert')),
    overlay: getComputedStyle(document.querySelector('.urgency-layer')).backgroundColor,
  }));
  assert.equal(urgent.urgent, true);
  assert.ok(urgent.alert > 0.15);
  assert.equal(urgent.overlay, 'rgb(178, 58, 46)');
  await screenshot(page, '05-urgent.png');

  const basePosition = await pagePosition(app);
  await setClockOffset(page, 65);
  await page.waitForTimeout(400);
  assert.equal(
    await page.locator('#app').evaluate((node) => node.classList.contains('is-over')),
    true,
  );
  let moved = false;
  for (let index = 0; index < 30; index += 1) {
    await page.waitForTimeout(150);
    const position = await pagePosition(app);
    if (
      Math.abs(position[0] - basePosition[0]) +
        Math.abs(position[1] - basePosition[1]) >
      2
    ) {
      moved = true;
    }
  }
  assert.equal(moved, true, 'over-limit timer should shake');
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(650);
  const restored = await pagePosition(app);
  assert.ok(
    Math.abs(restored[0] - basePosition[0]) +
      Math.abs(restored[1] - basePosition[1]) <=
      2,
  );

  // 恢复默认时长，测试 30 分钟提醒
  await openSettings(page);
  await page.locator('#minutes-writing').fill('30');
  await page.locator('#minutes-listening').fill('25');
  await page.locator('#minutes-reading').fill('40');
  await page.locator('#minutes-translation').fill('30');
  await saveSettings(page);
  assert.equal(await page.locator('#totalTime').textContent(), '2:05:00');
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 95 * 60);
  await page.waitForTimeout(600);
  assert.equal(
    await page.locator('#warningBanner').evaluate((node) => node.classList.contains('show')),
    true,
  );
  assert.match(await page.locator('#warningBanner').textContent(), /30 分钟/);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);

  // 练习模式拖动排序
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);
  await dragChip(page, 'translation');
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '翻译',
    '写作',
    '听力',
    '阅读',
  ]);
  assert.deepEqual(readSettingsFile().practiceOrder, [
    'translation',
    'writing',
    'listening',
    'reading',
  ]);

  // 总计时开关是明显的开关
  assert.equal(await page.locator('#totalSwitch').getAttribute('role'), 'switch');
  await page.locator('#totalSwitch').click();
  await page.waitForTimeout(300);
  assert.equal(
    await page.locator('#totalRow').evaluate((node) => node.classList.contains('hidden')),
    true,
  );
  await page.locator('#totalSwitch').click();
  await page.waitForTimeout(300);

  // 阅读精练
  await page.locator('#modeReading').click();
  await page.waitForTimeout(550);
  await skipGuide(page);
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'reading');
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), READING_NAMES);

  await dragChip(page, 'vocab');
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '选词',
    '仔细',
    '长篇',
  ]);
  assert.deepEqual(readSettingsFile().readingOrder.combined, [
    'vocab',
    'careful',
    'long',
  ]);

  // 阅读精练全流程可以退出
  await page.locator('#flowBtn').click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#flowLabel').textContent(), '退出全流程');
  assert.equal(
    await page.locator('#app').evaluate(() => session.flow),
    true,
  );
  await page.locator('#flowBtn').click();
  await page.waitForTimeout(350);
  assert.equal(
    await page.locator('#app').evaluate(() => session.flow),
    false,
  );
  assert.equal(await page.locator('#flowLabel').textContent(), '全流程');
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'paused');
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);

  // 10 分钟换篇提醒
  await page.locator('.module-chip[data-id="careful"]').click();
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 10 * 60 + 5);
  await page.waitForTimeout(700);
  assert.equal(
    await page.locator('#midpointNotice').evaluate((node) => node.classList.contains('show')),
    true,
  );
  assert.match(await page.locator('#midpointText').textContent(), /10:00/);
  await screenshot(page, '06-midpoint.png');
  await page.locator('#midpointSettings').click();
  await page.waitForTimeout(450);
  assert.equal(
    await page.locator('#readingSettings').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  assert.equal(
    await page.locator('#readModeSplit').evaluate((node) => node.classList.contains('active')),
    true,
  );
  assert.equal(await page.locator('#readingTaskSettings input').count(), 4);
  await page.locator('#settingsCloseBtn').click();
  await page.waitForTimeout(350);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);

  // 关闭换篇提醒
  await page.locator('.module-chip[data-id="careful"]').click();
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 10 * 60 + 5);
  await page.waitForTimeout(600);
  await page.locator('#midpointSwitchQuick').click();
  await page.waitForTimeout(400);
  assert.equal(readSettingsFile().readingMidpointEnabled, false);
  await page.locator('#midpointOk').click();
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);

  // 阅读设置：绿字、超时长弹窗、固定保存
  await openSettings(page);
  assert.equal(
    await page.locator('#readingSettings').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  assert.equal(await page.locator('#minutes-combined').inputValue(), '20');
  const greenColor = await page
    .locator('#readingSummary .safe-num')
    .first()
    .evaluate((node) => getComputedStyle(node).color);
  assert.equal(greenColor, 'rgb(63, 122, 82)');
  assert.equal(await page.locator('#midpointSwitch').getAttribute('aria-checked'), 'false');

  await page.locator('#minutes-combined').fill('30');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#readingWarningTitle').textContent(), '阅读时长超出 40 分钟');
  assert.match(await page.locator('#readingWarningText').textContent(), /50 min/);
  assert.equal(
    await page.locator('#readingWarningConfirm').textContent(),
    '是，保存',
  );
  assert.equal(
    await page
      .locator('#readingWarningText .danger-num')
      .first()
      .evaluate((node) => getComputedStyle(node).color),
    'rgb(178, 58, 46)',
  );
  await screenshot(page, '07-overrun.png');
  await page.locator('#readingWarningCancel').click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#minutes-combined').inputValue(), '30');

  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(300);
  await page.locator('#readingWarningCheck').check();
  await page.locator('#readingWarningConfirm').click();
  await page.waitForTimeout(550);
  assert.equal(readSettingsFile().readingOverWarningSuppressed, true);
  assert.equal(await page.locator('#totalTime').textContent(), '50:00');

  await openSettings(page);
  assert.match(await page.locator('#readingSummary').textContent(), /不再弹窗/);
  assert.equal(
    await page.locator('#restoreReadingWarning').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  await screenshot(page, '08-reading-settings.png');

  // 强制弹窗：60 分钟
  await page.locator('#minutes-combined').fill('40');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#readingWarningTitle').textContent(), '阅读时长过长');
  assert.match(await page.locator('#readingWarningText').textContent(), /翻译只剩 10 min/);
  assert.equal(
    await page.locator('#readingWarningCheckRow').evaluate((node) => node.classList.contains('hidden')),
    true,
  );
  assert.equal(
    await page.locator('#readingWarningConfirm').textContent(),
    '我就要这么久',
  );
  await page.locator('#readingWarningCancel').click();
  await page.waitForTimeout(200);

  // 恢复提醒、开启换篇、回到 40 分钟
  await page.locator('#restoreReadingWarning').click();
  await page.locator('#midpointSwitch').click();
  await page.locator('#minutes-combined').fill('20');
  await saveSettings(page);
  assert.equal(readSettingsFile().readingMinutes.combined, 20);
  assert.equal(readSettingsFile().readingOverWarningSuppressed, false);
  assert.equal(readSettingsFile().readingMidpointEnabled, true);
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');

  // 分单篇：主界面多一项
  await openSettings(page);
  await page.locator('#readModeSplit').click();
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(550);
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '仔细1',
    '仔细2',
    '长篇',
    '选词',
  ]);
  await openSettings(page);
  await page.locator('#readModeCombined').click();
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(550);

  // 考试模式 + 考场模拟
  await page.locator('#modeExam').click();
  await page.waitForTimeout(550);
  await skipGuide(page);
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), EXAM_NAMES);
  assert.equal(await page.locator('#totalTime').textContent(), '2:10:00');
  await page.locator('#simSwitch').click();
  await page.waitForTimeout(550);
  assert.equal(await page.locator('#countdown').textContent(), '08:55:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:25:00');
  assert.equal(await page.locator('#totalLabel').textContent(), '距考试结束');
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '候考',
    '写作',
    '听力',
    '收卡',
    '阅读',
    '翻译',
  ]);
  assert.deepEqual(await page.locator('.chip-time').allTextContents(), [
    '8:55',
    '9:10',
    '9:40',
    '10:05',
    '10:10',
    '10:50',
  ]);
  await screenshot(page, '09-simulation.png');

  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(900);
  assert.equal(
    await page.locator('#glassOverlay').evaluate((node) => node.classList.contains('show')),
    true,
  );
  assert.match(await page.locator('#glassMessage').textContent(), /等待监考员发卷/);
  assert.equal(await page.locator('#timerCaption').textContent(), '考试模式');
  await screenshot(page, '10-sim-intro.png');

  await setClockOffset(page, 300);
  await page.waitForTimeout(500);
  assert.match(await page.locator('#countdown').textContent(), /^09:00:/);
  assert.match(await page.locator('#glassMessage').textContent(), /发放答题卡/);

  // 9:05 收到试题提醒
  await setClockOffset(page, 600);
  await page.waitForTimeout(500);
  assert.match(await page.locator('#countdown').textContent(), /^09:05:/);
  assert.match(
    await page.locator('#glassMessage').textContent(),
    /收到试题，作文在最后一面，准备写作文前先检查准考证号是否正确填涂、准备填写的答题卡是否为答题卡1/,
  );
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '候考',
  );

  // 9:10 开始写作
  await setClockOffset(page, 900);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '写作',
  );
  assert.match(await page.locator('#glassMessage').textContent(), /请开始写作文/);

  await setClockOffset(page, 2400);
  await page.waitForTimeout(500);
  assert.match(await page.locator('#glassMessage').textContent(), /还有五分钟/);

  await setClockOffset(page, 2700);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '听力',
  );
  assert.match(await page.locator('#glassMessage').textContent(), /请开始做听力/);

  // 模拟中暂停
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  const simPausedClock = await page.locator('#countdown').textContent();
  await page.waitForTimeout(700);
  assert.equal(await page.locator('#countdown').textContent(), simPausedClock);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);

  await setClockOffset(page, 4200);
  await page.waitForTimeout(550);
  assert.match(await page.locator('#limitText').textContent(), /浏览阅读部分/);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '收卡',
  );

  await setClockOffset(page, 4500);
  await page.waitForTimeout(550);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '阅读',
  );
  assert.match(await page.locator('#glassMessage').textContent(), /请开始做阅读/);

  await setClockOffset(page, 8400);
  await page.waitForTimeout(550);
  assert.match(await page.locator('#glassMessage').textContent(), /最后 5 分钟/);
  await screenshot(page, '11-sim-reminder.png');

  await setClockOffset(page, 8700);
  await page.waitForTimeout(800);
  const finished = await page.evaluate(() => ({
    state: document.getElementById('app').dataset.state,
    clock: document.getElementById('countdown').textContent,
    caption: document.getElementById('timerCaption').textContent,
    total: document.getElementById('totalTime').textContent,
    glass: document.getElementById('glassOverlay').classList.contains('show'),
  }));
  assert.equal(finished.state, 'finished');
  assert.equal(finished.clock, '11:20:00');
  assert.equal(finished.caption, '考试结束');
  assert.equal(finished.total, '00:00');
  assert.equal(finished.glass, false);
  await screenshot(page, '12-sim-finished.png');

  // CET-6 考场模拟（下午场）
  await page.locator('#examLevelCet6').click();
  await page.waitForTimeout(550);
  assert.equal(await page.locator('#countdown').textContent(), '14:55:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:30:00');
  assert.deepEqual(await page.locator('.chip-time').allTextContents(), [
    '14:55',
    '15:10',
    '15:40',
    '16:10',
    '16:15',
    '16:55',
  ]);
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(900);
  assert.match(await page.locator('#glassMessage').textContent(), /等待监考员发卷/);

  await setClockOffset(page, 300);
  await page.waitForTimeout(500);
  assert.match(await page.locator('#countdown').textContent(), /^15:00:/);

  await setClockOffset(page, 600);
  await page.waitForTimeout(500);
  assert.match(
    await page.locator('#glassMessage').textContent(),
    /收到试题，作文在最后一面/,
  );

  await setClockOffset(page, 900);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '写作',
  );

  await setClockOffset(page, 2700);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '听力',
  );

  await setClockOffset(page, 4500);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '收卡',
  );

  await setClockOffset(page, 4800);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('.module-chip.active .chip-name').textContent(),
    '阅读',
  );

  await setClockOffset(page, 8700);
  await page.waitForTimeout(500);
  assert.match(await page.locator('#glassMessage').textContent(), /最后 5 分钟/);

  await setClockOffset(page, 9000);
  await page.waitForTimeout(800);
  assert.equal(await page.locator('#countdown').textContent(), '17:25:00');
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'finished');
  await screenshot(page, '13-sim-cet6.png');

  // CET-6 普通考试模式：总 135 分钟，听力 30 分钟
  await page.locator('#simSwitch').click();
  await page.waitForTimeout(550);
  assert.equal(await page.locator('#totalTime').textContent(), '2:15:00');
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  assert.deepEqual(await page.locator('.chip-time').allTextContents(), [
    '30:00',
    '30:00',
    '05:00',
    '40:00',
    '30:00',
  ]);
  await page.locator('#examLevelCet4').click();
  await page.waitForTimeout(550);
  assert.equal(await page.locator('#totalTime').textContent(), '2:10:00');
  assert.deepEqual(await page.locator('.chip-time').allTextContents(), [
    '30:00',
    '25:00',
    '05:00',
    '40:00',
    '30:00',
  ]);

  // 以 CET-6 考场模拟状态验证持久化
  await page.locator('#examLevelCet6').click();
  await page.waitForTimeout(500);
  await page.locator('#simSwitch').click();
  await page.waitForTimeout(550);
  assert.equal(await page.locator('#countdown').textContent(), '14:55:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:30:00');

  // 设置持久化
  await openSettings(page);
  await setSwitch(page, '#shakeSwitch', false);
  await setSwitch(page, '#reddenSwitch', false);
  await setSwitch(page, '#soundSwitch', false);
  await page.locator('#minutes-translation').fill('7');
  await saveSettings(page);
  assert.equal(readSettingsFile().taskMinutes[3], 7);
  assert.deepEqual(pageErrors, []);
  await app.close();
  await new Promise((resolve) => setTimeout(resolve, 650));

  ({ app, page, pageErrors } = await launchApp());
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'exam');
  assert.equal(await page.locator('#countdown').textContent(), '14:55:00');
  assert.equal(await guideVisible(page), false, 'guides should stay dismissed');
  const persisted = readSettingsFile();
  assert.equal(persisted.examLevel, 'cet6');
  assert.equal(persisted.examSimulation, true);
  await openSettings(page);
  assert.equal(await page.locator('#minutes-translation').inputValue(), '7');
  assert.equal(await page.locator('#shakeSwitch').getAttribute('aria-checked'), 'false');
  assert.equal(await page.locator('#reddenSwitch').getAttribute('aria-checked'), 'false');
  assert.equal(await page.locator('#soundSwitch').getAttribute('aria-checked'), 'false');
  assert.equal(await page.locator('#topSwitch').getAttribute('aria-checked'), 'true');
  await page.locator('#settingsTabReading').click();
  assert.equal(await page.locator('#minutes-combined').inputValue(), '20');
  assert.equal(await page.locator('#midpointSwitch').getAttribute('aria-checked'), 'true');
  await page.locator('#settingsCloseBtn').click();
  await page.waitForTimeout(250);

  await page.locator('#modePractice').click();
  await page.waitForTimeout(500);
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '翻译',
    '写作',
    '听力',
    '阅读',
  ]);
  assert.equal(
    await page.locator('#totalTime').textContent(),
    '1:42:00',
    'practice total should follow saved module durations',
  );
  assert.deepEqual(pageErrors, []);

  await app.close();
  console.log('All UI checks passed.');
}

run().catch(async (error) => {
  console.error(error);
  try {
    currentApp?.process().kill();
  } catch {
    /* ignore */
  }
  process.exitCode = 1;
});