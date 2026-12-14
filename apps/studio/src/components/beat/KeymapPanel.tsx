import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/stores/i18n-store";
import { useKeymapStore } from "./keymap-store";
import {
  type AccentModifier,
  bindingConflict,
  bindKey,
  clearAction,
  FN_CONTROLS,
  type FnControlId,
  GROUP_IDS,
  isBindableCode,
  type KeymapActionId,
  keyLabel,
  keysForAction,
  LETTER_PRESET,
  NUMPAD_PRESET,
  PAD_KEYS,
  parseKeymap,
  RESERVED_CODES,
  serializeKeymap,
  unbindKey,
} from "./pad-keymap";

type Messages = ReturnType<typeof useI18n>["messages"];

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? "");
}

export function actionLabel(messages: Messages, id: KeymapActionId): string {
  const [kind, value = ""] = id.split(/:(.*)/s);
  if (kind === "pad") return fill(messages.keymap.padName, { pad: value });
  if (kind === "group") return fill(messages.keymap.groupName, { group: value });
  const control = value as FnControlId;
  if (control === "PLUS") return messages.keymap.tempoPlus;
  if (control === "MINUS") return messages.keymap.tempoMinus;
  if (control === "SHIFT") return `SHIFT ${messages.keymap.holdSuffix}`;
  return control;
}

const btn =
  "rounded-[2px] border border-te-ink/25 bg-paper px-1.5 py-0.5 text-[10px] font-semibold text-te-ink hover:bg-paper-2 disabled:opacity-45";

interface PendingConflict {
  code: string;
  action: KeymapActionId;
  existing: KeymapActionId;
}

export function KeymapPanel({ onClose }: { onClose?: () => void }) {
  const { messages } = useI18n();
  const t = messages.keymap;
  const keymap = useKeymapStore((s) => s.keymap);
  const setKeymap = useKeymapStore((s) => s.setKeymap);
  const resetKeymap = useKeymapStore((s) => s.resetKeymap);
  const setCapturing = useKeymapStore((s) => s.setCapturing);
  const [recordingFor, setRecordingFor] = useState<KeymapActionId | null>(null);
  const [conflict, setConflict] = useState<PendingConflict | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Wait for the next physical key while recording. Capture phase + stopImmediatePropagation
  // keeps the key from also playing a pad or firing a global shortcut.
  useEffect(() => {
    if (!recordingFor) return;
    setCapturing(true);
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (event.code === "Escape" || event.key === "Escape") {
        setRecordingFor(null);
        return;
      }
      const code = event.code;
      if (!code) return;
      if (RESERVED_CODES.has(code)) {
        setNotice(fill(t.reserved, { key: keyLabel(code) }));
        setRecordingFor(null);
        return;
      }
      if (!isBindableCode(code)) return; // a bare modifier: keep waiting
      const current = useKeymapStore.getState().keymap;
      const existing = bindingConflict(current, code, recordingFor);
      if (existing) {
        setConflict({ code, action: recordingFor, existing });
      } else {
        setKeymap(bindKey(current, code, recordingFor));
        setNotice(null);
      }
      setRecordingFor(null);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      setCapturing(false);
    };
  }, [recordingFor, setCapturing, setKeymap, t.reserved]);

  const exportJson = () => {
    const blob = new Blob([serializeKeymap(keymap)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ep133-keymap.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    let text = "";
    try {
      text = await file.text();
    } catch {
      text = "";
    }
    const parsed = parseKeymap(text);
    if (parsed) {
      setKeymap(parsed);
      setNotice(t.importDone);
    } else {
      setNotice(t.importFailed);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const row = (id: KeymapActionId) => {
    const codes = keysForAction(keymap, id);
    const recording = recordingFor === id;
    const label = actionLabel(messages, id);
    return (
      <li
        key={id}
        data-keymap-action={id}
        className="grid grid-cols-[minmax(7.5rem,auto)_1fr_auto] items-center gap-1.5 py-0.5"
      >
        <span className="font-mono text-[10px] font-semibold text-te-ink">{label}</span>
        <span className="flex flex-wrap items-center gap-1">
          {recording ? (
            <span className="text-[10px] text-te-orange">{t.recording}</span>
          ) : codes.length === 0 ? (
            <span className="text-[10px] text-te-muted">{t.unbound}</span>
          ) : (
            codes.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-0.5 rounded-[2px] border border-te-ink/20 bg-paper-2 px-1 font-mono text-[10px] text-te-ink"
              >
                {keyLabel(code)}
                <button
                  type="button"
                  aria-label={fill(t.removeKey, { key: keyLabel(code) })}
                  className="px-0.5 text-te-muted hover:text-te-red"
                  onClick={() => setKeymap(unbindKey(keymap, code))}
                >
                  ×
                </button>
              </span>
            ))
          )}
        </span>
        <span className="flex gap-1">
          <button
            type="button"
            className={btn}
            aria-pressed={recording}
            aria-label={`${t.record} ${label}`}
            onClick={() => {
              setConflict(null);
              setNotice(null);
              setRecordingFor(recording ? null : id);
            }}
          >
            {t.record}
          </button>
          <button
            type="button"
            className={btn}
            aria-label={`${t.clear} ${label}`}
            disabled={codes.length === 0}
            onClick={() => setKeymap(clearAction(keymap, id))}
          >
            {t.clear}
          </button>
        </span>
      </li>
    );
  };

  return (
    <section
      data-slot="ep133-keymap"
      aria-label={t.title}
      className="rounded-[5px] border border-te-ink/20 bg-paper-2/85 px-2.5 py-2 text-[11px] leading-snug"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-auto font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-te-orange">
          {t.title}
        </span>
        <button
          type="button"
          className={btn}
          onClick={() => setKeymap({ ...NUMPAD_PRESET, accent: keymap.accent })}
        >
          {t.presetNumpad}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => setKeymap({ ...LETTER_PRESET, accent: keymap.accent })}
        >
          {t.presetLetters}
        </button>
        <button type="button" className={btn} onClick={() => resetKeymap()}>
          {t.reset}
        </button>
        <button type="button" className={btn} onClick={exportJson}>
          {t.exportJson}
        </button>
        <button type="button" className={btn} onClick={() => fileRef.current?.click()}>
          {t.importJson}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          aria-label={t.importJson}
          className="hidden"
          onChange={(e) => void importFile(e.target.files?.[0])}
        />
        {onClose ? (
          <button type="button" className={btn} onClick={onClose}>
            {t.close}
          </button>
        ) : null}
      </div>

      <label className="mt-1.5 flex items-center gap-1.5 text-[10px] text-te-ink-2">
        {t.accentLabel}
        <select
          value={keymap.accent}
          onChange={(e) => setKeymap({ ...keymap, accent: e.target.value as AccentModifier })}
          className="rounded-[2px] border border-te-ink/25 bg-paper px-1 py-0.5 text-[10px]"
        >
          <option value="shift">{t.accentShift}</option>
          <option value="alt">{t.accentAlt}</option>
        </select>
      </label>

      {conflict ? (
        <div
          role="alertdialog"
          className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-[2px] bg-te-orange/15 px-1.5 py-1"
        >
          <span className="text-[10px] text-te-ink">
            {fill(t.conflict, {
              key: keyLabel(conflict.code),
              action: actionLabel(messages, conflict.existing),
            })}
          </span>
          <button
            type="button"
            className={btn}
            onClick={() => {
              setKeymap(bindKey(useKeymapStore.getState().keymap, conflict.code, conflict.action));
              setConflict(null);
            }}
          >
            {t.overwrite}
          </button>
          <button type="button" className={btn} onClick={() => setConflict(null)}>
            {t.cancel}
          </button>
        </div>
      ) : null}
      {notice ? (
        <p role="status" className="m-0 mt-1 text-[10px] text-te-ink-2">
          {notice}
        </p>
      ) : null}

      <div className="mt-1.5 grid gap-x-4 gap-y-1 md:grid-cols-2">
        <div>
          <h4 className="m-0 font-mono text-[9px] font-bold uppercase text-te-muted">{t.sectionPads}</h4>
          <ul className="m-0 list-none p-0">{PAD_KEYS.map((p) => row(`pad:${p}`))}</ul>
          <h4 className="m-0 mt-1 font-mono text-[9px] font-bold uppercase text-te-muted">
            {t.sectionGroups}
          </h4>
          <ul className="m-0 list-none p-0">{GROUP_IDS.map((g) => row(`group:${g}`))}</ul>
        </div>
        <div>
          <h4 className="m-0 font-mono text-[9px] font-bold uppercase text-te-muted">{t.sectionFunctions}</h4>
          <p className="m-0 text-[10px] text-te-muted">{t.functionsHint}</p>
          <ul className="m-0 list-none p-0">{FN_CONTROLS.map((c) => row(`fn:${c}`))}</ul>
        </div>
      </div>
    </section>
  );
}
