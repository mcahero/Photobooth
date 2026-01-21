const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");


let splashWin;
let mainWin;

require("electron-reload")(__dirname);

function createWindow() {
   splashWin = new BrowserWindow({
    width: 420,
    height: 260,
    frame: false,
    transparent: false,
    resizable: false,
    alwaysOnTop: true,
    show: true,
  });

  splashWin.loadFile(path.join(__dirname, "splash.html"));

  // Main (hidden at first)
  mainWin = new BrowserWindow({
    width: 860,
    height: 720,
    show: false, // ✅ hide until ready
    frame: false,
    transparent: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

 mainWin.loadFile(path.join(__dirname, "index.html"));

  const MIN_SPLASH_TIME = 1500;
const splashStart = Date.now();

mainWin.once("ready-to-show", () => {
  const elapsed = Date.now() - splashStart;
  const remaining = Math.max(0, MIN_SPLASH_TIME - elapsed);

  setTimeout(() => {
    if (splashWin) splashWin.close();
    mainWin.show();
  }, remaining);
});

}

app.whenReady().then(createWindow);

ipcMain.on("window:minimize", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  win.minimize();
});

ipcMain.on("window:close", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  win.close();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();

});

