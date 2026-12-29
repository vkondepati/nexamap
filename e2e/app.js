// Drives the desktop and web apps through the same interface.
const fs = require('node:fs');
const path = require('node:path');
const { test: base, expect, _electron } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');

async function openDesktop(dir) {
  const env = { ...process.env, OPENAI_API_KEY: '' };
  delete env.ELECTRON_RUN_AS_NODE;
  // Its own profile, so a NexaMap that is already running is not disturbed.
  const args = [`--user-data-dir=${path.join(dir, 'profile')}`];
  if (process.platform === 'linux' && process.env.CI) args.push('--no-sandbox');
  const installed = process.env.NEXAMAP_EXECUTABLE;
  if (!installed) args.push(path.join(ROOT, 'electron-app'));
  const electronApp = await _electron.launch({
    executablePath: installed || require(path.join(ROOT, 'electron-app/node_modules/electron')),
    args,
    env,
  });
  const page = await electronApp.firstWindow();

  const answerOpen = (filePath) => electronApp.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [chosen] });
  }, filePath);
  // `save` runs the action and resolves to the file the user chose.
  const save = async (name, action, timeout = 10000) => {
    const filePath = path.join(dir, name);
    await electronApp.evaluate(({ dialog }, chosen) => {
      dialog.showSaveDialog = async (...params) => {
        dialog.lastSaveOptions = params[params.length - 1];
        return { canceled: false, filePath: chosen };
      };
    }, filePath);
    await action();
    await expect.poll(() => fs.existsSync(filePath), { timeout }).toBe(true);
    const options = await electronApp.evaluate(({ dialog }) => dialog.lastSaveOptions);
    return { filePath, suggestedName: path.basename(options.defaultPath) };
  };

  return {
    page,
    chooseFiles: async (files, action) => { await answerOpen(files[0]); await action(); },
    save,
    // Clicks the real entry in the application menu.
    projectMenu: (label) => electronApp.evaluate(({ Menu }, wanted) => {
      const file = Menu.getApplicationMenu().items.find((item) => item.label === 'File');
      file.submenu.items.find((item) => item.label === wanted).click();
    }, label),
    // Saving edits overwrites the file that was opened.
    saveEdits: async (action, openedFile) => {
      const before = fs.readFileSync(openedFile, 'utf8');
      await action();
      await expect.poll(() => fs.readFileSync(openedFile, 'utf8')).not.toBe(before);
      return openedFile;
    },
    print: async (action) => {
      // Machines without a graphics card can take much longer to draw the PDF.
      const started = Date.now();
      const { filePath } = await save('map.pdf', action, 90000);
      console.log(`PDF saved in ${((Date.now() - started) / 1000).toFixed(1)} s`);
      await expect.poll(() => fs.statSync(filePath).size).toBeGreaterThan(5000);
      expect(fs.readFileSync(filePath).subarray(0, 5).toString()).toBe('%PDF-');
    },
    close: () => electronApp.close(),
  };
}

const WEB_PROJECT_ACTIONS = {
  'Open Project': 'open-project', 'Save Project': 'save-project', 'Close Project': 'close-project',
};

async function openWeb(dir, page) {
  await page.addInitScript(() => { window.print = () => { window.printCalls = (window.printCalls || 0) + 1; }; });
  await page.goto('/web-app/');
  const save = async (name, action) => {
    const [download] = await Promise.all([page.waitForEvent('download'), action()]);
    const filePath = path.join(dir, name);
    await download.saveAs(filePath);
    return { filePath, suggestedName: download.suggestedFilename() };
  };
  return {
    page,
    chooseFiles: async (files, action) => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), action()]);
      await chooser.setFiles(chooser.isMultiple() ? files : files[0]);
    },
    save,
    projectMenu: async (label) => {
      await page.click('#btn-project');
      await page.click(`[data-project-action="${WEB_PROJECT_ACTIONS[label]}"]`);
    },
    saveEdits: async (action) => (await save('edited.geojson', action)).filePath,
    print: async (action) => {
      await action();
      await expect.poll(() => page.evaluate(() => window.printCalls || 0)).toBe(1);
    },
    close: async () => {},
  };
}

const test = base.extend({
  target: ['desktop', { option: true }],
  app: async ({ target, playwright, contextOptions, baseURL, viewport }, use, testInfo) => {
    const dir = testInfo.outputPath('files');
    fs.mkdirSync(dir, { recursive: true });
    fs.cpSync(path.join(ROOT, 'samples'), dir, { recursive: true });
    let browser = null;
    let app;
    if (target === 'desktop') {
      app = await openDesktop(dir);
    } else {
      // Not the built-in browser fixture: desktop runs would need Chromium too.
      browser = await playwright.chromium.launch();
      const context = await browser.newContext({ ...contextOptions, baseURL, viewport, acceptDownloads: true });
      app = await openWeb(dir, await context.newPage());
    }
    app.sample = (name) => path.join(dir, name);
    app.messages = [];
    app.page.on('dialog', async (dialog) => {
      app.messages.push(dialog.message());
      await dialog.accept();
    });
    const errors = [];
    app.page.on('pageerror', (err) => errors.push(err.stack.slice(0, 1500)));
    // The page also has elements with the ids "map" and "layers", which are
    // globals until the app's own variables exist.
    await app.page.waitForFunction(() => Array.isArray(layers) && map && typeof map.getCenter === 'function');

    app.menu = async (button, item) => {
      await app.page.click(button);
      await app.page.click(item);
    };
    app.openFile = async (...names) => {
      const count = await app.page.evaluate(() => layers.length);
      await app.menu('#btn-connect', '[data-conn="file"]');
      await app.chooseFiles(names.map(app.sample), () => app.page.click('#dialog-file-browse'));
      await expect(app.page.locator('#dialog-file-path')).not.toHaveValue('');
      await app.page.click('#dialog-file-ok');
      await expect.poll(() => app.page.evaluate(() => layers.length)).toBe(count + 1);
    };
    await use(app);
    await app.close();
    if (browser) await browser.close();
    expect(errors, 'uncaught errors in the page').toEqual([]);
  },
});

module.exports = { test, expect };
