'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const testDataDir = path.join(rootDir, '.test-user-data');
const screenshotsDir = path.join(rootDir, 'test', 'screenshots');
const TASK_NAMES = ['写作', '仔细阅读', '信息匹配', '翻译', '选词填空'];

function secondsFromClock(clock) {
  const [minutes, seconds] = clock.split(':').map(Number);
  return minutes * 60 + seconds;
}

async function launchApp() {
  const app = await electron.launch({
    args: ['.'],
    cwd: rootDir,
    env: { ...process.env, CET4_TIMER_USER_DATA: testDataDir },
  });
  const page = await app.firstWindow();
  await page.waitForSelector('#countdown');
  await page.waitForTimeout(400);
  return { app, page };
}

async function windowState(app) {
  return app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    return {
      alwaysOnTop: win.isAlwaysOnTop(),
      contentBounds: win.getContentBounds(),
      title: win.getTitle(),
    };
  });
}

async function setTaskMinutes(page, minutes, { sound } = {}) {
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(220);
  for (let index = 0; index < minutes.length; index += 1) {
    await page.locator(`#taskInput-${index}`).fill(String(minutes[index]));
  }

  if (sound !== undefined) {
    const checked = (await page.locator('#soundSwitch').getAttribute('aria-checked')) === 'true';
    if (checked !== sound) await page.locator('#soundSwitch').click();
  }

  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(350);
}

async function chipTimes(page) {
  return page.locator('.q-time').allTextContents();
}

async function run() {
  fs.rmSync(testDataDir, { recursive: true, force: true });
  fs.mkdirSync(screenshotsDir, { recursive: true });

  let { app, page } = await launchApp();

  const initialWindow = await windowState(app);
  assert.equal(initialWindow.alwaysOnTop, true, 'window should be always on top by default');
  assert.deepEqual(
    { width: initialWindow.contentBounds.width, height: initialWindow.contentBounds.height },
    { width: 288, height: 288 },
    'window content area should be square',
  );
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  assert.equal(await page.locator('.q-chip').count(), 5);
  assert.deepEqual(await page.locator('.q-name').allTextContents(), TASK_NAMES);
  assert.deepEqual(await chipTimes(page), ['30:00', '10:00', '15:00', '25:00', '05:00']);
  assert.equal(await page.locator('#taskMeta').textContent(), '第 1 / 5 项');
  assert.equal(await page.locator('#totalTime').textContent(), '总剩余 1:25:00');
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'idle');
  assert.equal(await page.locator('#app').evaluate((node) => node.clientWidth), 272);
  assert.equal(await page.locator('#app').evaluate((node) => node.clientHeight), 272);
  await page.screenshot({
    path: path.join(screenshotsDir, '01-initial.png'),
    omitBackground: true,
  });

  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#taskInput-0').inputValue(), '30');
  assert.equal(await page.locator('#taskInput-1').inputValue(), '10');
  assert.equal(await page.locator('#taskInput-2').inputValue(), '15');
  assert.equal(await page.locator('#taskInput-3').inputValue(), '25');
  assert.equal(await page.locator('#taskInput-4').inputValue(), '5');
  const settingsPanelSize = await page.locator('#settingsPanel').evaluate((node) => ({
    scrollHeight: node.scrollHeight,
    clientHeight: node.clientHeight,
  }));
  assert.ok(
    settingsPanelSize.scrollHeight <= settingsPanelSize.clientHeight + 1,
    `settings panel should fit without scrolling: ${JSON.stringify(settingsPanelSize)}`,
  );
  await page.screenshot({
    path: path.join(screenshotsDir, '02-settings.png'),
    omitBackground: true,
  });
  await page.locator('#settingsCloseBtn').click();
  await page.waitForTimeout(250);

  await setTaskMinutes(page, [3, 2, 2, 2, 2], { sound: false });
  assert.equal(await page.locator('#countdown').textContent(), '03:00');
  assert.deepEqual(await chipTimes(page), ['03:00', '02:00', '02:00', '02:00', '02:00']);
  assert.match(await page.locator('#toast').textContent(), /设置已保存/);

  const settingsOnDisk = JSON.parse(
    fs.readFileSync(path.join(testDataDir, 'settings.json'), 'utf8'),
  );
  assert.deepEqual(settingsOnDisk, {
    taskMinutes: [3, 2, 2, 2, 2],
    alwaysOnTop: true,
    soundEnabled: false,
  });

  await page.waitForTimeout(1900);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(1250);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');
  assert.ok(secondsFromClock(await page.locator('#countdown').textContent()) <= 179);
  const runningTimes = await chipTimes(page);
  assert.ok(secondsFromClock(runningTimes[0]) < 180, 'writing should be counting down');
  assert.equal(secondsFromClock(runningTimes[1]), 120, 'reading should stay untouched');

  await page.screenshot({
    path: path.join(screenshotsDir, '03-running.png'),
    omitBackground: true,
  });

  await page.locator('#nextBtn').click();
  await page.waitForTimeout(1150);
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'paused');
  const chipTimesAfterSwitch = await chipTimes(page);
  assert.ok(secondsFromClock(chipTimesAfterSwitch[0]) < 180, 'writing keeps its own time');
  assert.ok(secondsFromClock(chipTimesAfterSwitch[1]) < 120, 'reading has its own time');
  assert.equal(secondsFromClock(chipTimesAfterSwitch[2]), 120, 'matching should be untouched');
  assert.equal(await page.locator('#taskMeta').textContent(), '第 2 / 5 项');
  assert.match(await page.locator('#timerCaption').textContent(), /仔细阅读 · 已暂停/);

  await page.screenshot({
    path: path.join(screenshotsDir, '04-paused.png'),
    omitBackground: true,
  });

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'paused');
  await page.locator('#settingsCloseBtn').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');

  await page.locator('#pinBtn').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#pinBtn').getAttribute('aria-pressed'), 'false');
  assert.equal((await windowState(app)).alwaysOnTop, false);
  await page.locator('#pinBtn').click();
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#pinBtn').getAttribute('aria-pressed'), 'true');
  assert.equal((await windowState(app)).alwaysOnTop, true);

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#countdown').textContent(), '03:00');
  assert.deepEqual(await chipTimes(page), ['03:00', '02:00', '02:00', '02:00', '02:00']);
  assert.equal(await page.locator('#taskMeta').textContent(), '第 1 / 5 项');
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'idle');

  await setTaskMinutes(page, [1, 2, 2, 2, 2], { sound: false });
  await page.waitForTimeout(1900);
  assert.equal(await page.locator('#countdown').textContent(), '01:00');
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const realNow = Date.now.bind(Date);
    Date.now = () => realNow() + 91000;
  });
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'finished');
  assert.equal(await page.locator('#countdown').textContent(), '00:00');
  assert.match(await page.locator('#timerCaption').textContent(), /写作 · 时间到/);
  assert.equal(await page.locator('#toggleBtn').getAttribute('aria-label'), '重新开始');
  assert.equal((await chipTimes(page))[0], '00:00');
  assert.equal((await chipTimes(page))[1], '02:00');
  assert.equal(await page.locator('#totalTime').textContent(), '总剩余 08:00');
  await page.screenshot({
    path: path.join(screenshotsDir, '05-finished.png'),
    omitBackground: true,
  });

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');
  assert.equal(await page.locator('#countdown').textContent(), '01:00');
  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(200);
  await page.locator('#resetBtn').click();
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'idle');

  await app.close();
  await new Promise((resolve) => setTimeout(resolve, 600));

  ({ app, page } = await launchApp());
  const restoredWindow = await windowState(app);
  assert.equal(restoredWindow.alwaysOnTop, true);
  assert.deepEqual(
    { width: restoredWindow.contentBounds.width, height: restoredWindow.contentBounds.height },
    { width: 288, height: 288 },
  );
  assert.equal(await page.locator('#countdown').textContent(), '01:00');
  assert.equal(await page.locator('.q-chip').count(), 5);
  assert.deepEqual(await chipTimes(page), ['01:00', '02:00', '02:00', '02:00', '02:00']);
  assert.equal(await page.locator('#app').getAttribute('data-state'), 'idle');

  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(250);
  assert.deepEqual(
    await Promise.all([0, 1, 2, 3, 4].map((index) =>
      page.locator(`#taskInput-${index}`).inputValue())),
    ['1', '2', '2', '2', '2'],
  );
  assert.equal(await page.locator('#topSwitch').getAttribute('aria-checked'), 'true');
  assert.equal(await page.locator('#soundSwitch').getAttribute('aria-checked'), 'false');
  await page.screenshot({
    path: path.join(screenshotsDir, '06-persisted-settings.png'),
    omitBackground: true,
  });
  await page.locator('#settingsCloseBtn').click();

  await setTaskMinutes(page, [180, 180, 180, 180, 180], { sound: false });
  await page.waitForTimeout(1900);
  assert.equal(await page.locator('#countdown').textContent(), '180:00');
  assert.equal(await page.locator('.q-chip').count(), 5);
  assert.equal(await page.locator('#app').evaluate((node) => node.scrollTop), 0);
  const layout = await page.evaluate(() => {
    const footer = document.querySelector('.controls').getBoundingClientRect();
    const header = document.querySelector('.titlebar').getBoundingClientRect();
    return { footerBottom: footer.bottom, headerTop: header.top, height: innerHeight };
  });
  assert.ok(layout.headerTop >= 8, 'title bar should not be clipped');
  assert.ok(layout.footerBottom <= layout.height - 8, 'footer should stay inside the card');
  const chipOverflow = await page.evaluate(() =>
    [...document.querySelectorAll('.q-chip')].some(
      (node) => node.scrollWidth > node.clientWidth + 1,
    ));
  assert.equal(chipOverflow, false, 'task chips should not overflow');
  await page.screenshot({
    path: path.join(screenshotsDir, '07-max-settings.png'),
    omitBackground: true,
  });

  await app.close();
  console.log('All UI checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
