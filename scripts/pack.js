'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { packager } = require('@electron/packager');

const rootDir = path.resolve(__dirname, '..');
const releaseDir = process.env.CET4_OUT_DIR
  ? path.resolve(process.env.CET4_OUT_DIR)
  : path.join(rootDir, 'release');
const iconPath = path.join(rootDir, 'assets', 'icon.ico');
const electronZipDir = process.env.CET4_ELECTRON_ZIP_DIR
  ? path.resolve(process.env.CET4_ELECTRON_ZIP_DIR)
  : undefined;
const packageJson = require(path.join(rootDir, 'package.json'));

async function main() {
  if (!fs.existsSync(iconPath)) {
    throw new Error('assets/icon.ico is missing. Run "npm run icons" first.');
  }

  const outputPaths = await packager({
    dir: rootDir,
    name: 'CET-4-6练习计时器',
    executableName: 'CET46-Practice-Timer',
    appVersion: packageJson.version,
    platform: 'win32',
    arch: 'x64',
    out: releaseDir,
    overwrite: true,
    asar: true,
    prune: true,
    icon: iconPath,
    electronZipDir,
    appCopyright: 'Copyright (c) 2026',
    ignore: [
      /^\/release(\/|$)/,
      /^\/test(\/|$)/,
      /^\/scripts(\/|$)/,
      /^\/assets\/icon\.svg$/,
      /^\/\.[^/]+(\/|$)/,
    ],
    win32metadata: {
      CompanyName: 'CET-4/6 Practice Timer',
      FileDescription: 'CET-4/6练习计时器',
      ProductName: 'CET-4/6练习计时器',
      InternalName: 'CET46-Practice-Timer',
      OriginalFilename: 'CET46-Practice-Timer.exe',
      'requested-execution-level': 'asInvoker',
    },
  });

  console.log(`\nPackaged app:\n${outputPaths.join('\n')}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
