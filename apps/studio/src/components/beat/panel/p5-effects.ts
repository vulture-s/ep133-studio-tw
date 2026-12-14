/**
 * Executes the P5 panel effects (SOUND / sound edit / projects / scenes / song list) against
 * Studio's local stores and the browser synth. `Ep133Unit` calls {@link runP5Effect}.
 *
 * Red line: nothing here talks to a unit. Pad sounds go to `BrowserSynth.setPadSample` /
 * `setPadVoice` (this browser), projects are local scratch slots in localStorage, scenes
 * are the Song page's sections (song-store, local).
 */
import { emptyModel, modelToText } from "@ep133/core/model";
import { getBrowserSynth } from "@/audio/synth-singleton";
import { STORAGE_PREFIX } from "@/domain/storage";
import { useEditorStore } from "@/stores/editor-store";
import { useSongStore } from "@/stores/song-store";
import { useStudioStore } from "@/stores/studio-store";
import type { PanelEffect, PanelState } from "./panel-machine";
import { bankView, buildSoundBank, type SoundBank, type SoundBankView } from "./sound-bank";
import { isDefault, padVoice, type SoundParams, saveSoundParams } from "./sound-edit";

// ─── Sound bank ───────────────────────────────────────────────────────────────────────

let cachedBank: { source: unknown; bank: SoundBank } | null = null;

/** The numbered bank of the synth's catalog (empty until the catalog has loaded). */
export function currentSoundBank(): SoundBank | null {
  let synth: ReturnType<typeof getBrowserSynth>;
  try {
    synth = getBrowserSynth();
  } catch {
    return null;
  }
  const catalog = synth.getCatalog();
  if (!catalog) {
    void synth.loadCatalog();
    return null;
  }
  if (cachedBank?.source !== catalog) cachedBank = { source: catalog, bank: buildSoundBank(catalog.samples) };
  return cachedBank.bank;
}

export function soundBankView(): SoundBankView | undefined {
  const bank = currentSoundBank();
  if (!bank) return undefined;
  const synth = getBrowserSynth();
  return bankView(bank, (label) => synth.getPadSampleId(label));
}

/** Push one pad's sound edit to the synth (defaults = no pad voice). */
export function applySoundParams(label: string, params: SoundParams): void {
  try {
    getBrowserSynth().setPadVoice(label, isDefault(params) ? null : padVoice(label, params));
  } catch {
    // Audio unavailable (tests / blocked): the values stay in the panel.
  }
}

// ─── Projects (近似: local scratch slots) ────────────────────────────────────────────

const PROJECT_KEY = (n: number) => `${STORAGE_PREFIX}panelProject.${n}`;

interface ProjectSlot {
  name: string;
  text: string;
}

function readSlot(n: number): ProjectSlot | null {
  try {
    const raw = window.localStorage.getItem(PROJECT_KEY(n));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ProjectSlot>;
    return typeof parsed.text === "string" ? { name: String(parsed.name ?? ""), text: parsed.text } : null;
  } catch {
    return null;
  }
}

function writeSlot(n: number, slot: ProjectSlot): void {
  try {
    window.localStorage.setItem(PROJECT_KEY(n), JSON.stringify(slot));
  } catch {
    // Storage blocked: switching still works for this session's editor.
  }
}

/**
 * Save the editor into the slot we leave, load the slot we enter (an empty pattern when it
 * has never been used). Only the editor changes — never the unit's project.
 */
export function switchLocalProject(from: number, to: number): void {
  const editor = useEditorStore.getState();
  writeSlot(from, { name: editor.name, text: editor.text });
  const slot = readSlot(to);
  if (slot) editor.loadPattern(slot.name, slot.text);
  else editor.loadPattern("", modelToText(emptyModel()));
}

// ─── Scenes / song list (近似: Song page sections) ───────────────────────────────────

let songClip: { layers: string[] } | null = null;

function libraryPatterns(): { name: string; text: string }[] {
  return useStudioStore.getState().server?.library?.patterns ?? [];
}

function loadSceneIntoEditor(index: number): void {
  const section = useSongStore.getState().sections[index];
  const name = section?.layers[0];
  if (!name) return;
  const pattern = libraryPatterns().find((p) => p.name === name);
  if (pattern) useEditorStore.getState().loadPattern(pattern.name, pattern.text);
}

function replaceLayers(position: number, layers: string[]): void {
  const song = useSongStore.getState();
  if (!song.sections[position]) return;
  song.removeSection(position);
  useSongStore.getState().addSection(layers, position);
}

/** Runs a P5 effect; returns false when the effect is not a P5 one. */
export function runP5Effect(
  effect: PanelEffect,
  state: PanelState,
  opts: { tutorialMode?: boolean } = {},
): boolean {
  switch (effect.type) {
    case "auditionLocal": {
      // Browser synth only, so a connected unit never plays (or learns about) the local pick.
      useEditorStore.getState().auditionPadPitched(`${effect.group}${effect.pad}`, effect.velocity, 0);
      return true;
    }
    case "assignSound": {
      const sound = currentSoundBank()?.byNumber.get(effect.number);
      if (sound) getBrowserSynth().setPadSample(effect.label, sound.id);
      return true;
    }
    case "setSoundParams":
      applySoundParams(effect.label, effect.params);
      return true;
    case "saveSounds":
      saveSoundParams(state.soundParams);
      return true;
    case "switchProject":
      // `state.project` is still the slot we leave; Ep133Unit updates it after this.
      switchLocalProject(state.project, effect.project);
      return true;
    case "selectScene":
      loadSceneIntoEditor(effect.index);
      return true;
    case "commitScene": {
      const editor = useEditorStore.getState();
      // Like the old SHIFT + MAIN path: a tutorial never saves into the local library.
      if (!opts.tutorialMode) void editor.savePattern();
      const song = useSongStore.getState();
      if (effect.index < 0 || !song.sections[effect.index]) {
        song.addSection(editor.name ? [editor.name] : []);
      } else {
        song.duplicateSection(effect.index);
      }
      return true;
    }
    case "deleteScene": {
      const song = useSongStore.getState();
      if (effect.clear) replaceLayers(effect.index, []);
      else song.removeSection(effect.index);
      return true;
    }
    case "songAddScene": {
      const name = useEditorStore.getState().name;
      useSongStore.getState().addSection(name ? [name] : [], effect.position);
      return true;
    }
    case "songChangeScene": {
      const list = libraryPatterns();
      const section = useSongStore.getState().sections[effect.position];
      if (!section || list.length === 0) return true;
      const current = list.findIndex((p) => p.name === section.layers[0]);
      const base = current >= 0 ? current : effect.delta > 0 ? -1 : 0;
      const next = list[(((base + effect.delta) % list.length) + list.length) % list.length];
      if (next) replaceLayers(effect.position, [next.name, ...section.layers.slice(1)]);
      return true;
    }
    case "songCut": {
      const section = useSongStore.getState().sections[effect.position];
      if (!section) return true;
      songClip = { layers: [...section.layers] };
      useSongStore.getState().removeSection(effect.position);
      return true;
    }
    case "songInsert": {
      const layers =
        songClip?.layers ?? (useEditorStore.getState().name ? [useEditorStore.getState().name] : []);
      useSongStore.getState().addSection(layers, effect.position);
      return true;
    }
    default:
      return false;
  }
}

/** Tests: forget the song clipboard and bank cache. */
export function resetP5Effects(): void {
  songClip = null;
  cachedBank = null;
}
