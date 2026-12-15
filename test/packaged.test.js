'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const exePath = process.env.CET4_TEST_EXE
  ? path.resolve(process.env.CET4_TEST_EXE)
  : path.resolve(
      rootDir,
      '..',
      'CET-4-6练习计时器',
      'CET46-Practice-Timer.exe',
    );
const testDataDir = path.join(rootDir, '.packaged-test-data');

let currentApp = null;

function launchEnv() {
  const env = { ...process.env, CET4_TIMER_USER_DATA: testDataDir };
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

async function launch() {
  const app = await electron.launch({
    executablePath: exePath,
    env: launchEnv(),
  });
  currentApp = app;
  const page = await app.firstWindow();
  await page.waitForSelector('#countdown');
  await page.waitForTimeout(900);
  return { app, page };
}

async function skipGuide(page) {
  if (
    await page
      .locator('#guideOverlay')
      .evaluate((node) => node.classList.contains('show'))
  ) {
    await page.locator('#guideSkip').click();
    await page.waitForTimeout(450);
  }
}

(async () => {
  fs.rmSync(testDataDir, { recursive: true, force: true });
  let { app, page } = await launch();

  const info = await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    return {
      title: win.getTitle(),
      contentBounds: win.getContentBounds(),
      alwaysOnTop: win.isAlwaysOnTop(),
    };
  });
  assert.equal(info.alwaysOnTop, true);
  assert.equal(info.title, 'CET-4/6练习计时器');
  assert.deepEqual(
    { width: info.contentBounds.width, height: info.contentBounds.height },
    { width: 376, height: 424 },
  );
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'practice');
  assert.equal(await page.locator('#countdown').textContent(), '00:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:05:00');
  assert.equal(await page.locator('.module-chip').count(), 4);
  await skipGuide(page);

  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(300);
  await page.locator('#minutes-writing').fill('2');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#limitText').textContent(), '限时 02:00');
  await page.screenshot({
    path: path.join(__dirname, 'screenshots', '13-packaged.png'),
    omitBackground: true,
  });

  await page.locator('#modeExam').click();
  await page.waitForTimeout(600);
  await skipGuide(page);
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    ['写作', '听力', '收卡', '阅读', '翻译'],
  );

  await page.locator('#simSwitch').click();
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#countdown').textContent(), '08:55:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:25:00');

  await page.locator('#examLevelCet6').click();
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#countdown').textContent(), '14:55:00');
  assert.equal(await page.locator('#totalTime').textContent(), '2:30:00');

  await page.locator('#modeReading').click();
  await page.waitForTimeout(600);
  await skipGuide(page);
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');
  assert.deepEqual(
    await page.locator('.chip-name').allTextContents(),
    ['仔细', '长篇', '选词'],
  );

  await app.close();
  await new Promise((resolve) => setTimeout(resolve, 650));

  ({ app, page } = await launch());
  assert.equal(await page.locator('#app').getAttribute('data-mode'), 'reading');
  assert.equal(await page.locator('#totalTime').textContent(), '40:00');
  await page.locator('#modePractice').click();
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#limitText').textContent(), '限时 02:00');
  assert.equal(await page.locator('#pinBtn').getAttribute('aria-pressed'), 'true');

  await app.close();
  console.log('Packaged app checks passed.');
})().catch(async (error) => {
  console.error(error);
  try {
    currentApp?.process().kill();
  } catch {
    /* ignore */
  }
  process.exitCode = 1;
});