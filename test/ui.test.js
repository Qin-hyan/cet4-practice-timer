'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const testDataDir = path.join(rootDir, '.test-user-data');
const screenshotsDir = path.join(rootDir, 'test', 'screenshots');
const PRACTICE_NAMES = ['写作', '听力', '收卡', '阅读', '翻译'];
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
  await page.waitForTimeout(450);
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
  await page.waitForTimeout(260);
}

async function saveSettings(page) {
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(420);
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

async function run() {
  fs.rmSync(testDataDir, { recursive: true, force: true });
  fs.mkdirSync(screenshotsDir, { recursive: true });

  let { app, page, pageErrors } = await launchApp();

  const initialWindow = await windowState(app);
  assert.equal(initialWindow.alwaysOnTop, true, 'window should stay on top');
  assert.deepEqual(
    {
      width: initialWindow.contentBounds.width,
      height: initialWindow.contentBounds.height,
    },
    { width: 376, height: 424 },
    'window content area should match the compact timer layout',
  );
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'practice');
  assert.equal(await page.locator('#countdown').textContent(), '00:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:10:00');
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    PRACTICE_NAMES,
  );
  assert.equal(await page.locator('.module-chip').count(), 5);
  await screenshot(page, '01-practice.png');

  await openSettings(page);
  assert.equal(await page.locator('#minutes-writing').inputValue(), '30');
  assert.equal(await page.locator('#minutes-listening').inputValue(), '25');
  assert.equal(await page.locator('#minutes-collect').inputValue(), '5');
  assert.equal(await page.locator('#minutes-reading').inputValue(), '40');
  assert.equal(await page.locator('#minutes-translation').inputValue(), '30');
  const settingsSize = await page.locator('#settingsPanel').evaluate((node) => ({
    scrollHeight: node.scrollHeight,
    clientHeight: node.clientHeight,
  }));
  assert.ok(
    settingsSize.scrollHeight <= settingsSize.clientHeight + 1,
    `practice settings should fit without scrolling: ${JSON.stringify(settingsSize)}`,
  );
  for (const selector of [
    '#topSwitch',
    '#soundSwitch',
    '#shakeSwitch',
    '#reddenSwitch',
  ]) {
    assert.equal(await page.locator(selector).getAttribute('aria-checked'), 'true');
  }
  await screenshot(page, '02-settings.png');

  await page.locator('#minutes-writing').fill('1');
  await page.locator('#minutes-listening').fill('2');
  await page.locator('#minutes-collect').fill('2');
  await page.locator('#minutes-reading').fill('2');
  await page.locator('#minutes-translation').fill('2');
  await saveSettings(page);
  assert.match(await page.locator('#toast').textContent(), /设置已保存/);
  assert.equal(await page.locator('#limitText').textContent(), '限时 01:00');
  assert.equal(
    await page.locator('#totalTime').textContent(),
    '09:00',
    'practice total should equal the sum of the timed modules',
  );

  let settingsOnDisk = readSettingsFile();
  assert.deepEqual(settingsOnDisk.taskMinutes, [1, 2, 2, 2, 2]);
  assert.equal(settingsOnDisk.mode, 'practice');

  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(1250);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');
  assert.equal(await page.locator('#countdown').textContent(), '00:01');
  const runningTotal = secondsFromClock(await page.locator('#totalTime').textContent());
  assert.ok(runningTotal < 540, 'total should count down while a module runs');
  await screenshot(page, '03-counting.png');

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  const pausedTotal = secondsFromClock(await page.locator('#totalTime').textContent());
  await page.waitForTimeout(900);
  assert.equal(
    secondsFromClock(await page.locator('#totalTime').textContent()),
    pausedTotal,
    'total should freeze while paused',
  );
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(1500);
  const resumedTotal = secondsFromClock(await page.locator('#totalTime').textContent());
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');
  assert.ok(
    resumedTotal < pausedTotal,
    'total should keep counting after resume instead of resetting',
  );

  // 最后 30%：数字变红 + 整块背景逐渐变红
  await setClockOffset(page, 45);
  await page.waitForTimeout(450);
  const urgent = await page.evaluate(() => {
    const app = document.getElementById('app');
    const clock = document.getElementById('countdown');
    return {
      urgent: app.classList.contains('is-urgent'),
      alert: Number(getComputedStyle(app).getPropertyValue('--alert')),
      clockColor: getComputedStyle(clock).color,
      overlayColor: getComputedStyle(document.querySelector('.urgency-layer')).backgroundColor,
    };
  });
  assert.equal(urgent.urgent, true);
  assert.ok(urgent.alert > 0.15, `background alert level ${urgent.alert}`);
  assert.notEqual(urgent.clockColor, 'rgb(33, 30, 26)');
  assert.equal(urgent.overlayColor, 'rgb(178, 58, 46)');
  await screenshot(page, '04-urgent.png');

  // 超时后持续间断抖动，暂停后停止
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
  assert.equal(moved, true, 'over-limit timer should shake the window');
  await screenshot(page, '05-over.png');

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(700);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'paused');
  const restoredPosition = await pagePosition(app);
  assert.ok(
    Math.abs(restoredPosition[0] - basePosition[0]) +
      Math.abs(restoredPosition[1] - basePosition[1]) <=
      2,
    `window should return to its position after pause: ${restoredPosition}`,
  );
  assert.ok(
    secondsFromClock(await page.locator('#totalTime').textContent()) > 0,
    'total should not reset after pause',
  );

  // 恢复默认 130 分钟后测试总剩余 30 分钟提醒
  await openSettings(page);
  await page.locator('#minutes-writing').fill('30');
  await page.locator('#minutes-listening').fill('25');
  await page.locator('#minutes-collect').fill('5');
  await page.locator('#minutes-reading').fill('40');
  await page.locator('#minutes-translation').fill('30');
  await saveSettings(page);
  assert.equal(await page.locator('#totalTime').textContent(), '2:10:00');
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 100 * 60);
  await page.waitForTimeout(550);
  const warning = await page.evaluate(() => ({
    visible: document.getElementById('warningBanner').classList.contains('show'),
    text: document.getElementById('warningBanner').textContent.trim(),
    total: document.getElementById('totalTime').textContent,
    label: document.getElementById('totalLabel').textContent,
  }));
  assert.equal(warning.visible, true);
  assert.match(warning.text, /考试还剩 30 分钟/);
  assert.ok(secondsFromClock(warning.total) <= 30 * 60);
  assert.ok(secondsFromClock(warning.total) >= 29 * 60);
  assert.equal(warning.label, '考试剩余');
  await screenshot(page, '06-warning.png');
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);

  // 第 5 个模块拖到第 1 位：其余模块依次后移
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);
  const translationChip = page.locator('.module-chip[data-id="translation"]');
  const barBox = await page.locator('.module-bar').boundingBox();
  const chipBox = await translationChip.boundingBox();
  await page.mouse.move(
    chipBox.x + chipBox.width / 2,
    chipBox.y + chipBox.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(barBox.x + 4, chipBox.y + chipBox.height / 2, {
    steps: 18,
  });
  await page.waitForTimeout(220);
  assert.equal(await page.locator('.drag-ghost').count(), 1, 'dragged tile should float with the cursor');
  await page.screenshot({
    path: path.join(screenshotsDir, '07-dragging.png'),
    omitBackground: true,
  });
  await page.mouse.up();
  await page.waitForTimeout(450);
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '翻译',
    '写作',
    '听力',
    '收卡',
    '阅读',
  ]);
  assert.equal(await page.locator('.drag-ghost').count(), 0);
  const reordered = readSettingsFile();
  assert.deepEqual(reordered.practiceOrder, [
    'translation',
    'writing',
    'listening',
    'collect',
    'reading',
  ]);

  // 总计时开关
  await page.locator('#totalSwitch').click();
  await page.waitForTimeout(350);
  assert.equal(
    await page.locator('#totalRow').evaluate((node) => node.classList.contains('hidden')),
    true,
  );
  await page.locator('#totalSwitch').click();
  await page.waitForTimeout(350);

  // 阅读精练
  await page.locator('#modeReading').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'reading');
  assert.equal(await page.locator('#countdown').textContent(), '00:00');
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');
  assert.equal(await page.locator('#totalLabel').textContent(), '阅读剩余');
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    READING_NAMES,
  );
  await screenshot(page, '08-reading.png');

  // 10 分钟换篇提醒 + 跳转单篇设置
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 10 * 60 + 5);
  await page.waitForTimeout(600);
  assert.equal(
    await page.locator('#midpointNotice').evaluate((node) => node.classList.contains('show')),
    true,
  );
  assert.match(await page.locator('#midpointText').textContent(), /10:00/);
  assert.match(await page.locator('#midpointText').textContent(), /20:00/);
  assert.equal(
    await page.locator('#warningBanner').evaluate((node) => node.classList.contains('show')),
    false,
    'reading mode should not show the 30-minute exam warning',
  );
  await screenshot(page, '09-midpoint.png');

  await page.locator('#midpointSettings').click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#settingsPanel').evaluate((node) => node.classList.contains('open')), true);
  assert.equal(
    await page.locator('#readingSettings').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  assert.equal(await page.locator('#readModeSplit').evaluate((node) => node.classList.contains('active')), true);
  assert.equal(await page.locator('#minutes-single1').inputValue(), '10');
  assert.equal(await page.locator('#minutes-single2').inputValue(), '10');
  assert.equal(await page.locator('#readingTaskSettings input').count(), 4);
  await page.locator('#settingsCloseBtn').click();
  await page.waitForTimeout(350);

  // 关闭换篇提醒后，10 分钟不再弹窗
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 10 * 60 + 5);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('#midpointNotice').evaluate((node) => node.classList.contains('show')),
    true,
  );
  await page.locator('#midpointSwitchQuick').click();
  await page.waitForTimeout(350);
  assert.equal(readSettingsFile().readingMidpointEnabled, false);
  await page.locator('#midpointOk').click();
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);
  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 10 * 60 + 5);
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator('#midpointNotice').evaluate((node) => node.classList.contains('show')),
    false,
    'disabled midpoint reminder should not show',
  );
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);

  // 阅读设置：合并/单篇切换
  await openSettings(page);
  assert.equal(
    await page.locator('#readingSettings').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  assert.equal(await page.locator('#minutes-combined').inputValue(), '20');
  assert.equal(await page.locator('#readingTaskSettings input').count(), 3);
  await page.locator('#readModeSplit').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#readingTaskSettings input').count(), 4);
  assert.equal(await page.locator('#minutes-single1').inputValue(), '10');
  assert.equal(await page.locator('#minutes-single2').inputValue(), '10');
  await page.locator('#readModeCombined').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#readingTaskSettings input').count(), 3);

  // 50 分钟：普通超时长确认弹窗
  await page.locator('#minutes-combined').fill('30');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(300);
  assert.equal(
    await page.locator('#readingWarningModal').evaluate((node) => node.classList.contains('show')),
    true,
  );
  assert.equal(await page.locator('#readingWarningTitle').textContent(), '阅读时长超出 40 分钟');
  const normalText = await page.locator('#readingWarningText').textContent();
  assert.match(normalText, /50 min/);
  assert.match(normalText, /偷走翻译/);
  assert.equal(
    await page.locator('#readingWarningCheckRow').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  assert.equal(await page.locator('#readingWarningConfirm').textContent(), '是，保存');
  assert.equal(
    await page.locator('#readingWarningText .danger-num').first().evaluate((node) => getComputedStyle(node).color),
    'rgb(178, 58, 46)',
    'overrun numbers should be red',
  );
  await screenshot(page, '10-overrun-modal.png');

  await page.locator('#readingWarningCancel').click();
  await page.waitForTimeout(200);
  assert.equal(
    await page.locator('#settingsPanel').evaluate((node) => node.classList.contains('open')),
    true,
  );
  assert.equal(await page.locator('#minutes-combined').inputValue(), '30');

  // 勾选“不再提醒”后保存
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(300);
  await page.locator('#readingWarningCheck').check();
  await page.locator('#readingWarningConfirm').click();
  await page.waitForTimeout(500);
  settingsOnDisk = readSettingsFile();
  assert.equal(settingsOnDisk.readingMinutes.combined, 30);
  assert.equal(settingsOnDisk.readingOverWarningSuppressed, true);
  assert.equal(await page.locator('#totalTime').textContent(), '50:00');

  // 设置界面底部显示超时长信息
  await openSettings(page);
  const summaryText = await page.locator('#readingSummary').textContent();
  assert.match(summaryText, /50/);
  assert.match(summaryText, /不再弹窗/);
  assert.equal(
    await page.locator('#restoreReadingWarning').evaluate((node) => node.classList.contains('hidden')),
    false,
  );
  const readingSettingsSize = await page.locator('#settingsPanel').evaluate((node) => ({
    scrollHeight: node.scrollHeight,
    clientHeight: node.clientHeight,
  }));
  assert.ok(
    readingSettingsSize.scrollHeight <= readingSettingsSize.clientHeight + 1,
    `reading settings should fit without scrolling: ${JSON.stringify(readingSettingsSize)}`,
  );
  await screenshot(page, '11-reading-settings.png');

  // 60 分钟：强制弹窗
  await page.locator('#minutes-combined').fill('40');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#readingWarningTitle').textContent(), '阅读时长过长');
  const forcedText = await page.locator('#readingWarningText').textContent();
  assert.match(forcedText, /60 min/);
  assert.match(forcedText, /翻译只剩 10 min/);
  assert.equal(
    await page.locator('#readingWarningCheckRow').evaluate((node) => node.classList.contains('hidden')),
    true,
  );
  assert.equal(await page.locator('#readingWarningConfirm').textContent(), '我就要这么久');
  await page.locator('#readingWarningCancel').click();
  await page.waitForTimeout(200);

  // 恢复提醒并回到默认 40 分钟
  await page.locator('#restoreReadingWarning').click();
  await page.locator('#midpointSwitch').click();
  await page.locator('#minutes-combined').fill('20');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(500);
  settingsOnDisk = readSettingsFile();
  assert.equal(settingsOnDisk.readingMinutes.combined, 20);
  assert.equal(settingsOnDisk.readingOverWarningSuppressed, false);
  assert.equal(settingsOnDisk.readingMidpointEnabled, true);
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');

  // 分单篇模式：主界面多一项
  await openSettings(page);
  await page.locator('#readModeSplit').click();
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(500);
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '仔细1',
    '仔细2',
    '长篇',
    '选词',
  ]);
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');
  await openSettings(page);
  await page.locator('#readModeCombined').click();
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(500);
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    READING_NAMES,
  );

  // 考试模式
  await page.locator('#modeExam').click();
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'exam');
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    EXAM_NAMES,
  );
  assert.equal(await page.locator('#totalTime').textContent(), '2:10:00');
  await screenshot(page, '12-exam.png');

  await setClockOffset(page, 0);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await setClockOffset(page, 30 * 60 + 3);
  await page.waitForTimeout(500);
  assert.match(await page.locator('#timerCaption').textContent(), /第 2\/5 部分 · 听力/);
  assert.equal(await page.locator('.module-chip.active .chip-name').textContent(), '听力');
  assert.ok(
    secondsFromClock(await page.locator('#totalTime').textContent()) < 100 * 60,
  );

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(200);
  const examPausedTotal = await page.locator('#totalTime').textContent();
  await page.waitForTimeout(800);
  assert.equal(await page.locator('#totalTime').textContent(), examPausedTotal);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(500);

  await setClockOffset(page, 140 * 60);
  await page.waitForTimeout(800);
  const finished = await page.evaluate(() => ({
    state: document.getElementById('app').dataset.state,
    caption: document.getElementById('timerCaption').textContent,
    total: document.getElementById('totalTime').textContent,
    countdown: document.getElementById('countdown').textContent,
    banner: document.getElementById('warningBanner').classList.contains('show'),
  }));
  assert.equal(finished.state, 'finished');
  assert.equal(finished.caption, '考试结束');
  assert.equal(finished.total, '00:00');
  assert.equal(finished.countdown, '00:00');
  assert.equal(finished.banner, false);
  await screenshot(page, '13-finished.png');

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');
  assert.equal(await page.locator('.module-chip.active .chip-name').textContent(), '写作');
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(200);

  // 设置持久化
  await openSettings(page);
  await setSwitch(page, '#shakeSwitch', false);
  await setSwitch(page, '#reddenSwitch', false);
  await setSwitch(page, '#soundSwitch', false);
  await page.locator('#minutes-translation').fill('7');
  await saveSettings(page);
  settingsOnDisk = readSettingsFile();
  assert.equal(settingsOnDisk.taskMinutes[4], 7);
  assert.equal(settingsOnDisk.readingMinutes.combined, 20);
  assert.equal(settingsOnDisk.readingOverWarningSuppressed, false);
  assert.equal(settingsOnDisk.readingMidpointEnabled, true);
  assert.deepEqual(pageErrors, []);
  await app.close();
  await new Promise((resolve) => setTimeout(resolve, 650));

  ({ app, page, pageErrors } = await launchApp());
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'exam');
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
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
  await page.waitForTimeout(450);
  assert.deepEqual(await page.locator('.chip-name').allTextContents(), [
    '翻译',
    '写作',
    '听力',
    '收卡',
    '阅读',
  ]);
  assert.equal(
    await page.locator('#totalTime').textContent(),
    '1:47:00',
    'practice total should follow the saved per-module durations',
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