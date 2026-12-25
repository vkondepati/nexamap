const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { createPathGrants } = require('./path-grants');

const RENDERER_INDEX = path.join(__dirname, 'renderer', 'index.html');
const RENDERER_URL = pathToFileURL(RENDERER_INDEX).href;
const pathGrants = createPathGrants();

let mainWindow = null;
let pendingProjectPath = null;

function loadDotEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return;
    const text = fs.readFileSync(filePath, 'utf8');
    text.split(/\r?\n/).forEach((line) => {
      const trimmed = String(line || '').trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!match) return;
      const key = match[1];
      if (Object.prototype.hasOwnProperty.call(process.env, key) && process.env[key] !== undefined) return;
      let value = match[2] || '';
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      process.env[key] = value.replace(/\\n/g, '\n');
    });
  } catch (err) {
    console.warn(`Failed loading env file ${filePath}: ${err.message}`);
  }
}

function loadEnvironmentFiles() {
  const hereEnv = path.join(__dirname, '.env');
  const parentEnv = path.join(__dirname, '..', '.env');
  loadDotEnvFile(parentEnv);
  loadDotEnvFile(hereEnv);
}

loadEnvironmentFiles();

function getProjectPathFromArgv(argv = []) {
  const candidate = argv.find((arg) => typeof arg === 'string' && /\.prj$/i.test(arg) && fs.existsSync(arg));
  return candidate || null;
}

function notifyProjectOpen(projectPath) {
  if (!projectPath) return;
  // Opened by the user from the OS shell or command line.
  pathGrants.grantFile(projectPath);
  if (mainWindow && mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send('project:openPath', { path: projectPath });
    return;
  }
  pendingProjectPath = projectPath;
}

function sendMenuAction(action) {
  if (!action) return;
  if (mainWindow && mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send('menu:action', { action });
  }
}

function setupApplicationMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideothers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Open Project', accelerator: 'CmdOrCtrl+O', click: () => sendMenuAction('open-project') },
        { label: 'Create Project', accelerator: 'CmdOrCtrl+N', click: () => sendMenuAction('create-project') },
        { label: 'Close Project', accelerator: 'CmdOrCtrl+W', click: () => sendMenuAction('close-project') },
        { type: 'separator' },
        { label: 'Save Project', accelerator: 'CmdOrCtrl+S', click: () => sendMenuAction('save-project') },
        { label: 'Save Project As', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendMenuAction('save-project-as') },
        { type: 'separator' },
        ...(isMac ? [{ role: 'close' }] : [{ role: 'quit' }]),
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac
          ? [
              { role: 'pasteAndMatchStyle' },
              { role: 'delete' },
              { role: 'selectAll' },
            ]
          : [
              { role: 'delete' },
              { type: 'separator' },
              { role: 'selectAll' },
            ]),
      ],
    },
    {
      label: 'View',
      submenu: [
        ...(app.isPackaged ? [] : [
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
        ]),
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [{ type: 'separator' }, { role: 'front' }] : [{ role: 'close' }]),
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'NexaMap',
          enabled: false,
        },
      ],
    },
  ];
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  const { webContents } = mainWindow;
  // The app is a single local page: never navigate away from it (for example
  // when a file is dropped on the window or a link in a popup is clicked).
  webContents.on('will-navigate', (event, url) => {
    if (url !== webContents.getURL()) event.preventDefault();
  });
  webContents.on('will-attach-webview', (event) => event.preventDefault());
  webContents.setWindowOpenHandler(({ url }) => {
    // The attribute table print view writes into a blank child window.
    if (!url || url === 'about:blank') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
        },
      };
    }
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.loadFile(RENDERER_INDEX);
  mainWindow.webContents.on('did-finish-load', () => {
    if (pendingProjectPath) {
      mainWindow.webContents.send('project:openPath', { path: pendingProjectPath });
      pendingProjectPath = null;
    }
  });
}

function trimText(input, maxLength = 1200) {
  const normalized = String(input || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength)}...`;
}

function extractResponseText(payload) {
  if (!payload || typeof payload !== 'object') return '';
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) return payload.output_text.trim();
  if (!Array.isArray(payload.output)) return '';
  const out = [];
  payload.output.forEach((item) => {
    if (!item || !Array.isArray(item.content)) return;
    item.content.forEach((part) => {
      if (!part || typeof part !== 'object') return;
      if (typeof part.text === 'string' && part.text.trim()) out.push(part.text.trim());
      if (typeof part.output_text === 'string' && part.output_text.trim()) out.push(part.output_text.trim());
    });
  });
  return out.join('\n').trim();
}

async function callOpenAIMapAssistant(question, mapContext) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { ok: false, error: 'OPENAI_API_KEY is not configured in environment variables.' };
  const model = /^[a-zA-Z0-9._:-]{1,80}$/.test(process.env.OPENAI_MODEL || '')
    ? process.env.OPENAI_MODEL
    : 'gpt-4o-mini';
  const sanitizedQuestion = trimText(question, 1500);
  const contextString = trimText(JSON.stringify(mapContext || {}, null, 2), 24000);
  const systemPrompt = [
    'You are a GIS assistant for a desktop map application.',
    'Answer only from provided map context and user question.',
    'If context is insufficient, clearly say what is missing.',
    'Do not claim access to files, network, or external tools.',
    'Keep answers concise and practical.',
  ].join(' ');
  const userPrompt = `User question:\n${sanitizedQuestion}\n\nMap context JSON:\n${contextString}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        input: [
          { role: 'system', content: [{ type: 'input_text', text: systemPrompt }] },
          { role: 'user', content: [{ type: 'input_text', text: userPrompt }] },
        ],
        temperature: 0.2,
        max_output_tokens: 650,
      }),
      signal: controller.signal,
    });
    const payload = await response.json();
    if (!response.ok) {
      const errMsg = payload && payload.error && payload.error.message
        ? payload.error.message
        : `OpenAI request failed with status ${response.status}`;
      return { ok: false, error: errMsg };
    }
    const text = extractResponseText(payload);
    if (!text) return { ok: false, error: 'Assistant returned an empty response.' };
    return { ok: true, answer: text };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { ok: false, error: 'Assistant request timed out. Please try again.' };
    }
    return { ok: false, error: err && err.message ? err.message : 'Assistant request failed.' };
  } finally {
    clearTimeout(timeoutId);
  }
}

function isTrustedSender(event) {
  const frame = event && event.senderFrame;
  if (!frame || frame.parent) return false;
  return String(frame.url || '').split(/[?#]/)[0] === RENDERER_URL;
}

// Every IPC handler only answers the app's own top-level page.
function handleTrusted(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) {
      return { ok: false, canceled: true, error: 'Request rejected: untrusted sender.' };
    }
    return handler(event, ...(args.length ? args : [{}]));
  });
}

// Paths the renderer did not get from a dialog in this session need an
// explicit, native confirmation that page content cannot fake.
async function confirmPathAccess(event, targetPath, action) {
  const resolved = pathGrants.normalize(targetPath);
  if (!resolved) return null;
  if (pathGrants.isGranted(resolved)) return resolved;
  const win = BrowserWindow.fromWebContents(event.sender);
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    buttons: ['Cancel', 'Allow'],
    defaultId: 0,
    cancelId: 0,
    title: 'Allow file access',
    message: `Allow NexaMap to ${action} this file?`,
    detail: resolved,
  });
  if (response !== 1) return null;
  pathGrants.grantFile(resolved);
  return resolved;
}

function hasExtension(filePath, extensions) {
  return extensions.includes(path.extname(String(filePath || '')).toLowerCase());
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (event, argv) => {
    const projectPath = getProjectPathFromArgv(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    if (projectPath) notifyProjectOpen(projectPath);
  });
}

app.whenReady().then(() => {
  pendingProjectPath = getProjectPathFromArgv(process.argv);
  setupApplicationMenu();
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  if (/\.prj$/i.test(filePath) && fs.existsSync(filePath)) {
    notifyProjectOpen(filePath);
  }
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

handleTrusted('dialog:openFile', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'GeoJSON', extensions: ['geojson', 'json'] },
      { name: 'Shapefile', extensions: ['zip', 'shp'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (canceled || !filePaths || filePaths.length === 0) return { canceled: true };
  const targetPath = filePaths[0];
  pathGrants.grantFile(targetPath);
  const extension = path.extname(targetPath).toLowerCase();
  const isTextFile = ['.geojson', '.json', '.prj', '.cpg', '.txt', '.xml'].includes(extension);
  const content = isTextFile
    ? fs.readFileSync(targetPath, 'utf8')
    : fs.readFileSync(targetPath).toString('base64');
  const response = {
    canceled: false,
    path: targetPath,
    content,
    extension,
    encoding: isTextFile ? 'utf8' : 'base64',
  };
  if (extension === '.shp') {
    const parsed = path.parse(targetPath);
    const relatedFiles = {};
    ['.dbf', '.prj', '.cpg', '.shx'].forEach((sidecarExt) => {
      const sidecarPath = path.join(parsed.dir, `${parsed.name}${sidecarExt}`);
      if (!fs.existsSync(sidecarPath)) return;
      const sidecarIsText = ['.prj', '.cpg'].includes(sidecarExt);
      relatedFiles[sidecarExt.slice(1)] = {
        path: sidecarPath,
        encoding: sidecarIsText ? 'utf8' : 'base64',
        content: sidecarIsText
          ? fs.readFileSync(sidecarPath, 'utf8')
          : fs.readFileSync(sidecarPath).toString('base64'),
      };
    });
    response.relatedFiles = relatedFiles;
  }
  return response;
});

handleTrusted('dialog:saveFile', async (event, { defaultName, content }) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: defaultName || 'export.geojson',
    filters: [
      { name: 'GeoJSON', extensions: ['geojson', 'json'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (canceled || !filePath) return { canceled: true };
  pathGrants.grantFile(filePath);
  try {
    fs.writeFileSync(filePath, content, 'utf8');
    return { canceled: false, path: filePath };
  } catch (err) {
    return { canceled: true, error: err.message };
  }
});

handleTrusted('dialog:saveTextFile', async (event, { defaultName, content }) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: defaultName || 'export.csv',
    filters: [
      { name: 'CSV', extensions: ['csv'] },
      { name: 'Text', extensions: ['txt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (canceled || !filePath) return { canceled: true };
  pathGrants.grantFile(filePath);
  try {
    fs.writeFileSync(filePath, content, 'utf8');
    return { canceled: false, path: filePath };
  } catch (err) {
    return { canceled: true, error: err.message };
  }
});

handleTrusted('dialog:writeFile', async (event, { filePath, content }) => {
  if (!filePath) return { ok: false, error: 'Missing file path' };
  // Only GeoJSON sources can be saved in place; writing GeoJSON text over a
  // shapefile or zip would destroy the original data.
  if (!hasExtension(filePath, ['.geojson', '.json'])) {
    return { ok: false, error: 'Only GeoJSON files can be saved in place. Use Save As to write a new file.' };
  }
  const allowedPath = await confirmPathAccess(event, filePath, 'overwrite');
  if (!allowedPath) return { ok: false, error: 'File access was not allowed.' };
  try {
    fs.writeFileSync(allowedPath, content, 'utf8');
    return { ok: true, path: allowedPath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('dialog:openProjectFile', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'Project', extensions: ['prj'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (canceled || !filePaths || filePaths.length === 0) return { canceled: true };
  pathGrants.grantFile(filePaths[0]);
  try {
    const content = fs.readFileSync(filePaths[0], 'utf8');
    return { canceled: false, path: filePaths[0], content };
  } catch (err) {
    return { canceled: true, error: err.message };
  }
});

handleTrusted('dialog:pickFolder', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ['openDirectory'],
  });
  if (canceled || !filePaths || filePaths.length === 0) return { canceled: true };
  pathGrants.grantFolder(filePaths[0]);
  return { canceled: false, path: filePaths[0] };
});

handleTrusted('fs:listDirectory', async (event, { folderPath }) => {
  if (!folderPath) return { ok: false, error: 'Missing folder path' };
  if (!pathGrants.isInGrantedFolder(folderPath)) return { ok: false, error: 'Folder access not granted. Choose the folder again.' };
  try {
    const dirents = fs.readdirSync(folderPath, { withFileTypes: true });
    const entries = dirents
      .map((d) => ({
        name: d.name,
        path: path.join(folderPath, d.name),
        kind: d.isDirectory() ? 'folder' : 'file',
      }))
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    return { ok: true, entries };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeBaseName(input, fallback = 'new_item') {
  const raw = String(input || '').trim();
  const safe = raw.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ');
  if (!safe || /^\.+$/.test(safe)) return fallback;
  return safe;
}

handleTrusted('fs:createFolder', async (event, { folderPath, name }) => {
  if (!folderPath) return { ok: false, error: 'Missing folder path' };
  if (!pathGrants.isInGrantedFolder(folderPath)) return { ok: false, error: 'Folder access not granted. Choose the folder again.' };
  try {
    const finalName = sanitizeBaseName(name, 'new_folder');
    const full = path.join(folderPath, finalName);
    if (fs.existsSync(full)) return { ok: false, error: 'Folder already exists' };
    fs.mkdirSync(full, { recursive: true });
    return { ok: true, path: full };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('fs:createGeoJSONFile', async (event, { folderPath, name, columns, targetCrs }) => {
  if (!folderPath) return { ok: false, error: 'Missing folder path' };
  if (!pathGrants.isInGrantedFolder(folderPath)) return { ok: false, error: 'Folder access not granted. Choose the folder again.' };
  try {
    const base = sanitizeBaseName(name, 'new_layer');
    const filename = base.toLowerCase().endsWith('.geojson') ? base : `${base}.geojson`;
    const full = path.join(folderPath, filename);
    if (fs.existsSync(full)) return { ok: false, error: 'File already exists' };
    const sanitizedColumns = Array.isArray(columns)
      ? columns.map((c) => String(c || '').trim()).filter((c) => c.length > 0)
      : [];
    const content = JSON.stringify({
      type: 'FeatureCollection',
      crs: { type: 'name', properties: { name: targetCrs || 'EPSG:4326' } },
      schema: { columns: sanitizedColumns },
      features: [],
    }, null, 2);
    fs.writeFileSync(full, content, 'utf8');
    return { ok: true, path: full };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('fs:createKMLFile', async (event, { folderPath, name, columns, targetCrs }) => {
  if (!folderPath) return { ok: false, error: 'Missing folder path' };
  if (!pathGrants.isInGrantedFolder(folderPath)) return { ok: false, error: 'Folder access not granted. Choose the folder again.' };
  try {
    const base = sanitizeBaseName(name, 'new_layer');
    const filename = base.toLowerCase().endsWith('.kml') ? base : `${base}.kml`;
    const full = path.join(folderPath, filename);
    if (fs.existsSync(full)) return { ok: false, error: 'File already exists' };
    const sanitizedColumns = Array.isArray(columns)
      ? columns.map((c) => String(c || '').trim()).filter((c) => c.length > 0)
      : [];
    const schemaFields = sanitizedColumns
      .map((col) => `      <SimpleField name="${escapeXml(col)}" type="string"></SimpleField>`)
      .join('\n');
    const content = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(base)}</name>
    <description>Target CRS: ${escapeXml(targetCrs || 'EPSG:4326')}</description>
    <Schema id="${escapeXml(base)}_schema">
${schemaFields}
    </Schema>
  </Document>
</kml>
`;
    fs.writeFileSync(full, content, 'utf8');
    return { ok: true, path: full };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('fs:createAttributesFile', async (event, { folderPath, name, columns }) => {
  if (!folderPath) return { ok: false, error: 'Missing folder path' };
  if (!pathGrants.isInGrantedFolder(folderPath)) return { ok: false, error: 'Folder access not granted. Choose the folder again.' };
  try {
    const base = sanitizeBaseName(name, 'attributes');
    const filename = base.toLowerCase().endsWith('.csv') ? base : `${base}.csv`;
    const full = path.join(folderPath, filename);
    if (fs.existsSync(full)) return { ok: false, error: 'File already exists' };
    const sanitizedColumns = Array.isArray(columns)
      ? columns.map((c) => String(c || '').trim()).filter((c) => c.length > 0)
      : [];
    const header = (sanitizedColumns.length > 0 ? sanitizedColumns : ['id', 'name']).join(',');
    const content = `${header}\n`;
    fs.writeFileSync(full, content, 'utf8');
    return { ok: true, path: full };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('fs:deletePath', async (event, { targetPath }) => {
  if (!targetPath) return { ok: false, error: 'Missing target path' };
  // Deletion is limited to items inside a folder the user picked (never the
  // picked folder itself).
  if (!pathGrants.isInGrantedFolder(targetPath, { allowRoot: false })) {
    return { ok: false, error: 'Only items inside the chosen workspace folder can be deleted.' };
  }
  try {
    if (!fs.existsSync(targetPath)) return { ok: false, error: 'Path not found' };
    const stat = fs.statSync(targetPath);
    if (stat.isDirectory()) fs.rmSync(targetPath, { recursive: true, force: false });
    else fs.unlinkSync(targetPath);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('ai:mapAssistantAsk', async (event, payload = {}) => {
  const question = typeof payload === 'object' && payload !== null
    ? payload.question
    : '';
  const mapContext = typeof payload === 'object' && payload !== null
    ? (payload.mapContext || {})
    : {};
  const sanitizedQuestion = String(question || '').trim();
  if (!sanitizedQuestion) return { ok: false, error: 'Question is required.' };
  return callOpenAIMapAssistant(sanitizedQuestion, mapContext || {});
});

handleTrusted('dialog:saveProjectFile', async (event, { defaultName, content, preferredPath }) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: preferredPath || defaultName || 'project.prj',
    filters: [
      { name: 'Project', extensions: ['prj'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (canceled || !filePath) return { canceled: true };
  pathGrants.grantFile(filePath);
  try {
    fs.writeFileSync(filePath, content, 'utf8');
    return { canceled: false, path: filePath };
  } catch (err) {
    return { canceled: true, error: err.message };
  }
});

handleTrusted('dialog:writeProjectFile', async (event, { filePath, content }) => {
  if (!filePath) return { ok: false, error: 'Missing file path' };
  if (!hasExtension(filePath, ['.prj'])) return { ok: false, error: 'Project files must use the .prj extension.' };
  const allowedPath = await confirmPathAccess(event, filePath, 'overwrite');
  if (!allowedPath) return { ok: false, error: 'File access was not allowed.' };
  try {
    fs.writeFileSync(allowedPath, content, 'utf8');
    return { ok: true, path: allowedPath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('dialog:deleteProjectFile', async (event, { filePath }) => {
  if (!filePath) return { ok: false, error: 'Missing file path' };
  if (!hasExtension(filePath, ['.prj'])) return { ok: false, error: 'Not a project file.' };
  const allowedPath = await confirmPathAccess(event, filePath, 'delete');
  if (!allowedPath) return { ok: false, error: 'File access was not allowed.' };
  try {
    if (!fs.existsSync(allowedPath)) return { ok: false, error: 'Project file not found' };
    fs.unlinkSync(allowedPath);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

handleTrusted('dialog:readProjectFile', async (event, { filePath }) => {
  if (!filePath) return { canceled: true, error: 'Missing file path' };
  const allowedPath = await confirmPathAccess(event, filePath, 'open');
  if (!allowedPath) return { canceled: true, error: 'File access was not allowed.' };
  try {
    if (!fs.existsSync(allowedPath)) return { canceled: true, error: 'Project file not found' };
    const content = fs.readFileSync(allowedPath, 'utf8');
    return { canceled: false, path: allowedPath, content };
  } catch (err) {
    return { canceled: true, error: err.message };
  }
});

handleTrusted('print:savePdf', async (event, options = {}) => {
  const sender = event.sender;
  const win = BrowserWindow.fromWebContents(sender);
  if (!win) return { canceled: true, error: 'No active window' };

  const defaultName = options.defaultName || 'map-export.pdf';
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: defaultName,
    filters: [
      { name: 'PDF', extensions: ['pdf'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (canceled || !filePath) return { canceled: true };
  pathGrants.grantFile(filePath);

  try {
    const pdfBuffer = await sender.printToPDF({
      landscape: options.orientation === 'landscape',
      pageSize: options.pageSize || 'A4',
      printBackground: true,
      margins: { marginType: 'default' },
    });
    fs.writeFileSync(filePath, pdfBuffer);
    return { canceled: false, path: filePath };
  } catch (err) {
    return { canceled: true, error: err.message };
  }
});
