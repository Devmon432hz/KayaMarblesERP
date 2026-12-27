const { app, BrowserWindow } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

const isDev = !app.isPackaged;
const useDistInDev = process.env.ELECTRON_USE_DIST === "1";
let backendProcess = null;

function startBackend() {
  // Packaged builds have no system Node.js: run the Electron binary itself as
  // Node via ELECTRON_RUN_AS_NODE (electron-builder rebuilds native modules
  // like better-sqlite3 for Electron's ABI). In dev, use the system Node so
  // the locally installed native bindings keep working.
  const useElectronAsNode = app.isPackaged;
  // Packaged apps cannot write inside app.asar — keep the database and
  // generated reports under Electron's per-user data directory instead.
  const dataDir = app.isPackaged ? app.getPath("userData") : null;
  backendProcess = spawn(useElectronAsNode ? process.execPath : "node", [path.join(__dirname, "server.js")], {
    stdio: "inherit",
    env: {
      ...process.env,
      ...(useElectronAsNode ? { ELECTRON_RUN_AS_NODE: "1" } : {}),
      ...(dataDir ? { KAYA_DATA_DIR: dataDir } : {})
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    title: "Kaya Marbles ERP",
    backgroundColor: "#0b0f19",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (isDev && !useDistInDev) {
    win.loadURL("http://localhost:5173");
  } else {
    win.loadFile(path.join(__dirname, "..", "frontend", "dist", "index.html"));
  }
}

app.whenReady().then(() => {
  startBackend();
  createWindow();
});

app.on("window-all-closed", () => {
  if (backendProcess) backendProcess.kill();
  if (process.platform !== "darwin") app.quit();
});
