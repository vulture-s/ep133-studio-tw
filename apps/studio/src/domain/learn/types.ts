import type {
  ControlActionIntent,
  ControlHighlight,
  HardwareControlId,
  ScreenPreviewOverlay,
} from "@ep133/hardware/tutorial-types";

export type { ControlActionIntent, ControlHighlight, HardwareControlId, ScreenPreviewOverlay };

export type PageArchetype = "hub" | "step-flow" | "table-ref" | "topic-cards" | "simple-note";

export interface GuideCatalogEntry {
  id: string;
  title: string;
  source: string;
  parent: string;
  kind: string;
  path: string;
  zhPath: string;
  zhTitle?: string;
}

export interface GuideAssetRef {
  rawSrc: string;
  resolvedPath: string;
  url: string;
  alt: string;
}

export interface AudioDemoSpec {
  id: string;
  label: string;
  bpm: number;
  swing?: number;
  notationText: string;
}

export type VerificationRule =
  | { kind: "manual" }
  | { kind: "device_project"; min: number; max: number }
  | { kind: "device_group"; group: "A" | "B" | "C" | "D" }
  | { kind: "device_pad_selection"; pad: string }
  | { kind: "device_pad_sound_changed"; pad: string }
  | { kind: "device_pad_hit"; pad?: string; count: number; minVelocitySpread?: number }
  | { kind: "device_transport_bpm"; min: number; max: number; requirePlaying?: boolean }
  | { kind: "virtual_control_action"; controls: HardwareControlId[] }
  /**
   * Hold-combo (audit C1): every `press` control must go down while every `hold` control is
   * held (pointer, keyboard, mouse sticky hold or — for SHIFT — the latch). Order matters:
   * pressing `press` first and `hold` afterwards does not count.
   */
  | { kind: "panel_combo"; hold: HardwareControlId[]; press: HardwareControlId[] }
  /** Ordered presses (e.g. RECORD then PLAY): each must come after the previous one. */
  | { kind: "panel_sequence"; steps: HardwareControlId[] };

/**
 * Overlay text is authored in Simplified Chinese (zh-TW is converted at display time with
 * `toZhTW`) plus a hand-written English twin (`…En`). The English field is required so a
 * missing translation is a type error; `localizeTutorialDocument` picks the text per UI locale.
 */
export interface OverlayScreenPreview extends ScreenPreviewOverlay {
  captionEn: string;
}

export interface OverlayTheoryNote {
  title: string;
  body: string;
  titleEn: string;
  bodyEn: string;
}

export interface OverlayAudioDemoSpec extends AudioDemoSpec {
  labelEn: string;
}

export interface StepOverlay {
  /** Matches `## <stepNumber>.` anchor (`step-<n>`), numeric string (`"1"`), or full `section.id`. */
  stepAnchor: string;
  controlsOverride?: ControlHighlight[];
  screenPreview?: OverlayScreenPreview;
  theoryNote?: OverlayTheoryNote;
  demos?: OverlayAudioDemoSpec[];
  verify?: VerificationRule;
}

export interface ChapterOverlay {
  chapterId: string;
  steps?: StepOverlay[];
}

export interface TutorialSection {
  id: string;
  anchor: string;
  stepNumber: number | null;
  heading: string;
  rawMarkdown: string;
  controls: ControlHighlight[];
  assets: GuideAssetRef[];
  /**
   * Straight from the overlay (Chinese source + optional `…En` twin) after compiling; after
   * `localizeTutorialDocument` the plain fields hold the text for the UI locale and the `…En`
   * twins are dropped.
   */
  screenPreview?: ScreenPreviewOverlay & { captionEn?: string };
  theoryNote?: { title: string; body: string; titleEn?: string; bodyEn?: string };
  demos?: Array<AudioDemoSpec & { labelEn?: string }>;
  verify?: VerificationRule;
}

export interface TutorialDocument {
  id: string;
  archetype: PageArchetype;
  title: string;
  docPath: string;
  sourceUrl: string;
  introMarkdown: string;
  introControls: ControlHighlight[];
  assets: GuideAssetRef[];
  sections: TutorialSection[];
  children: GuideCatalogEntry[];
}
