const { contextBridge, ipcRenderer } = require("electron");

// Desktop defaults, applied once before the page's own scripts read localStorage.
// An explicit choice the user made in the UI (any stored value) always wins.
//
// browserSound must be set here, not left to the studio's main.tsx: main.tsx writes its
// default only after the stores (imported first) have already read their initial state,
// so on a first launch the built-in synth would stay off and pads would be silent.
const DESKTOP_DEFAULTS = {
  "koii-studio.kbdPads": "1",
  "koii-studio.browserSound": "1",
};
try {
  for (const [key, value] of Object.entries(DESKTOP_DEFAULTS)) {
    if (window.localStorage.getItem(key) === null) {
      window.localStorage.setItem(key, value);
    }
  }
} catch {
  // Storage unavailable: keep the studio's own defaults.
}

// Minimal bridge for the studio's appearance store (apps/studio/src/stores/appearance-store.ts).
// The page owns the zoom value; main applies it with webContents.setZoomFactor and forwards
// the View-menu zoom accelerators back here.
contextBridge.exposeInMainWorld("studioDesktop", {
  setZoomFactor(factor) {
    ipcRenderer.send("studio:set-zoom", Number(factor));
  },
  onZoomCommand(handler) {
    const listener = (_event, command) => {
      if (command === "in" || command === "out" || command === "reset") handler(command);
    };
    ipcRenderer.on("studio:zoom-command", listener);
    return () => ipcRenderer.removeListener("studio:zoom-command", listener);
  },
});
