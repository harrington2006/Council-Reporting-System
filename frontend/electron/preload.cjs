const { contextBridge } = require('electron');

// The Python API remains a separately started local service.
contextBridge.exposeInMainWorld('civiclens', Object.freeze({
  apiBaseUrl: 'http://127.0.0.1:8000',
}));
