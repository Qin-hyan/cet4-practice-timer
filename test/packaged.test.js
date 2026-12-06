'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const exePath = process.env.CET4_TEST_EXE
  ? path.resolve(process.env.CET4_TEST_EXE)
  : path.resolve(rootDir, '..', '四级阅读计时器', 'CET4-Timer.exe');
const testDataDir = path.join(rootDir, '.packaged-test-data');

async function launch() {
  const app = await electron.launch({
    executablePath: exePath,
    env: { ...process.env, CET4_TIMER_USER_DATA: testDataDir },
  });
  const page = await app.firstWindow();
  await page.waitForSelector('#countdown');
  await page.waitForTimeout(400);
  return { app, page };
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
  console.log('packaged window', info);
  assert.equal(info.alwaysOnTop, true);
  assert.deepEqual({ w: info.contentBounds.width, h: info.contentBounds.height }, { w: 288, h: 288 });
  assert.equal(await page.locator('#countdown').textContent(), '30:00');
  assert.equal(await page.locator('.q-chip').count(), 5);
  assert.deepEqual(
    await page.locator('.q-name').allTextContents(),
    ['写作', '仔细阅读', '信息匹配', '翻译', '选词填空'],
  );

  await page.locator('#settingsBtn').click();
  await page.locator('#taskInput-0').fill('2');
  await page.locator('#taskInput-1').fill('3');
  await page.locator('#saveSettingsBtn').click();
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#countdown').textContent(), '02:00');
  assert.equal(await page.locator('.q-chip').count(), 5);
  assert.deepEqual(
    await page.locator('.q-time').allTextContents(),
    ['02:00', '03:00', '15:00', '25:00', '05:00'],
  );
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(__dirname, 'screenshots', '08-packaged.png'), omitBackground: true });
  await app.close();
  await new Promise((resolve) => setTimeout(resolve, 500));

  ({ app, page } = await launch());
  assert.equal(await page.locator('#countdown').textContent(), '02:00');
  assert.equal(await page.locator('.q-chip').count(), 5);
  await page.locator('#settingsBtn').click();
  await page.waitForTimeout(250);
  assert.deepEqual(
    await Promise.all([0, 1, 2, 3, 4].map((index) =>
      page.locator(`#taskInput-${index}`).inputValue())),
    ['2', '3', '15', '25', '5'],
  );
  await page.locator('#settingsCloseBtn').click();
  assert.equal(await page.locator('#pinBtn').getAttribute('aria-pressed'), 'true');
  await app.close();
  console.log('Packaged app checks passed.');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
