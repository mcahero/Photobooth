const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");

require("electron-reload")(__dirname);

function createWindow() {
  const win = new BrowserWindow({
    width: 750,
    height: 750,
    resizable: true,
    transparent: true,
    frame: false, 
    webPreferences: {
      nodeIntegration: true,     // beginner mode (simple)
      contextIsolation: false    // beginner mode
    }
  });

  win.loadFile(path.join(__dirname, "index.html"));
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

