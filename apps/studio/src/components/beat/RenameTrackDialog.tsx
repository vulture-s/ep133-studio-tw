import { Button } from "@ep133/ui/button";
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@ep133/ui/dialog";
import { Input } from "@ep133/ui/input";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/stores/i18n-store";

/** Track names double as alias keys, so they keep the CLI's identifier shape. */
export const TRACK_NAME_PATTERN = /^[A-Za-z0-9][\w.-]*$/;

export interface RenameTrackDialogProps {
  /** Current name of the track being renamed; `null` keeps the dialog closed. */
  name: string | null;
  onConfirm: (nextName: string) => void;
  onCancel: () => void;
}

/**
 * In-app replacement for `window.prompt`, which Electron does not implement
 * (it throws "prompt is not supported"). Enter confirms, Escape cancels, and the
 * current name is focused and selected on open.
 */
export function RenameTrackDialog({ name, onConfirm, onCancel }: RenameTrackDialogProps) {
  const { messages } = useI18n();
  const copy = messages.auditFixes;
  const [value, setValue] = useState(name ?? "");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inputId = useId();
  const open = name !== null;

  useEffect(() => {
    if (!open) return;
    setValue(name ?? "");
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, [open, name]);

  const trimmed = value.trim();
  const invalid = trimmed.length > 0 && !TRACK_NAME_PATTERN.test(trimmed);
  const canSubmit = trimmed.length > 0 && !invalid;

  return (
    <Dialog
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next) onCancel();
      }}
    >
      <DialogBackdrop />
      <DialogContent data-slot="rename-track-dialog" initialFocus={() => inputRef.current}>
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!canSubmit) return;
            onConfirm(trimmed);
          }}
          className="space-y-3"
        >
          <DialogTitle>{copy.renameTitle}</DialogTitle>
          <div className="space-y-1 font-mono text-[11px] text-te-ink-2">
            <label htmlFor={inputId} className="block">
              {copy.renameLabel.replace("{name}", name ?? "")}
            </label>
            <Input
              id={inputId}
              ref={inputRef}
              type="text"
              value={value}
              aria-invalid={invalid || undefined}
              onChange={(ev) => setValue(ev.currentTarget.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Escape") {
                  ev.preventDefault();
                  onCancel();
                }
              }}
            />
          </div>
          {invalid ? (
            <p role="alert" className="m-0 text-[12px] text-te-red">
              {copy.renameInvalid}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onCancel}>
              {copy.renameCancel}
            </Button>
            <Button type="submit" size="sm" disabled={!canSubmit}>
              {copy.renameConfirm}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
