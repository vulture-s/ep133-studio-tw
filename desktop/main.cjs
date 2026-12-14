// Electron shell for EP-133 Studio.
//
// The studio is a static Vite build (relative asset paths, WASM, Web MIDI,
// Web Audio). It is served from a privileged custom scheme rather than file://
// so that fetch()/WASM streaming work and the page is a secure context, which
// Web MIDI (incl. SysEx for the EP-133) requires. Chromium has Web MIDI; this is
// why the desktop build is Electron and not Tauri (WKWebView has no Web MIDI).
const path = require("node:path");
const { app, BrowserWindow, Menu, ipcMain, protocol, net, session, shell } = require("electron");
const { pathToFileURL } = require("node:url");

const SCHEME = "app";
const HOST = "studio";
const ROOT = path.join(__dirname, "app");

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  },
]);

function resolveAsset(urlString) {
  const url = new URL(urlString);
  if (url.host !== HOST) return null;
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/" || rel === "") rel = "/index.html";
  const target = path.normalize(path.join(ROOT, rel));
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) return null; // no path escape
  return target;
}

// Zoom: the studio's appearance store is the single source of truth (it persists the
// value in localStorage). The menu accelerators below replace the default role-based
// zoom items, which would change Chromium's zoom behind the store's back; they forward
// the command to the page instead, and the page applies the result via setZoomFactor.
const ZOOM_MIN = 0.9;
const ZOOM_MAX = 1.6;

function sendZoomCommand(command) {
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
  if (win) win.webContents.send("studio:zoom-command", command);
}

function buildMenu() {
  const isMac = process.platform === "darwin";
  const zoomItems = [
    { label: "Actual Size", accelerator: "CommandOrControl+0", click: () => sendZoomCommand("reset") },
    { label: "Zoom In", accelerator: "CommandOrControl+=", click: () => sendZoomCommand("in") },
    // Same action on the shifted key ("+"), hidden so the menu shows one entry.
    { label: "Zoom In", accelerator: "CommandOrControl+Plus", click: () => sendZoomCommand("in"), visible: false },
    { label: "Zoom Out", accelerator: "CommandOrControl+-", click: () => sendZoomCommand("out") },
  ];
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    { role: "fileMenu" },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        ...zoomItems,
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.on("studio:set-zoom", (event, factor) => {
  const value = Number(factor);
  if (!Number.isFinite(value)) return;
  event.sender.setZoomFactor(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value)));
});

const ALLOWED_PERMISSIONS = new Set(["midi", "midiSysex", "media", "clipboard-sanitized-write"]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: "#d1d3d4",
    title: "EP-133 Studio TW",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  // External links (docs, GitHub) open in the system browser, not inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(`${SCHEME}://${HOST}/`)) {
      event.preventDefault();
      if (url.startsWith("https://")) shell.openExternal(url);
    }
  });
  // Pinch / ctrl-wheel must not change zoom outside the store either.
  win.webContents.setVisualZoomLevelLimits(1, 1);
  win.webContents.on("zoom-changed", (_event, direction) => sendZoomCommand(direction === "in" ? "in" : "out"));
  win.loadURL(`${SCHEME}://${HOST}/index.html`);
  return win;
}

app.whenReady().then(() => {
  protocol.handle(SCHEME, (request) => {
    const file = resolveAsset(request.url);
    if (!file) return new Response("not found", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, permission, callback) => callback(ALLOWED_PERMISSIONS.has(permission)));
  ses.setPermissionCheckHandler((_wc, permission) => ALLOWED_PERMISSIONS.has(permission));

  buildMenu();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
