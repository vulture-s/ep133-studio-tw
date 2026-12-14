import type { PanelGesture } from "@/components/beat/panel/panel-gesture";

/**
 * Panel gestures from the tutorial's Ep133Unit to the step verifier (audit C1). A plain
 * listener set rather than store state: several gestures can land in one React tick (a
 * click is down+up, a sticky hold + click…) and none may be dropped.
 */
type Listener = (gesture: PanelGesture) => void;
const listeners = new Set<Listener>();

export function emitPanelGesture(gesture: PanelGesture): void {
  for (const listener of listeners) listener(gesture);
}

export function onPanelGesture(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
