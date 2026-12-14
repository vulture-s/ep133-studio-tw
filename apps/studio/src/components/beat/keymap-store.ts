import { create } from "zustand";
import { DEFAULT_KEYMAP, KEYMAP_STORAGE_KEY, type Keymap, parseKeymap, serializeKeymap } from "./pad-keymap";

function readStoredKeymap(): Keymap {
  if (typeof window === "undefined") return DEFAULT_KEYMAP;
  try {
    return parseKeymap(window.localStorage.getItem(KEYMAP_STORAGE_KEY)) ?? DEFAULT_KEYMAP;
  } catch {
    return DEFAULT_KEYMAP;
  }
}

function writeStoredKeymap(keymap: Keymap | null): void {
  if (typeof window === "undefined") return;
  try {
    if (keymap) window.localStorage.setItem(KEYMAP_STORAGE_KEY, serializeKeymap(keymap));
    else window.localStorage.removeItem(KEYMAP_STORAGE_KEY);
  } catch {
    // Storage blocked / over quota: the layout still applies for this session.
  }
}

interface KeymapStore {
  keymap: Keymap;
  /** True while the settings dialog waits for a key — playing is paused meanwhile. */
  capturing: boolean;
  setKeymap: (keymap: Keymap) => void;
  resetKeymap: () => void;
  setCapturing: (capturing: boolean) => void;
  /** Re-read localStorage (tests, or another tab changed it). */
  reload: () => void;
}

export const useKeymapStore = create<KeymapStore>((set) => ({
  keymap: readStoredKeymap(),
  capturing: false,
  setKeymap: (keymap) => {
    writeStoredKeymap(keymap);
    set({ keymap });
  },
  resetKeymap: () => {
    writeStoredKeymap(null);
    set({ keymap: DEFAULT_KEYMAP });
  },
  setCapturing: (capturing) => set({ capturing }),
  reload: () => set({ keymap: readStoredKeymap() }),
}));
