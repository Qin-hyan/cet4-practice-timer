'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const testDataDir = path.join(rootDir, '.alarm-test-data');

const env = { ...process.env, CET4_TIMER_USER_DATA: testDataDir };
delete env.ELECTRON_RUN_AS_NODE;

let app = null;

(async () => {
  fs.rmSync(testDataDir, { recursive: true, force: true });
  app = await electron.launch({ args: ['.'], cwd: rootDir, env });
  const page = await app.firstWindow();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.waitForSelector('#countdown');
  await page.waitForTimeout(900);
  if (
    await page
      .locator('#guideOverlay')
      .evaluate((node) => node.classList.contains('show'))
  ) {
    await page.locator('#guideSkip').click();
    await page.waitForTimeout(450);
  }

  await page.evaluate(() => {
    window.__oscillatorCount = 0;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function patchedCreateOscillator(...args) {
      window.__oscillatorCount += 1;
      return original.apply(this, args);
    };
  });

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const realNow = Date.now.bind(Date);
    Date.now = () => realNow() + 31 * 60 * 1000;
  });
  await page.waitForTimeout(700);

  assert.equal(await page.locator('#app').getAttribute('data-state'), 'running');
  assert.equal(
    await page.locator('#app').evaluate((node) => node.classList.contains('is-over')),
    true,
  );
  const oscillators = await page.evaluate(() => window.__oscillatorCount);
  assert.ok(oscillators >= 1, `expected a deadline chime, got ${oscillators}`);
  await page.waitForTimeout(4200);
  const afterShake = await page.evaluate(() => window.__oscillatorCount);
  assert.equal(
    afterShake,
    oscillators,
    'deadline chime must not repeat while the window keeps shaking',
  );
  assert.deepEqual(pageErrors, []);

  await page.locator('#toggleBtn').click();
  await page.waitForTimeout(300);
  await app.close();
  fs.rmSync(testDataDir, { recursive: true, force: true });
  console.log('Alarm path checks passed with', oscillators, 'oscillators.');
})().catch(async (error) => {
  console.error(error);
  try {
    app?.process().kill();
  } catch {
    /* ignore */
  }
  process.exitCode = 1;
});