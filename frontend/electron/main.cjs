const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');

const DEV_SERVER_URL = 'http://127.0.0.1:5173';

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 650,
    show: false,
    title: 'CIVICLENS',
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  window.once('ready-to-show', () => window.show());

  // Keep navigation inside the application; open ordinary external links in the OS browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    const allowed = app.isPackaged
      ? url.startsWith('file://')
      : url.startsWith(DEV_SERVER_URL);
    if (!allowed) event.preventDefault();
  });

  if (app.isPackaged || process.argv.includes('--use-dist')) {
    window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  } else {
    window.loadURL(DEV_SERVER_URL);
  }
}

app.whenReady().then(() => {
  app.setAppUserModelId('uk.ac.essex.civiclens');
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
