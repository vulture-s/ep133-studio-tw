import { MotionConfig } from "@ep133/ui/motion";
import { Tabs, TabsPanel } from "@ep133/ui/tabs";
import { lazy, Suspense, useEffect, useState } from "react";
import { subscribePerformanceBuffer } from "@/api/performance-buffer";
import { Ep133Unit } from "@/components/beat/Ep133Unit";
import { PatternEditor } from "@/components/beat/PatternEditor";
import { PatternList } from "@/components/beat/PatternList";
import { PianoStrip } from "@/components/beat/PianoStrip";
import { DeviceIdentityPanel } from "@/components/device/DeviceIdentityPanel";
import { MidiMonitorPanel } from "@/components/device/MidiMonitorPanel";
import { PadBankSnapshotPanel } from "@/components/device/PadBankSnapshotPanel";
import { SamplesBackupAliasesPanel } from "@/components/device/SamplesBackupAliasesPanel";
import { LearnHardwareUnit } from "@/components/learn/LearnHardwareUnit";
import { TutorialWorkbench } from "@/components/learn/TutorialWorkbench";
import { GuideDrawer } from "@/components/shell/GuideDrawer";
import { LogDrawer } from "@/components/shell/LogDrawer";
import { MobileNotices } from "@/components/shell/MobileNotices";
import { MobileTabBar } from "@/components/shell/MobileTabBar";
import { RemoteMcpDrawer } from "@/components/shell/RemoteMcpDrawer";
import { SampleBankDrawer } from "@/components/shell/SampleBankDrawer";
import { Sidebar } from "@/components/shell/Sidebar";
import { Topbar } from "@/components/shell/Topbar";
import { useGlobalShortcuts } from "@/components/shell/use-global-shortcuts";
import { ViewLayout } from "@/components/shell/ViewLayout";
import { SongArranger } from "@/components/song/SongArranger";
import { SongExportPanel } from "@/components/song/SongExportPanel";
import { PackListPanel } from "@/components/sounds/PackListPanel";
import { PadMapPanel } from "@/components/sounds/PadMapPanel";
import { SampleLibrary } from "@/components/sounds/SampleLibrary";
import { SoundDesigner } from "@/components/sounds/SoundDesigner";
import { StudioToastRegion } from "@/components/ui/toast";
import { useDeviceStore } from "@/stores/device-store";
import { useEditorStore } from "@/stores/editor-store";
import type { ModuleId, ViewId } from "@/stores/layout-store";
import { usePadsStore } from "@/stores/pads-store";
import { useSongStore } from "@/stores/song-store";
import { useStudioStore } from "@/stores/studio-store";

// Loaded on demand: keeps the offline project decoder (and its fflate import) out of the main chunk.
const DeviceProjectsPanel = lazy(() =>
  import("@/components/device/DeviceProjectsPanel").then((m) => ({ default: m.DeviceProjectsPanel })),
);

const VIEWS: readonly ViewId[] = ["beat", "song", "sounds", "device", "learn"];

function ModuleBody({ id }: { id: ModuleId }) {
  const server = useStudioStore((s) => s.server);
  const loading = useStudioStore((s) => s.loading);
  const error = useStudioStore((s) => s.error);

  if (loading && !server) {
    return <p className="font-mono text-xs text-te-muted">Loading studio state…</p>;
  }

  if (error && !server) {
    return <p className="font-mono text-xs text-te-red">{error}</p>;
  }

  switch (id) {
    case "ep-unit":
      return (
        <div>
          <Ep133Unit />
          <PianoStrip />
        </div>
      );
    case "editor":
      return <PatternEditor />;
    case "patterns":
      return <PatternList />;
    case "song":
      return <SongArranger />;
    case "parts":
      return <PatternList />;
    case "export":
      return <SongExportPanel />;
    case "pads":
      return <PadMapPanel />;
    case "sample-library":
      return <SampleLibrary />;
    case "designer":
      return <SoundDesigner />;
    case "packs":
      return <PackListPanel />;
    case "identity":
      return <DeviceIdentityPanel />;
    case "device-pads":
      return <PadBankSnapshotPanel />;
    case "midi":
      return <MidiMonitorPanel />;
    case "backup":
      return <SamplesBackupAliasesPanel />;
    case "device-projects":
      return (
        <Suspense fallback={<p className="font-mono text-xs text-te-muted">Loading…</p>}>
          <DeviceProjectsPanel />
        </Suspense>
      );
    case "learn-unit":
      return <LearnHardwareUnit />;
    case "tutorial":
      return <TutorialWorkbench />;
  }
}

export function App() {
  const view = useStudioStore((s) => s.view);
  const setView = useStudioStore((s) => s.setView);
  const focus = useStudioStore((s) => s.focus);
  const bootstrap = useStudioStore((s) => s.bootstrap);
  const devicePort = useStudioStore((s) => {
    const connection = s.server?.connection;
    return connection?.connected && !connection.simulated ? connection.port : null;
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useGlobalShortcuts();
  useEffect(() => {
    const stopPads = usePadsStore.getState().subscribeEvents();
    const stopDevice = useDeviceStore.getState().subscribeEvents();
    const stopPerf = subscribePerformanceBuffer();
    const stop = bootstrap();
    useEditorStore.getState().init();
    useSongStore.getState().init();
    return () => {
      stopPads();
      stopDevice();
      stopPerf();
      stop();
    };
  }, [bootstrap]);

  useEffect(() => {
    usePadsStore.getState().setDevicePort(devicePort);
  }, [devicePort]);

  return (
    <MotionConfig reducedMotion="user">
      <Tabs
        value={view}
        onValueChange={(next) => {
          if (next) setView(next as ViewId);
        }}
        data-studio-shell=""
        data-focus={focus ? "true" : undefined}
        className="min-h-dvh flex-row"
      >
        <Sidebar mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Topbar onOpenMobileNav={() => setMobileNavOpen(true)} />
          <MobileNotices />

          <div className="flex min-h-0 flex-1 overflow-hidden">
            <main className="flex min-h-0 min-w-0 flex-1 flex-col max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
              {VIEWS.map((viewId) => (
                <TabsPanel key={viewId} value={viewId} className="min-h-0 flex-1">
                  <ViewLayout view={viewId} renderModule={(id) => <ModuleBody id={id} />} />
                </TabsPanel>
              ))}
            </main>

            <SampleBankDrawer />
          </div>
        </div>

        <MobileTabBar />
        <LogDrawer />
        <GuideDrawer />
        <RemoteMcpDrawer />
        <StudioToastRegion />
      </Tabs>
    </MotionConfig>
  );
}
