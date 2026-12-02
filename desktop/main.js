const { app, BrowserWindow, Menu, shell, session } = require("electron");
const path = require("path");

const APP_URL = "https://stuvity.vercel.app";

let mainWindow = null;

function cleanChromeUserAgent(rawUA) {
  return rawUA
    .replace(/\s*Electron\/[^\s]+/gi, "")
    .replace(/\s*stuvity-desktop\/[^\s]+/gi, "");
}

function isAllowedInApp(urlString) {
  try {
    const u = new URL(urlString);
    return (
      u.hostname === "stuvity.vercel.app" ||
      u.hostname.endsWith(".supabase.co") ||
      u.hostname === "accounts.google.com" ||
      u.hostname.endsWith(".google.com") ||
      u.hostname.endsWith(".gstatic.com")
    );
  } catch {
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: "#101D17",
    title: "StuVity — Study Calmly",
    icon: path.join(__dirname, "build", "icon.ico"),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Clean Chrome UA so Google OAuth works smoothly without disallowed_useragent
  const cleanUA = cleanChromeUserAgent(win.webContents.getUserAgent());
  win.webContents.setUserAgent(cleanUA);

  win.once("ready-to-show", () => {
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInApp(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          backgroundColor: "#101D17",
          icon: path.join(__dirname, "build", "icon.ico"),
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("did-fail-load", (_event, errorCode, _desc, validatedURL, isMainFrame) => {
    if (isMainFrame && errorCode !== -3 && !validatedURL.startsWith("file://")) {
      win.loadFile(path.join(__dirname, "offline.html"));
    }
  });

  win.loadURL(APP_URL);
  mainWindow = win;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    const defaultUA = cleanChromeUserAgent(session.defaultSession.getUserAgent());
    session.defaultSession.setUserAgent(defaultUA);
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
