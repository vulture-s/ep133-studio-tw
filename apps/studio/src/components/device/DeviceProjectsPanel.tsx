import { buttonVariants, PlainButton } from "@ep133/ui/button";
import { FileInput, FileInputTrigger } from "@ep133/ui/file-input";
import { useMemo, useState } from "react";
import { downloadBlob } from "@/components/ui/download";
import { type OpenedArchive, openArchive } from "@/domain/device-projects/archive";
import { encodeMidi, type MidiNoteMode, midiFileName } from "@/domain/device-projects/midi";
import {
  type DecodedProject,
  findPad,
  findPattern,
  GROUPS,
  type GroupId,
  type Pattern,
  padLabel,
} from "@/domain/device-projects/project";
import { decodeSamples, renderTimeline, renderZip } from "@/domain/device-projects/render";
import { type DryRunResult, dryRunRestore } from "@/domain/device-projects/restore-plan";
import { buildTimeline, type Selection, selectionLabel } from "@/domain/device-projects/timeline";
import { useI18n } from "@/stores/i18n-store";

const STEP_TICKS = 24;
const pad2 = (n: number) => String(n).padStart(2, "0");

function bytesOf(blobPart: Uint8Array): BlobPart {
  return blobPart as Uint8Array<ArrayBuffer>;
}

/** Read-only step grid for one pattern: one row per pad that has notes. */
function StepGrid({
  pattern,
  project,
  samples,
}: {
  pattern: Pattern;
  project: DecodedProject;
  samples: OpenedArchive["samples"];
}) {
  const steps = Math.max(1, pattern.bars) * 16;
  const rows = [...new Set(pattern.events.map((e) => e.pad))].sort((a, b) => a - b);
  return (
    <div
      className="overflow-x-auto thin-scroll rounded-[2px] border border-te-ink/20 bg-paper"
      data-testid="device-projects-grid"
    >
      <table className="border-collapse font-mono text-[10px]">
        <tbody>
          {rows.map((padNumber) => {
            const pad = findPad(project, pattern.group, padNumber);
            const sample = pad?.slot ? samples.get(pad.slot)?.name : undefined;
            const cells = new Map<number, { velocity: number; offGrid: boolean; text: string }>();
            for (const e of pattern.events.filter((x) => x.pad === padNumber)) {
              const step = Math.floor(e.tick / STEP_TICKS);
              const prev = cells.get(step);
              cells.set(step, {
                velocity: Math.max(prev?.velocity ?? 0, e.velocity),
                offGrid: (prev?.offGrid ?? false) || e.tick % STEP_TICKS !== 0,
                text: `${prev ? `${prev.text}\n` : ""}tick ${e.tick} · note ${e.note} · vel ${e.velocity} · len ${e.duration}`,
              });
            }
            return (
              <tr key={padNumber}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 whitespace-nowrap bg-paper px-1.5 text-left font-normal text-te-ink"
                  title={sample ?? undefined}
                >
                  {pattern.group}
                  {pad2(padNumber)} <span className="text-te-muted">[{padLabel(padNumber)}]</span>
                  {pad?.slot ? (
                    <span className="text-te-muted"> · {String(pad.slot).padStart(3, "0")}</span>
                  ) : null}
                </th>
                {Array.from({ length: steps }, (_, step) => {
                  const cell = cells.get(step);
                  return (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: steps are positional and fixed for the pattern
                      key={step}
                      title={cell?.text}
                      className={`h-4 w-4 min-w-4 border border-te-ink/10 text-center text-[8px] leading-none ${
                        step % 4 === 0 ? "border-l-te-ink/40" : ""
                      }`}
                      style={
                        cell
                          ? { backgroundColor: `rgb(232 93 4 / ${0.25 + (0.75 * cell.velocity) / 127})` }
                          : undefined
                      }
                    >
                      {cell?.offGrid ? "◆" : ""}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function DeviceProjectsPanel() {
  const { messages } = useI18n();
  const t = messages.deviceProjects;

  const [fileName, setFileName] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [archive, setArchive] = useState<OpenedArchive | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [projectIndex, setProjectIndex] = useState(0);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [noteMode, setNoteMode] = useState<MidiNoteMode>("pad");
  const [rendering, setRendering] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [restoreKind, setRestoreKind] = useState<"pattern" | "sample">("pattern");
  const [targetProject, setTargetProject] = useState(1);
  const [targetIndex, setTargetIndex] = useState(99);
  const [sourceSlot, setSourceSlot] = useState(0);
  const [targetSlot, setTargetSlot] = useState(999);
  const [dryRun, setDryRun] = useState<DryRunResult | null>(null);

  const entry = archive?.projects[projectIndex] ?? null;
  const project = entry?.project ?? null;
  const projectLabel = entry
    ? entry.number
      ? `P${pad2(entry.number)}`
      : entry.label.replace(/\.tar$/i, "")
    : "project";

  function defaultSelection(p: DecodedProject): Selection | null {
    const scene = p.scenes[0];
    if (scene) return { kind: "scene", number: scene.number };
    const first = p.patterns.find((x) => x.events.length) ?? p.patterns[0];
    return first ? { kind: "pattern", group: first.group, index: first.index } : null;
  }

  async function handleSelectFile(file: File) {
    setFileName(file.name);
    setOpening(true);
    setArchive(null);
    setError(null);
    setStatus(null);
    setDryRun(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const opened = openArchive(bytes, file.name);
      setArchive(opened);
      setProjectIndex(0);
      const first = opened.projects[0]?.project;
      setSelection(first ? defaultSelection(first) : null);
      setSourceSlot([...opened.samples.keys()].sort((a, b) => a - b)[0] ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setOpening(false);
    }
  }

  function selectProject(index: number) {
    setProjectIndex(index);
    const p = archive?.projects[index]?.project;
    setSelection(p ? defaultSelection(p) : null);
    setStatus(null);
    setDryRun(null);
  }

  const shownPatterns = useMemo((): Pattern[] => {
    if (!project || !selection) return [];
    if (selection.kind === "pattern") {
      const p = findPattern(project, selection.group, selection.index);
      return p ? [p] : [];
    }
    const scene = project.scenes.find((s) => s.number === selection.number);
    if (!scene) return [];
    return GROUPS.flatMap((g, i) => {
      const p = findPattern(project, g, scene.patterns[i] ?? 0);
      return p ? [p] : [];
    });
  }, [project, selection]);

  function exportMidi() {
    if (!project || !selection) return;
    try {
      const timeline = buildTimeline(project, selection);
      const bytes = encodeMidi(timeline, noteMode, `${projectLabel} ${selectionLabel(selection)}`);
      const name = midiFileName(projectLabel, selectionLabel(selection), noteMode);
      downloadBlob(new Blob([bytesOf(bytes)], { type: "audio/midi" }), name);
      setStatus(`${t.renderDone}: ${name}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err));
    }
  }

  function renderStems() {
    if (!project || !selection || !archive) return;
    setRendering(true);
    setStatus(null);
    // Yield one frame so the "Rendering…" state paints before the synchronous render.
    window.setTimeout(() => {
      try {
        const { decoded, errors } = decodeSamples(archive.samples);
        const timeline = buildTimeline(project, selection);
        const result = renderTimeline(project, timeline, decoded);
        const zip = renderZip(result, projectLabel, selectionLabel(selection));
        const name = `${projectLabel}_${selectionLabel(selection)}_stems_simulated.zip`;
        downloadBlob(new Blob([bytesOf(zip)], { type: "application/zip" }), name);
        setStatus([`${t.renderDone}: ${name}`, ...errors, ...result.warnings].join("\n"));
      } catch (err) {
        setStatus(err instanceof Error ? err.message : String(err));
      } finally {
        setRendering(false);
      }
    }, 16);
  }

  function runDryRun() {
    if (!archive || !entry?.number) return;
    const projects = new Map<number, Uint8Array>();
    for (const p of archive.projects) if (p.number) projects.set(p.number, p.bytes);
    const samples = new Map<number, Uint8Array>();
    for (const [slot, s] of archive.samples) samples.set(slot, s.data);
    const backup = { projects, samples };
    // The "device" is simulated by this same backup, read-only.
    const source = {
      listSampleSlots: () => [...archive.samples.keys()],
      readProject: (n: number) => projects.get(n) ?? null,
    };
    if (restoreKind === "pattern") {
      if (selection?.kind !== "pattern") return;
      setDryRun(
        dryRunRestore(backup, source, [
          {
            kind: "pattern",
            sourceProject: entry.number,
            group: selection.group,
            index: selection.index,
            targetProject,
            targetIndex,
          },
        ]),
      );
    } else {
      setDryRun(dryRunRestore(backup, source, [{ kind: "sample", slot: sourceSlot, targetSlot }]));
    }
  }

  const unparsedPatterns = shownPatterns.filter((p) => p.unparsed.length || p.issues.length);

  return (
    <div className="space-y-2.5" data-testid="device-projects-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-prose font-mono text-[10px] text-te-muted">{t.intro}</p>
        <div className="flex items-center gap-1.5">
          {archive && (
            <PlainButton
              type="button"
              onClick={() => {
                setArchive(null);
                setFileName(null);
                setError(null);
                setStatus(null);
                setDryRun(null);
              }}
              className="cursor-pointer font-mono text-[10px] text-te-muted hover:text-te-ink"
            >
              {t.clear}
            </PlainButton>
          )}
          <FileInput
            value={[]}
            accept=".zip,.pak,.ppak,.tar"
            disabled={opening}
            onValueChange={(files) => {
              const file = files[0];
              if (file) void handleSelectFile(file);
            }}
          >
            <FileInputTrigger className={buttonVariants({ variant: "outline", size: "sm" })}>
              {opening ? t.opening : t.chooseFile}
            </FileInputTrigger>
          </FileInput>
        </div>
      </div>

      {!archive && !error && !opening && <p className="font-mono text-[10px] text-te-muted">{t.emptyHint}</p>}
      {error && (
        <p className="font-mono text-[11px] text-te-red">
          {t.errorPrefix} {error}
        </p>
      )}

      {archive && (
        <div className="space-y-2.5">
          <p className="truncate font-mono text-[10px] text-te-ink">
            {fileName}{" "}
            <span className="text-te-muted">
              · {t.kinds[archive.kind]} · {archive.samples.size} {t.samplesCount}
            </span>
          </p>
          {archive.issues.length > 0 && (
            <ul className="list-disc pl-4 font-mono text-[10px] text-te-orange">
              {archive.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-1" role="tablist" aria-label={t.projectsLabel}>
            {archive.projects.map((p, i) => (
              <PlainButton
                key={p.file}
                type="button"
                role="tab"
                aria-selected={i === projectIndex}
                onClick={() => selectProject(i)}
                className={buttonVariants({ variant: i === projectIndex ? "dark" : "default", size: "xs" })}
              >
                {p.number ? `${t.projectsLabel} ${p.number}` : `${t.unknownProject} · ${p.label}`}
              </PlainButton>
            ))}
          </div>

          {project && (
            <div className="space-y-2.5">
              <p className="font-mono text-[10px] text-te-ink">
                {project.bpm !== null ? `${t.bpm} ${project.bpm}` : t.bpmUnknown}
                {project.song.length > 0 && (
                  <span className="text-te-muted"> · song {project.song.join(" → ")}</span>
                )}
              </p>

              {project.scenes.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-mono text-[10px] font-bold uppercase text-te-muted">{t.scenes}</span>
                  {project.scenes.map((s) => {
                    const active = selection?.kind === "scene" && selection.number === s.number;
                    return (
                      <PlainButton
                        key={s.number}
                        type="button"
                        onClick={() => setSelection({ kind: "scene", number: s.number })}
                        className={buttonVariants({ variant: active ? "dark" : "default", size: "xs" })}
                        title={`A${pad2(s.patterns[0])} B${pad2(s.patterns[1])} C${pad2(s.patterns[2])} D${pad2(s.patterns[3])} · ${s.timeSignature.join("/")}`}
                      >
                        {t.scene} {s.number}
                      </PlainButton>
                    );
                  })}
                </div>
              )}

              {project.patterns.length === 0 ? (
                <p className="font-mono text-[10px] text-te-muted">{t.noPatterns}</p>
              ) : (
                <div className="space-y-1">
                  {GROUPS.map((g: GroupId) => {
                    const list = project.patterns.filter((p) => p.group === g);
                    if (!list.length) return null;
                    return (
                      <div key={g} className="flex flex-wrap items-center gap-1">
                        <span className="w-14 font-mono text-[10px] font-bold uppercase text-te-muted">
                          {t.group} {g}
                        </span>
                        {list.map((p) => {
                          const active =
                            selection?.kind === "pattern" &&
                            selection.group === g &&
                            selection.index === p.index;
                          return (
                            <PlainButton
                              key={p.member}
                              type="button"
                              onClick={() => setSelection({ kind: "pattern", group: g, index: p.index })}
                              className={buttonVariants({ variant: active ? "dark" : "default", size: "xs" })}
                            >
                              {g}
                              {pad2(p.index)}
                              <span className="opacity-60"> ·{p.events.length}</span>
                              {(p.unparsed.length > 0 || p.issues.length > 0) && (
                                <span className="text-te-orange"> !</span>
                              )}
                            </PlainButton>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="font-mono text-[9px] text-te-muted">{t.readonlyGrid}</p>
              {shownPatterns.map((pattern) => (
                <section key={pattern.member} className="space-y-1">
                  <h4 className="font-mono text-[10px] font-bold text-te-ink">
                    {pattern.group}
                    {pad2(pattern.index)} · {pattern.bars} {t.bars} · {pattern.events.length} {t.notes}
                    {pattern.automation.length > 0 &&
                      ` · ${pattern.automation.length} ${t.automationRecords}`}
                  </h4>
                  {pattern.events.length ? (
                    <StepGrid pattern={pattern} project={project} samples={archive.samples} />
                  ) : (
                    <p className="font-mono text-[10px] text-te-muted">{t.noNotes}</p>
                  )}
                  {pattern.events.length > 0 && (
                    <details className="font-mono text-[10px]">
                      <summary className="cursor-pointer text-te-muted">
                        {t.eventsTitle} / {t.padsTitle}
                      </summary>
                      <table className="mt-1 w-full text-left">
                        <thead className="text-te-muted">
                          <tr>
                            {Object.values(t.eventColumns).map((c) => (
                              <th key={c} className="pr-2 font-normal">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pattern.events.map((e, i) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: events are an immutable decoded list
                            <tr key={i} className="odd:bg-paper-2/50">
                              <td className="pr-2">{e.tick}</td>
                              <td className="pr-2">
                                {(e.tick / STEP_TICKS + 1).toFixed(e.tick % STEP_TICKS ? 2 : 0)}
                              </td>
                              <td className="pr-2">
                                {pattern.group}
                                {pad2(e.pad)} [{padLabel(e.pad)}]
                              </td>
                              <td className="pr-2">{e.note}</td>
                              <td className="pr-2">{e.velocity}</td>
                              <td className="pr-2">{e.duration}</td>
                              <td className="pr-2">{e.flag}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <table className="mt-2 w-full text-left">
                        <thead className="text-te-muted">
                          <tr>
                            {Object.values(t.padColumns).map((c) => (
                              <th key={c} className="pr-2 font-normal">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {[...new Set(pattern.events.map((e) => e.pad))]
                            .sort((a, b) => a - b)
                            .map((n) => {
                              const pad = findPad(project, pattern.group, n);
                              const sample = pad?.slot ? archive.samples.get(pad.slot) : undefined;
                              return (
                                <tr key={n} className="odd:bg-paper-2/50">
                                  <td className="pr-2">
                                    {pattern.group}
                                    {pad2(n)}
                                  </td>
                                  <td className="pr-2">{padLabel(n)}</td>
                                  <td className="pr-2">
                                    {pad?.slot
                                      ? `${String(pad.slot).padStart(3, "0")} ${sample ? sample.name : `(${t.missingSample})`}`
                                      : t.noSample}
                                  </td>
                                  <td className="pr-2">{pad?.rootNote ?? "?"}</td>
                                  <td className="pr-2">
                                    {pad ? pad.pitch + (pad.pitchFraction ?? 0) / 100 : "?"}
                                  </td>
                                  <td className="pr-2">{pad?.amplitude ?? "?"}</td>
                                  <td className="pr-2">{pad?.pan ?? "?"}</td>
                                  <td className="pr-2">{pad?.release ?? "?"}</td>
                                  <td className="pr-2">
                                    {pad ? (t.playModes[pad.playMode] ?? `? (${pad.playMode})`) : "?"}
                                  </td>
                                  <td className="pr-2">{pad?.choke ? "✓" : ""}</td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                      {pattern.automation.length > 0 && (
                        <p className="mt-2 text-te-muted">
                          {t.automationTitle}:{" "}
                          {pattern.automation.map((a) => `@${a.tick} p${a.parameter}=${a.value}`).join(", ")}
                        </p>
                      )}
                    </details>
                  )}
                </section>
              ))}

              <section
                className="space-y-1 rounded-[2px] border border-te-ink/20 bg-paper p-2"
                data-testid="device-projects-unparsed"
              >
                <h4 className="font-mono text-[10px] font-bold uppercase text-te-ink">{t.unparsedTitle}</h4>
                <p className="font-mono text-[9px] text-te-muted">{t.unparsedHint}</p>
                <ul className="list-disc space-y-0.5 pl-4 font-mono text-[10px] text-te-ink">
                  {unparsedPatterns.length === 0 && <li className="text-te-muted">{t.nothingUnparsed}</li>}
                  {unparsedPatterns.flatMap((p) => [
                    ...p.issues.map((issue) => (
                      <li key={`${p.member}-${issue}`}>
                        {p.member}: {issue}
                      </li>
                    )),
                    ...p.unparsed.map((u) => (
                      <li key={`${p.member}-${u.index}`}>
                        {p.member} #{u.index}: {u.reason} [
                        {u.bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ")}]
                      </li>
                    )),
                  ])}
                  {project.unparsed.map((u) => (
                    <li key={u.name}>
                      {u.name} ({u.bytes} B): {u.reason}
                    </li>
                  ))}
                  {project.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              </section>

              <section className="space-y-1.5 rounded-[2px] border border-te-ink/20 bg-paper p-2">
                <h4 className="font-mono text-[10px] font-bold uppercase text-te-ink">{t.exportTitle}</h4>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <span className="text-te-muted">{t.noteModeLabel}</span>
                  {(["pad", "pitch"] as const).map((mode) => (
                    <PlainButton
                      key={mode}
                      type="button"
                      onClick={() => setNoteMode(mode)}
                      aria-pressed={noteMode === mode}
                      className={buttonVariants({
                        variant: noteMode === mode ? "dark" : "default",
                        size: "xs",
                      })}
                    >
                      {mode === "pad" ? t.noteModePad : t.noteModePitch}
                    </PlainButton>
                  ))}
                  <PlainButton
                    type="button"
                    disabled={!selection}
                    onClick={exportMidi}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {t.exportMidi}
                  </PlainButton>
                  <PlainButton
                    type="button"
                    disabled={!selection || rendering || archive.samples.size === 0}
                    onClick={renderStems}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {rendering ? t.rendering : t.renderStems}
                  </PlainButton>
                </div>
                <p className="font-mono text-[9px] text-te-muted">
                  {archive.samples.size === 0 ? t.renderNeedsSamples : t.simulatedNote}
                </p>
                {status && (
                  <pre className="whitespace-pre-wrap font-mono text-[10px] text-te-ink">{status}</pre>
                )}
              </section>

              {entry?.number && (
                <details className="rounded-[2px] border border-te-ink/20 bg-paper p-2 font-mono text-[10px]">
                  <summary className="cursor-pointer font-bold uppercase text-te-ink">
                    {t.restoreTitle}{" "}
                    <span className="rounded-[2px] bg-te-orange/15 px-1 text-te-orange">{t.dryRunBadge}</span>
                  </summary>
                  <div className="mt-1.5 space-y-1.5">
                    <p className="text-te-muted">{t.restoreIntro}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(["pattern", "sample"] as const).map((kind) => (
                        <PlainButton
                          key={kind}
                          type="button"
                          aria-pressed={restoreKind === kind}
                          onClick={() => setRestoreKind(kind)}
                          className={buttonVariants({
                            variant: restoreKind === kind ? "dark" : "default",
                            size: "xs",
                          })}
                        >
                          {kind === "pattern" ? t.restorePattern : t.restoreSample}
                        </PlainButton>
                      ))}
                    </div>
                    {restoreKind === "pattern" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span>
                          {t.restorePattern}:{" "}
                          {selection?.kind === "pattern"
                            ? `P${pad2(entry.number)} ${selection.group}${pad2(selection.index)}`
                            : "—"}
                        </span>
                        <label className="flex items-center gap-1">
                          {t.targetProject}
                          <input
                            type="number"
                            min={1}
                            max={9}
                            value={targetProject}
                            onChange={(e) => setTargetProject(Number(e.target.value))}
                            className="w-12 rounded-[2px] border border-te-ink/30 bg-paper px-1"
                          />
                        </label>
                        <label className="flex items-center gap-1">
                          {t.targetPattern}
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={targetIndex}
                            onChange={(e) => setTargetIndex(Number(e.target.value))}
                            className="w-12 rounded-[2px] border border-te-ink/30 bg-paper px-1"
                          />
                        </label>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1">
                          {t.sourceSlot}
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={sourceSlot}
                            onChange={(e) => setSourceSlot(Number(e.target.value))}
                            className="w-14 rounded-[2px] border border-te-ink/30 bg-paper px-1"
                          />
                        </label>
                        <label className="flex items-center gap-1">
                          {t.targetSlot}
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={targetSlot}
                            onChange={(e) => setTargetSlot(Number(e.target.value))}
                            className="w-14 rounded-[2px] border border-te-ink/30 bg-paper px-1"
                          />
                        </label>
                      </div>
                    )}
                    <PlainButton
                      type="button"
                      onClick={runDryRun}
                      disabled={restoreKind === "pattern" && selection?.kind !== "pattern"}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {t.runDryRun}
                    </PlainButton>
                    {dryRun && (
                      <div className="space-y-1" data-testid="device-projects-dry-run">
                        <p className="font-bold text-te-orange">{t.dryRunBadge}</p>
                        {dryRun.plan.blocked.length > 0 && (
                          <p className="text-te-red">
                            {t.blockedTitle}: {dryRun.plan.blocked.map((b) => b.reason).join(" ")}
                          </p>
                        )}
                        <p>
                          {t.writesTitle}:{" "}
                          {dryRun.plan.writes.length ? dryRun.plan.writes.join(", ") : t.noWrites}
                        </p>
                        {dryRun.plan.steps.length > 0 && (
                          <ol className="list-decimal pl-4">
                            {dryRun.plan.steps.map((s) => (
                              <li key={s.order}>
                                <span className="font-bold">{t.actions[s.action]}</span> · {s.target} —{" "}
                                {s.detail}
                              </li>
                            ))}
                          </ol>
                        )}
                        {dryRun.simulated.map((s) => (
                          <p key={s.target} className="text-te-muted">
                            {s.target}: {s.beforeBytes} → {s.afterBytes} B
                            {s.verified ? ` · ${t.verifiedInMemory}` : ""}
                          </p>
                        ))}
                        {dryRun.plan.warnings.length > 0 && (
                          <p className="text-te-muted">
                            {t.warningsTitle}: {dryRun.plan.warnings.join(" ")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
