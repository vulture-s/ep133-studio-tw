import type { ModuleId, ViewId } from "@/stores/layout-store";
import { type DeviceProjectsMessages, enDeviceProjects } from "./device-projects";
import { enNotifications } from "./notifications";

export interface HoverTipContent {
  title: string;
  body: string;
  shortcut?: string;
  hardwareRef?: string;
}

export interface TermTipContent {
  title: string;
  body: string;
  hardwareRef?: string;
}

export interface GuideStep {
  step: string;
  text: string;
}

export type Ep133ControlId =
  | "volume"
  | "sound"
  | "main"
  | "tempo"
  | "knobX"
  | "knobY"
  | "keys"
  | "fader"
  | "faderSlider"
  | "shift"
  | "group"
  | "pad"
  | "sample"
  | "timing"
  | "fx"
  | "erase"
  | "minus"
  | "plus"
  | "record"
  | "play";

export interface Ep133ControlDoc {
  title: string;
  body: string;
  combo?: string;
  studio?: string;
}

export interface Messages {
  notifications: typeof enNotifications;
  deviceProjects: DeviceProjectsMessages;
  meta: {
    id: string;
    label: string;
    shortLabel: string;
  };
  nav: {
    beat: string;
    song: string;
    sounds: string;
    device: string;
    learn: string;
    workspaceViews: string;
  };
  topbar: {
    playPattern: string;
    playSong: string;
    stop: string;
    stopAria: string;
    loop: string;
    loopAria: string;
    focus: string;
    focusAria: string;
    browserSound: string;
    browserSoundAria: string;
    sampleBank: string;
    sampleBankAria: string;
    remoteMcp: string;
    remoteMcpAria: string;
    log: string;
    logAria: string;
    layout: string;
    layoutAria: string;
    beginnerMode: string;
    proMode: string;
    modeAria: string;
    guideAria: string;
    languageAria: string;
    languageGroup: string;
    transportAria: string;
    layoutEdit: string;
    hidden: string;
    layoutHint: string;
    resetView: string;
    done: string;
  };
  nowPlaying: {
    idle: string;
    queuedPrefix: string;
    bar: string;
    beat: string;
  };
  connection: {
    serverOffline: string;
    connectedFallback: string;
    noDevice: string;
    portsGroup: string;
    noPorts: string;
    autoConnect: string;
    simulator: string;
    disconnect: string;
    refreshState: string;
  };
  liveStrip: {
    listen: string;
    stop: string;
    idle: string;
    deviceFallback: string;
    errorFallback: string;
  };
  log: {
    title: string;
    description: string;
    openInEditor: string;
    closeAria: string;
    empty: string;
  };
  modules: Record<ModuleId, { title: string; subtitle: string }>;
  guides: {
    beginnerBadge: string;
    openGuideBtn: string;
    stepsToggle: string;
    switchToPro: string;
    views: Record<ViewId, { title: string; steps: readonly [GuideStep, GuideStep, GuideStep] }>;
  };
  beat: {
    patternNamePlaceholder: string;
    patternNameAria: string;
    save: string;
    new: string;
    undoAria: string;
    redoAria: string;
    play: string;
    stop: string;
    midi: string;
    xml: string;
    tabGrid: string;
    tabScore: string;
    tabText: string;
    bpm: string;
    swing: string;
    swingOff: string;
    grid: string;
    bars: string;
    decreaseBarsAria: string;
    increaseBarsAria: string;
    brush: string;
    velocityMenuLabel: string;
    exportMenuLabel: string;
    brushes: Record<string, { label: string; title: string }>;
    keyButton: string;
    keyShortcuts: string;
    keyDetails: {
      hit: string;
      accent: string;
      ghost: string;
      level: string;
      hold: string;
      rest: string;
    };
    noTracks: string;
    trackHeader: string;
    notesLabel: string;
    notesPlaceholder: string;
    addTrack: string;
    addButton: string;
    groupKitNames: string;
    groupPads: string;
    groupChannels: string;
    filterPlaceholder: string;
    filterAria: string;
    patternsCount: string;
    emptyPatterns: string;
    noMatchPatterns: string;
    barUnit: string;
    barsUnit: string;
    badParse: string;
    confirmDelete: string;
    scoreWaiting: string;
    scoreLegendNote: string;
  };
  song: {
    openSongPrefix: string;
    noSavedSongs: string;
    songNamePlaceholder: string;
    save: string;
    delete: string;
    confirmDelete: string;
    new: string;
    arrangeHint: string;
    cornerLabel: string;
    emptySectionDetail: string;
    cantPlaySection: string;
    dropPatternHere: string;
    emptyState: string;
    playSong: string;
    stop: string;
    loop: string;
    asText: string;
    asTextPlaceholder: string;
    activeTimeline: string;
    sectionWord: string;
    sectionsWord: string;
    downloadMidi: string;
    downloadMusicXml: string;
    exportEmptyHint: string;
    savedSongs: string;
    noSavedSongsList: string;
  };
  sounds: {
    project: string;
    readAll: string;
    reading: string;
    groupPrefix: string;
    bankMap: string;
    empty: string;
    emptyPad: string;
    hit: string;
    read: string;
    soundSlot: string;
    midiChannel: string;
    channelNone: string;
    playMode: string;
    level: string;
    pan: string;
    atk: string;
    rel: string;
    selectPadHint: string;
    undo: string;
    apply: string;
    writing: string;
    startFrom: string;
    startNewGroup: string;
    emptyDesign: string;
    presetsPrefix: string;
    savedGroup: string;
    designNamePlaceholder: string;
    designNameAria: string;
    save: string;
    delete: string;
    tabDesign: string;
    tabSample: string;
    tabKit: string;
    tabHints: {
      design: string;
      sample: string;
      kit: string;
    };
    loadingDesigner: string;
    play: string;
    hold: string;
    stop: string;
    outputComputer: string;
    varyBtn: string;
    varying: string;
    amt: string;
    keep: string;
    locks: Record<string, string>;
    useVariation: string;
    morphTo: string;
    morphBtn: string;
    targetSlot: string;
    targetSlotAuto: string;
    uploadDevice: string;
    uploading: string;
    nextFreeSlot: string;
    facts: Record<string, string>;
    unpitched: string;
    stereo: string;
    mono: string;
    layersHeader: string;
    addLayer: string;
    solo: string;
    engine: string;
    source: string;
    effectsHeader: string;
    addEffect: string;
    sampleDeviceHeader: string;
    sampleCard: string;
    onDeviceCard: string;
    rootNote: string;
    rootAuto: string;
    rootNone: string;
    stereoNote: string;
    controlGroups: Record<string, string>;
    controlLabels: Record<string, string>;
    engineLabels: Record<string, string>;
    effectLabels: Record<string, string>;
    recordEp133: string;
    recordMic: string;
    recordTab: string;
    stopRec: string;
    loadFile: string;
    currentPattern: string;
    bounce: string;
    bouncing: string;
    sourcesHeader: string;
    noSources: string;
    noSourceSelected: string;
    trimSel: string;
    trimSilence: string;
    fade: string;
    reverse: string;
    normalise: string;
    monoOp: string;
    pitch: string;
    stretch: string;
    noEdits: string;
    pickSourceHint: string;
    keepEdits: string;
    openInDesigner: string;
    uploadAsIs: string;
    chopOnsets: string;
    chopEven: string;
    sens: string;
    chop: string;
    uploadSlices: string;
    kitStyle: string;
    uploadKit: string;
    generatingKit: string;
    chooseKitHint: string;
    editKitPad: string;
    packIntro: string;
    refresh: string;
    loading: string;
    noPacks: string;
    notInstalled: string;
    projectPrefix: string;
    startsEmpty: string;
    install: string;
    reinstall: string;
    remove: string;
    removeConfirm: string;
    sourcesSummary: string;
    samplesWord: string;
    patternsWord: string;
    songsWord: string;
    noSongs: string;
  };
  device: {
    connected: string;
    simulated: string;
    offline: string;
    midiCh: string;
    noPort: string;
    midiPort: string;
    simulatorOption: string;
    connect: string;
    reconnect: string;
    disconnect: string;
    refresh: string;
    activeProject: string;
    customAliases: string;
    patterns: string;
    songs: string;
    readEp133: string;
    reading: string;
    padSnapshot: string;
    padAliases: string;
    padUnread: string;
    padEmpty: string;
    padReadFailed: string;
    clickToAudition: string;
    openPadMap: string;
    pause: string;
    resume: string;
    clear: string;
    noteOff: string;
    hits: string;
    midiWaiting: string;
    readLibrary: string;
    searchPlaceholder: string;
    uploadedOnly: string;
    backupDevice: string;
    backingUp: string;
    cancel: string;
    soundsWord: string;
    emptySlotsWord: string;
    scanHint: string;
    noSamplesMatch: string;
    sampleInspector: string;
    play: string;
    wav: string;
    length: string;
    channels: string;
    rate: string;
    size: string;
    root: string;
    mode: string;
    editInDesigner: string;
    deleteUpload: string;
    backupSafetyTip: string;
    soundAliases: string;
    customCount: string;
    aliasPlaceholder: string;
    add: string;
    noCustomAliases: string;
    remove: string;
    allKitNames: string;
    archiveReview: {
      title: string;
      chooseFile: string;
      inspecting: string;
      emptyHint: string;
      readonlyNote: string;
      kindProject: string;
      kindSystem: string;
      samplesCount: string;
      projectsCount: string;
      conflictsCount: string;
      newSlotsCount: string;
      conflictBadge: string;
      clear: string;
    };
  };
  hoverTips: {
    playPattern: HoverTipContent;
    playSong: HoverTipContent;
    stop: HoverTipContent;
    loop: HoverTipContent;
    focus: HoverTipContent;
    browserSound: HoverTipContent;
    usbAudio: HoverTipContent;
    log: HoverTipContent;
    layout: HoverTipContent;
    connection: HoverTipContent;
    modeToggle: HoverTipContent;
    guide: HoverTipContent;
  };
  terms: {
    bpm: TermTipContent;
    swing: TermTipContent;
    grid: TermTipContent;
    bars: TermTipContent;
    sectionLayer: TermTipContent;
    midiExport: TermTipContent;
    projectSlots: TermTipContent;
    playMode: TermTipContent;
    adsr: TermTipContent;
    filter: TermTipContent;
    lfo: TermTipContent;
    rootNote: TermTipContent;
    lufs: TermTipContent;
    vary: TermTipContent;
    morph: TermTipContent;
    bounce: TermTipContent;
    onsets: TermTipContent;
    midiMonitor: TermTipContent;
    backup: TermTipContent;
    aliases: TermTipContent;
  };
  ep133: {
    sentHit: string;
    devicePad: string;
    localControls: string;
    hardwareSynced: string;
    hardwareClock: string;
    kbdPads: string;
    kbdPadsOn: string;
    kbdPadsAria: string;
    shiftBadge: string;
    keysBadge: string;
    recordBadge: string;
    faderPrefix: string;
    /** Badge while a mouse sticky hold is active (P4 item 0). */
    stickyBadge: string;
    stickyHint: string;
    /** Knob X / Y tooltip suffix. */
    knobDragHint: string;
    /** SHIFT + D with nothing copied. */
    clipboardEmpty: string;
    inspectorLabel: string;
    inspectorEmpty: string;
    studioActionLabel: string;
    comboLabel: string;
    panel: {
      /** Marker appended to approximated behaviour (近似). */
      approx: string;
      knob: Record<
        | "bpm"
        | "inputGain"
        | "fxSend"
        | "metronome"
        | "interval"
        | "swing"
        | "stepVelocity"
        | "stepLength"
        | "key"
        | "scale"
        | "soundAmp"
        | "soundPitch"
        | "soundPlayMode"
        | "soundPan"
        | "soundTrimStart"
        | "soundTrimLength"
        | "soundAttack"
        | "soundRelease"
        | "soundTimeMode"
        | "soundTimeBpm"
        | "soundTimeBars"
        | "soundMidiChannel"
        | "soundRootNote"
        | "loopStart"
        | "loopLength"
        | "timeSigNum"
        | "timeSigDen"
        | "fxDelayLength"
        | "fxDelayFeedback"
        | "fxReverbLength"
        | "fxReverbColor"
        | "fxDistortionDrive"
        | "fxDistortionColor"
        | "fxChorusRate"
        | "fxChorusFeedback"
        | "fxFilterCutoff"
        | "fxFilterResonance"
        | "fxCompressorDrive"
        | "fxCompressorSpeed"
        | "outputDrive"
        | "outputSpeed"
        | "sidechainLength"
        | "sidechainShape"
        | "sampleLevel"
        | "sampleThreshold"
        | "chopStart"
        | "chopEnd",
        string
      >;
      /** Screen status line per panel-machine status key; `{v}` = value. */
      status: Record<
        | "mainMode"
        | "tempoMode"
        | "timingMode"
        | "bpm"
        | "bpmEntry"
        | "bpmEntryApprox"
        | "bpmEntryInvalid"
        | "tapTempo"
        | "metronome"
        | "inputGain"
        | "fxSend"
        | "grid"
        | "swing"
        | "swingInactive"
        | "quantize"
        | "freeTime"
        | "stepCursor"
        | "loopOn"
        | "loopOff"
        | "shiftLatched"
        | "notYet"
        | "recordArmed"
        | "recordOff"
        | "countIn"
        | "recording"
        | "recordStopped"
        | "patternLength"
        | "patternLengthCapped"
        | "duplicated"
        | "duplicateTooLong"
        | "overwriteOn"
        | "overwriteOff"
        | "overwriteHint"
        | "eraseHint"
        | "eraseHold"
        | "erasingLive"
        | "trackCleared"
        | "patternCleared"
        | "soundDeleteHold"
        | "soundLocalCleared"
        | "systemApprox"
        | "systemMenu"
        | "systemOpen"
        | "systemEntry"
        | "systemSet"
        | "systemUnknown"
        | "systemLeft"
        | "newPattern"
        | "undo"
        | "undoEmpty"
        | "copyBar"
        | "copyPattern"
        | "copyPad"
        | "paste"
        | "pastePad"
        | "stepWritten"
        | "nudge"
        | "stepVelocity"
        | "stepLength"
        | "stepEmpty"
        | "timingCorrect"
        | "quantizePad"
        | "trackShift"
        | "playFromStart"
        | "patternEntry"
        | "patternSelected"
        | "patternNone"
        | "keysOn"
        | "keysOff"
        | "keysOctave"
        | "keysKey"
        | "keysScale"
        | "keysNote"
        | "keysRecordApprox"
        | "keysEraseApprox"
        | "noteRepeat"
        | "noteRepeatLatched"
        | "noteRepeatUnlatched"
        | "arpeggio"
        | "stickyHold"
        | "faderShow"
        | "faderParamPicked"
        | "faderValue"
        | "faderValueApprox"
        | "faderValueStored"
        | "faderFxSend"
        | "groupVolume"
        | "faderReset"
        | "faderSet"
        | "faderResetPlaying"
        | "automationRecorded"
        | "automationEraseHold"
        | "automationErased"
        | "automationDeleted"
        | "automationErasingLive"
        | "automationParamErased"
        | "masterVolume"
        | "soundMode"
        | "soundEditPage"
        | "soundPad"
        | "soundAmp"
        | "soundPitch"
        | "soundBankEmpty"
        | "soundEntry"
        | "soundEntryInvalid"
        | "soundAssigned"
        | "soundAssignedLocal"
        | "soundName"
        | "muteGroup"
        | "soundPlayMode"
        | "soundPan"
        | "soundTrimStart"
        | "soundTrimLength"
        | "soundAttack"
        | "soundRelease"
        | "soundTimeMode"
        | "soundTimeBpm"
        | "soundTimeBars"
        | "soundMidiChannel"
        | "soundRootNote"
        | "soundSaved"
        | "soundCropApprox"
        | "soundCopyPad"
        | "soundCopyGroup"
        | "soundClipEmpty"
        | "soundPaste"
        | "soundPasteLocal"
        | "mainEntry"
        | "projectLocal"
        | "projectLocalConnected"
        | "projectInvalid"
        | "sceneNone"
        | "sceneSelected"
        | "sceneInvalid"
        | "sceneMissing"
        | "sceneCommitted"
        | "eraseSceneHold"
        | "sceneCleared"
        | "sceneDeleted"
        | "songEditor"
        | "songPosition"
        | "songChanged"
        | "songAdded"
        | "songCut"
        | "songInsert"
        | "timeSig"
        | "loopCapture"
        | "loopRegion"
        | "loopExitNextBar"
        | "fxMode"
        | "fxEffect"
        | "fxParam"
        | "punchIn"
        | "punchOff"
        | "solo"
        | "soloOff"
        | "outputMode"
        | "outputDrive"
        | "outputSpeed"
        | "sidechainMode"
        | "sidechainSource"
        | "sidechainDest"
        | "sidechainLength"
        | "sidechainShape"
        | "sampleMode"
        | "sampleSource"
        | "sampleSourceImpossible"
        | "sampleSourceMono"
        | "sampleLevel"
        | "sampleThreshold"
        | "sampleRecording"
        | "sampleHandsFree"
        | "sampleStopped"
        | "sampleBars"
        | "samplePatternLength"
        | "sampleResample"
        | "sampleSaved"
        | "sampleEmpty"
        | "sampleDenied"
        | "sampleUnsupported"
        | "tempoMatchListening"
        | "tempoMatched"
        | "tempoMatchFailed"
        | "chopMode"
        | "chopSlices"
        | "chopModeEqual"
        | "chopModeAttack"
        | "chopDone"
        | "chopLive"
        | "chopEdge"
        | "chopNoSample",
        string
      >;
    };
    controls: Record<Ep133ControlId, Ep133ControlDoc>;
  };
  guideDrawer: {
    title: string;
    subtitle: string;
    closeAria: string;
    tabs: {
      lessons: string;
      workflow: string;
      screen: string;
      combos: string;
    };
    progressLabel: string;
    loadDemo: string;
    loadDemoLoaded: string;
    jumpView: string;
    markDone: string;
    doneBadge: string;
    workflowIntro: string;
    screenIntro: string;
    howToTriggerLabel: string;
    screenCategories: {
      mode: string;
      group: string;
      transport: string;
      io: string;
    };
    searchPlaceholder: string;
    noMatches: string;
    categoryAll: string;
    categoryRecord: string;
    categoryEdit: string;
    categoryFx: string;
    categorySystem: string;
  };
  sampleBank: {
    title: string;
    subtitle: string;
    closeAria: string;
    samplesCount: string;
    loading: string;
    unavailable: string;
    kitsHeading: string;
    assignToPad: string;
    resetOverrides: string;
    revertPad: string;
    audition: string;
    assigned: string;
    searchPlaceholder: string;
    noMatches: string;
    categories: {
      all: string;
      kicks: string;
      snares: string;
      hats: string;
      toms: string;
      percussion: string;
      bass: string;
      keys: string;
      winds_strings: string;
      fx: string;
    };
  };
  sidebar: {
    workspace: string;
    audioDevice: string;
    tools: string;
    collapse: string;
    expand: string;
    openMenu: string;
  };
  soundsTabs: {
    studio: string;
    bank: string;
    packs: string;
  };
  remoteMcp: {
    title: string;
    subtitle: string;
    closeAria: string;
    statusConnected: string;
    statusConnecting: string;
    statusDisconnected: string;
    statusError: string;
    connectBtn: string;
    disconnectBtn: string;
    keepTabHint: string;
    relayUrlLabel: string;
    endpointLabel: string;
    copyBtn: string;
    copiedBtn: string;
    rotateBtn: string;
    rotateHint: string;
    clientSetupLabel: string;
    allowWritesLabel: string;
    allowWritesDesc: string;
    writesOn: string;
    writesOff: string;
    recentCallsLabel: string;
    clearCallsBtn: string;
    noCallsYet: string;
  };
  learn: {
    tocToggle: string;
    tocTitle: string;
    builtInTocTitle: string;
    sourceOfficial: string;
    sourceBuiltIn: string;
    searchPlaceholder: string;
    quickStartLabel: string;
    prevChapter: string;
    nextChapter: string;
    officialSource: string;
    loading: string;
    unavailableTitle: string;
    unavailableBody: string;
    openBuiltInGuide: string;
    noMatches: string;
    chapterCount: string;
    archetypes: {
      hub: string;
      "step-flow": string;
      "table-ref": string;
      "topic-cards": string;
      "simple-note": string;
    };
    stepMode: string;
    fullMode: string;
    prevStep: string;
    nextStep: string;
    markDone: string;
    doneBadge: string;
    completedCount: string;
    reverseLookup: string;
    reverseLookupHint: string;
    reverseLookupJumped: string;
    dismissNotice: string;
    tableFilterPlaceholder: string;
    noTableMatches: string;
    tableRowHighlightHint: string;
    midiTableHint: string;
    childChapters: string;
    noControlsHint: string;
    theoryLabel: string;
    demosLabel: string;
    stopDemo: string;
    verifyReady: string;
    verifyPassed: string;
    verifyPendingHits: string;
    usbConnected: string;
    usbSimulator: string;
    projectPrefix: string;
    groupPrefix: string;
    padsLoaded: string;
    switchToEmptyProject: string;
  };
  keymap: {
    open: string;
    title: string;
    close: string;
    presetNumpad: string;
    presetLetters: string;
    reset: string;
    exportJson: string;
    importJson: string;
    importFailed: string;
    importDone: string;
    accentLabel: string;
    accentShift: string;
    accentAlt: string;
    sectionPads: string;
    sectionGroups: string;
    sectionFunctions: string;
    functionsHint: string;
    record: string;
    recording: string;
    clear: string;
    unbound: string;
    conflict: string;
    overwrite: string;
    cancel: string;
    reserved: string;
    removeKey: string;
    padName: string;
    groupName: string;
    holdSuffix: string;
    tempoPlus: string;
    tempoMinus: string;
  };
  appearance: {
    title: string;
    open: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    zoom: string;
    zoomReset: string;
    zoomHint: string;
  };
  panelSize: {
    resizeUnitColumn: string;
    resizeHint: string;
    enterPerformance: string;
    exitPerformance: string;
  };
  auditFixes: {
    renameTitle: string;
    renameLabel: string;
    renameConfirm: string;
    renameCancel: string;
    renameInvalid: string;
    inspectorPlaceholder: string;
  };
}

export const enMessages: Messages = {
  notifications: enNotifications,
  deviceProjects: enDeviceProjects,
  meta: {
    id: "en",
    label: "English",
    shortLabel: "EN",
  },
  nav: {
    beat: "Beat",
    song: "Song",
    sounds: "Sounds",
    device: "Device",
    learn: "Learn",
    workspaceViews: "Workspace views",
  },
  topbar: {
    playPattern: "Pattern",
    playSong: "Song",
    stop: "Stop",
    stopAria: "Stop playback",
    loop: "Loop",
    loopAria: "Loop playback",
    focus: "Focus",
    focusAria: "Focus mode",
    browserSound: "Audio",
    browserSoundAria: "Toggle browser WebAudio synth",
    sampleBank: "Kits",
    sampleBankAria: "Open built-in CC0 & synth sample bank",
    remoteMcp: "MCP",
    remoteMcpAria: "Open Remote MCP bridge for external agents",
    log: "Log",
    logAria: "Toggle activity log",
    layout: "Layout",
    layoutAria: "Customize layout",
    beginnerMode: "Guide",
    proMode: "Pro",
    modeAria: "Toggle Beginner Guide or Pro mode",
    guideAria: "Open EP-133 lessons and official guide (?)",
    languageAria: "Switch language",
    languageGroup: "Language",
    transportAria: "Transport controls",
    layoutEdit: "Layout Edit",
    hidden: "Hidden:",
    layoutHint: "Reorder, resize columns (1–3), collapse, or hide cards.",
    resetView: "Reset view",
    done: "Done",
  },
  nowPlaying: {
    idle: "IDLE",
    queuedPrefix: "QUEUED",
    bar: "BAR",
    beat: "BEAT",
  },
  connection: {
    serverOffline: "Server offline",
    connectedFallback: "EP-133 Connected",
    noDevice: "No MIDI device",
    portsGroup: "MIDI Hardware Ports",
    noPorts: "No MIDI ports detected",
    autoConnect: "Auto-connect EP-133",
    simulator: "Browser simulator (no device)",
    disconnect: "Disconnect",
    refreshState: "Refresh State",
  },
  liveStrip: {
    listen: "Listen EP-133 Audio",
    stop: "Stop USB Audio",
    idle: "Idle · 25 Hz – 18 kHz",
    deviceFallback: "EP-133 USB Audio",
    errorFallback: "Could not open EP-133 audio input.",
  },
  log: {
    title: "Activity Log",
    description: "Recent MIDI, MCP, and playback events",
    openInEditor: "Open in editor",
    closeAria: "Close activity log",
    empty: "No activity recorded yet.",
  },
  modules: {
    "ep-unit": { title: "EP-133 K.O. II", subtitle: "Interactive hardware surface" },
    editor: { title: "Pattern Grid", subtitle: "Step lanes & live playhead" },
    patterns: { title: "Patterns", subtitle: "Library & device commits" },
    song: { title: "Song Timeline", subtitle: "Ordered sections & bars" },
    parts: { title: "Song Parts", subtitle: "Roles & pattern mix" },
    export: { title: "Export & Saved Songs", subtitle: "MIDI, MusicXML & snapshots" },
    pads: { title: "Pad Map", subtitle: "Groups A–D & slot assignments" },
    "sample-library": { title: "Sample Library", subtitle: "Browse, audition and assign device samples" },
    designer: { title: "Sound Designer", subtitle: "Synthesize, vary & upload" },
    packs: { title: "Sound Packs", subtitle: "Browse, install & chop" },
    identity: { title: "Device Identity", subtitle: "Port, clock & active project" },
    "device-pads": { title: "Pad Bank Snapshot", subtitle: "Assigned samples per pad" },
    midi: { title: "MIDI Monitor", subtitle: "Live pad & clock feed" },
    backup: { title: "Backup & Aliases", subtitle: "Device snapshot & sound aliases" },
    "device-projects": {
      title: "Device Projects",
      subtitle: "Offline pattern viewer, MIDI & simulated stems",
    },
    "learn-unit": { title: "EP-133 K.O. II", subtitle: "Linked hardware surface & key highlights" },
    tutorial: { title: "Official Interactive Guide", subtitle: "Step-by-step OS 2.5 manual & demos" },
  },
  guides: {
    beginnerBadge: "GUIDE MODE",
    openGuideBtn: "Lessons & Manual",
    stepsToggle: "Quick steps",
    switchToPro: "Switch to Pro mode",
    views: {
      beat: {
        title: "Beat Quick Start",
        steps: [
          { step: "01", text: "Click Group A–D pads on EP-133 (or Track names) to audition sounds." },
          { step: "02", text: "Click or drag across Pattern Grid steps to paint a rhythm loop." },
          { step: "03", text: "Press Play Pattern (or Space) and save good ideas to the Patterns library." },
        ],
      },
      song: {
        title: "Song Quick Start",
        steps: [
          { step: "01", text: "Drag Patterns from Song Parts or press + to append sections." },
          {
            step: "02",
            text: "Light multiple cells in one column to stack patterns together (top lane sets BPM).",
          },
          { step: "03", text: "Adjust ×N repeats, press Play Song, or export standard MIDI / MusicXML." },
        ],
      },
      sounds: {
        title: "Sounds Quick Start",
        steps: [
          { step: "01", text: "Inspect or remap EP-133 Project 1–9 pads in Pad Map." },
          {
            step: "02",
            text: "Shape synth tones, record/chop USB audio, or build a 12-pad Kit in Sound Designer.",
          },
          { step: "03", text: "Install complete Sound Packs into empty Projects 6–9 in one click." },
        ],
      },
      device: {
        title: "Device Quick Start",
        steps: [
          { step: "01", text: "Check USB MIDI connection & channel, or switch to the browser simulator." },
          { step: "02", text: "Watch MIDI Monitor to verify notes sent to or played on EP-133." },
          {
            step: "03",
            text: "Back up your EP-133 samples before uploading custom sounds or editing slots.",
          },
        ],
      },
      learn: {
        title: "Interactive Tutorial",
        steps: [
          {
            step: "01",
            text: "Follow each step on the right to see matching keys light up on the left unit.",
          },
          { step: "02", text: "Audition audio demos and inspect LCD preview readouts right in the browser." },
          {
            step: "03",
            text: "Enable Inspect Key to click any physical control and jump straight to its chapter.",
          },
        ],
      },
    },
  },
  beat: {
    patternNamePlaceholder: "pattern name…",
    patternNameAria: "Pattern name",
    save: "Save",
    new: "New",
    undoAria: "Undo edit",
    redoAria: "Redo edit",
    play: "Play",
    stop: "Stop",
    midi: "MIDI",
    xml: "XML",
    tabGrid: "Grid",
    tabScore: "Score",
    tabText: "Text",
    bpm: "BPM",
    swing: "Swing",
    swingOff: "off",
    grid: "Grid",
    bars: "Bars",
    decreaseBarsAria: "Decrease bars",
    increaseBarsAria: "Increase bars",
    brush: "Brush",
    velocityMenuLabel: "1–9",
    exportMenuLabel: "Export",
    brushes: {
      cycle: { label: "cycle", title: "Click cycles rest → hit → accent → ghost" },
      x: { label: "x", title: "Hit (velocity 100)" },
      X: { label: "X", title: "Accent (127)" },
      o: { label: "o", title: "Ghost (50)" },
      "-": { label: "–", title: "Hold the previous note" },
      ".": { label: "·", title: "Rest (erase)" },
    },
    keyButton: "Key",
    keyShortcuts:
      "Drag to paint · Shift-drag holds (–) · Right-click or Alt-click erases · Click track name to hear it, double-click to rename.",
    keyDetails: {
      hit: "velocity 100",
      accent: "velocity 127",
      ghost: "velocity 50",
      level: "velocity",
      hold: "sustain previous hit",
      rest: "silence",
    },
    noTracks: "No tracks yet. Add one below.",
    trackHeader: "Track",
    notesLabel: "notes",
    notesPlaceholder: "C1 Eb1 G0 (C4 = middle C, chords with +)",
    addTrack: "Add track",
    addButton: "Add",
    groupKitNames: "Kit names",
    groupPads: "Pads",
    groupChannels: "MIDI channel (pitched)",
    filterPlaceholder: "Filter patterns…",
    filterAria: "Filter patterns",
    patternsCount: "patterns",
    emptyPatterns: "No patterns yet. Name one in the editor and press Save.",
    noMatchPatterns: "No patterns match",
    barUnit: "bar",
    barsUnit: "bars",
    badParse: "doesn't parse",
    confirmDelete: "delete?",
    scoreWaiting: "Waiting for valid pattern score…",
    scoreLegendNote: "> accent · ( ) ghost · ○ open · swing is played, not written",
  },
  song: {
    openSongPrefix: "open a song",
    noSavedSongs: "no saved songs yet",
    songNamePlaceholder: "song name…",
    save: "Save",
    delete: "Delete",
    confirmDelete: "Delete?",
    new: "New",
    arrangeHint: "Arrange · light cells in a column to layer patterns, add columns to play them in turn",
    cornerLabel: "lanes ↓ · sections →",
    emptySectionDetail: "empty: light a cell below",
    cantPlaySection: "can't play",
    dropPatternHere: "drop a pattern here",
    emptyState:
      "Drag a pattern onto the grid, or press + on it in the list, to start a song. Light more cells in a column to layer patterns.",
    playSong: "Play song",
    stop: "Stop",
    loop: "Loop",
    asText: "As text",
    asTextPlaceholder: "intro x2, verse x4, verse+bass x4, chorus x8",
    activeTimeline: "ACTIVE TIMELINE",
    sectionWord: "section",
    sectionsWord: "sections",
    downloadMidi: "Download MIDI",
    downloadMusicXml: "Download MusicXML",
    exportEmptyHint: "Build an arrangement or open a saved song to enable MIDI / MusicXML export.",
    savedSongs: "SAVED SONGS",
    noSavedSongsList: "No saved songs in library yet.",
  },
  sounds: {
    project: "Project",
    readAll: "Read all",
    reading: "Reading…",
    groupPrefix: "Group",
    bankMap: "4×3 BANK MAP",
    empty: "empty",
    emptyPad: "empty pad",
    hit: "▶ Hit",
    read: "Read",
    soundSlot: "Sound slot",
    midiChannel: "MIDI channel",
    channelNone: "none",
    playMode: "Play mode",
    level: "Level",
    pan: "Pan",
    atk: "Atk",
    rel: "Rel",
    selectPadHint: "Select a pad to inspect or edit",
    undo: "Undo",
    apply: "Apply",
    writing: "Writing…",
    startFrom: "Start from…",
    startNewGroup: "new",
    emptyDesign: "empty design",
    presetsPrefix: "presets",
    savedGroup: "saved",
    designNamePlaceholder: "sound name",
    designNameAria: "Design name",
    save: "Save",
    delete: "Delete",
    tabDesign: "Design",
    tabSample: "Sample",
    tabKit: "Kit",
    tabHints: {
      design: "Shape synth layers, envelopes, and effects with live scopes before uploading.",
      sample: "Record EP-133 audio, load WAV/MP3 files, trim & chop slices non-destructively.",
      kit: "Generate 12 matched drum sounds for Group A pads in one style and batch upload.",
    },
    loadingDesigner: "Loading synthesis engine & presets…",
    play: "▶ Play",
    hold: "Hold",
    stop: "■ Stop",
    outputComputer: "Output: This computer",
    varyBtn: "Vary ×6",
    varying: "Varying…",
    amt: "Amt",
    keep: "keep:",
    locks: {
      "layers.*.params": "engines",
      "layers.*.amp": "envelopes",
      "layers.*.pitch": "pitch",
      "layers.*.filter": "filters",
      effects: "effects",
    },
    useVariation: "use",
    morphTo: "Morph to",
    morphBtn: "Morph",
    targetSlot: "Target slot",
    targetSlotAuto: "auto",
    uploadDevice: "⤒ Upload to device",
    uploading: "Uploading…",
    nextFreeSlot: "next free slot",
    facts: {
      length: "length",
      pitch: "pitch",
      loudness: "loudness",
      peak: "peak",
      bright: "bright",
      attack: "attack",
      decay: "decay",
      mode: "mode",
      size: "size",
      upload: "upload",
      ch: "ch",
      root: "root",
    },
    unpitched: "unpitched",
    stereo: "stereo",
    mono: "mono",
    layersHeader: "Layers",
    addLayer: "+ layer",
    solo: "solo",
    engine: "Engine",
    source: "Source",
    effectsHeader: "Effects · in order",
    addEffect: "+ effect",
    sampleDeviceHeader: "Sample · Device",
    sampleCard: "sample",
    onDeviceCard: "on the device",
    rootNote: "root note",
    rootAuto: "auto (detect)",
    rootNone: "none (C4)",
    stereoNote: "pans & width",
    controlGroups: {},
    controlLabels: {},
    engineLabels: {},
    effectLabels: {},
    recordEp133: "● Record EP-133",
    recordMic: "Mic",
    recordTab: "Tab audio",
    stopRec: "■ Stop rec",
    loadFile: "Load file",
    currentPattern: "current pattern",
    bounce: "Bounce",
    bouncing: "Bouncing…",
    sourcesHeader: "Sources",
    noSources: "Nothing yet: record the EP-133, bounce a pattern, or load a file.",
    noSourceSelected: "No source selected",
    trimSel: "Trim sel",
    trimSilence: "Trim silence",
    fade: "Fade",
    reverse: "Reverse",
    normalise: "Normalise",
    monoOp: "Mono",
    pitch: "Pitch",
    stretch: "Stretch",
    noEdits: "No edits: original audio.",
    pickSourceHint: "Pick or record a source.",
    keepEdits: "Keep edits",
    openInDesigner: "Open in Designer",
    uploadAsIs: "Upload as is",
    chopOnsets: "onsets",
    chopEven: "even",
    sens: "Sens",
    chop: "Chop",
    uploadSlices: "Upload slices",
    kitStyle: "Kit style",
    uploadKit: "⤒ Upload kit (12 slots)",
    generatingKit: "Generating kit…",
    chooseKitHint: "Choose a kit style to generate 12 coordinated sounds.",
    editKitPad: "edit →",
    packIntro: "Install sample packs, pad maps, patterns & songs in one click.",
    refresh: "Refresh",
    loading: "Loading…",
    noPacks: "No packs found. Packs live in ~/.koii-studio/packs.",
    notInstalled: "Not installed",
    projectPrefix: "project",
    startsEmpty: "starts empty",
    install: "⤒ Install",
    reinstall: "Reinstall",
    remove: "Remove",
    removeConfirm: "Remove?",
    sourcesSummary: "Sources",
    samplesWord: "samples",
    patternsWord: "patterns",
    songsWord: "songs",
    noSongs: "no songs",
  },
  device: {
    connected: "CONNECTED",
    simulated: "SIMULATED",
    offline: "OFFLINE",
    midiCh: "MIDI CH",
    noPort: "No MIDI port selected",
    midiPort: "MIDI Port",
    simulatorOption: "simulator (virtual EP-133)",
    connect: "Connect",
    reconnect: "Reconnect",
    disconnect: "Disconnect",
    refresh: "Refresh",
    activeProject: "Active project",
    customAliases: "Custom aliases",
    patterns: "Patterns",
    songs: "Songs",
    readEp133: "Read EP-133",
    reading: "Reading…",
    padSnapshot: "Device pads · last read",
    padAliases: "Workbench pad aliases",
    padUnread: "Unread",
    padEmpty: "Empty",
    padReadFailed: "Pad read failed",
    clickToAudition: "Click pad to audition",
    openPadMap: "Open Pad Map →",
    pause: "Pause",
    resume: "Resume",
    clear: "Clear",
    noteOff: "note-off",
    hits: "hits",
    midiWaiting: "Waiting for MIDI activity (hit a pad on EP-133 or play a pattern)…",
    readLibrary: "Read library",
    searchPlaceholder: "Search slot or name…",
    uploadedOnly: "uploaded",
    backupDevice: "Backup device",
    backingUp: "Backing up…",
    cancel: "Cancel",
    soundsWord: "sounds",
    emptySlotsWord: "empty slots",
    scanHint: "Click “Read library” to scan all EP-133 sample slots.",
    noSamplesMatch: "No samples match.",
    sampleInspector: "Sample inspector",
    play: "▶ Play",
    wav: "⬇ WAV",
    length: "length",
    channels: "channels",
    rate: "rate",
    size: "size",
    root: "root",
    mode: "mode",
    editInDesigner: "Edit in Designer",
    deleteUpload: "Delete upload",
    backupSafetyTip: "Tip: Always run Backup once before uploading or overwriting EP-133 slots.",
    soundAliases: "Sound Aliases",
    customCount: "custom",
    aliasPlaceholder: "alias (e.g. sub)",
    add: "Add",
    noCustomAliases: "No custom aliases yet. Map friendly names to pads (A.) or channels (ch1).",
    remove: "Remove",
    allKitNames: "All Kit Names",
    archiveReview: {
      title: "Official Archive Review (.pak / .ppak)",
      chooseFile: "Inspect .pak / .ppak",
      inspecting: "Inspecting archive…",
      emptyHint:
        "Select an official Teenage Engineering .pak or .ppak backup to inspect its samples before touching your EP-133.",
      readonlyNote: "Read-only inspection in your browser — nothing is uploaded or overwritten.",
      kindProject: "Project backup",
      kindSystem: "User backup",
      samplesCount: "samples",
      projectsCount: "projects",
      conflictsCount: "slot conflicts",
      newSlotsCount: "empty slots",
      conflictBadge: "occupied",
      clear: "Clear",
    },
  },
  hoverTips: {
    playPattern: {
      title: "Play Pattern",
      body: "Plays the pattern open in Pattern Grid over USB MIDI to your EP-133 (or browser synth).",
      shortcut: "Space",
      hardwareRef: "EP-133: PLAY button · single pattern loop",
    },
    playSong: {
      title: "Play Song",
      body: "Plays the full arranged timeline built in Song View, switching sections in order.",
      hardwareRef: "EP-133: SONG MODE · chained scenes",
    },
    stop: {
      title: "Stop All Playback",
      body: "Stops all active patterns, songs, and ringing MIDI notes immediately (MIDI Panic).",
      shortcut: "Esc",
      hardwareRef: "EP-133: PLAY starts and stops playback",
    },
    loop: {
      title: "Loop Toggle",
      body: "When active (orange), repeats the pattern or song continuously so you can tweak grooves hands-free.",
      hardwareRef: "EP-133: SHIFT + TEMPO turns Loop on (TEMPO exits now, MAIN exits at the next bar)",
    },
    focus: {
      title: "Focus Mode",
      body: "Dims everything outside the active editor or arranger so you can concentrate on rhythm & sound.",
    },
    browserSound: {
      title: "Browser Sound (WebAudio)",
      body: "Built-in lightweight drum/synth preview when EP-133 is offline or you have no headphones on the unit.",
    },
    usbAudio: {
      title: "EP-133 USB Audio Monitor",
      body: "Streams live stereo audio from EP-133 over USB-C (OS 2.5+) directly into the spectrum & peak meter.",
      hardwareRef: "EP-133 OS 2.5: Audio over USB-C (never uses laptop mic)",
    },
    log: {
      title: "Activity Log",
      body: "Shows live MIDI commands, MCP AI actions, and any device warnings with one-click jump to editor.",
    },
    layout: {
      title: "Customize Layout",
      body: "Reorder, resize (1–3 columns), collapse, or hide cards per view to match your screen.",
    },
    connection: {
      title: "Hardware Connection",
      body: "Pick your USB MIDI EP-133 port, auto-connect, or launch the offline virtual EP-133 simulator.",
      hardwareRef: "EP-133: USB-C carries both MIDI & Audio",
    },
    modeToggle: {
      title: "Guide Mode / Pro Mode",
      body: "Switch between Beginner Guide (step banners, hover explanations, ? glossary tips) and clean Pro workspace.",
    },
    guide: {
      title: "EP-133 Lessons & Reference",
      body: "Step-by-step playable lessons, 5-layer Project→Song architecture, interactive 66-icon screen atlas, and searchable combos.",
      shortcut: "?",
      hardwareRef: "Based on official TE EP-133 guides (Workflow, Get Started, FX, System)",
    },
  },
  terms: {
    bpm: {
      title: "BPM (Beats Per Minute)",
      body: "Controls tempo speed (on the unit Knob X covers 60–180 and typed values 40–399; a Studio pattern stores 40–240). Hip-hop/Lo-Fi is often 75–95 BPM; House/Techno is 120–130 BPM.",
      hardwareRef: "EP-133: TEMPO button + X/Y knob",
    },
    swing: {
      title: "Swing",
      body: "Shifts even steps slightly late (50% = straight timing; 55–65% = bouncy human pocket feel).",
      hardwareRef: "EP-133: hold TIMING and turn Knob Y",
    },
    grid: {
      title: "Grid Resolution",
      body: "How many steps fit in one beat: 1/16 gives 4 steps per beat (standard), 1/32 doubles detail, 1/8T gives triplets.",
      hardwareRef: "EP-133: TIMING quantize subdivision",
    },
    bars: {
      title: "Bars",
      body: "Length of one loop cycle in 4/4 time (1 bar = 4 beats = 16 steps on a 1/16 grid).",
      hardwareRef: "EP-133: PATTERN length",
    },
    sectionLayer: {
      title: "Sections & Pattern Layering",
      body: "Each column is one Song Section; lighting multiple rows in the same column plays those patterns simultaneously.",
      hardwareRef: "EP-133: Scene & Group A–D layering",
    },
    midiExport: {
      title: "MIDI vs MusicXML Export",
      body: "Download .mid to drag beats into Ableton/Logic/FL Studio; download .musicxml to open printable notation.",
    },
    projectSlots: {
      title: "EP-133 Projects 1–9",
      body: "EP-133 stores 9 independent Projects. Projects 1–5 ship with factory demos; Projects 6–9 start empty for your packs.",
      hardwareRef: "EP-133: MAIN + 1–9 selects active project",
    },
    playMode: {
      title: "Pad Play Mode",
      body: "oneshot plays full sample on tap; key plays only while held (great for bass/chords); legato glides pitched notes.",
      hardwareRef: "EP-133: SOUND EDIT → ONE / KEY / LEG",
    },
    adsr: {
      title: "Amp Envelope (ADSR)",
      body: "Shapes volume over time: Attack (fade-in), Hold, Decay (drop), Sustain, and Release (tail fade after release).",
      hardwareRef: "EP-133: AMP envelope ATK / REL",
    },
    filter: {
      title: "Filter",
      body: "Removes frequencies: Lowpass keeps warm bass & cuts highs (classic lo-fi); Highpass removes rumble; Resonance boosts the cutoff edge.",
    },
    lfo: {
      title: "LFO (Low-Frequency Oscillator)",
      body: "Slowly wobbles pitch, filter cutoff, level, or pan automatically for vibrato, tremolo, or sweeping motion.",
    },
    rootNote: {
      title: "Root Note",
      body: "The reference note EP-133 uses when spreading a sample across keyboard keys. 'auto' detects pitched samples automatically.",
    },
    lufs: {
      title: "LUFS & Peak dB",
      body: "LUFS measures perceived loudness (drums/basses typically sit around -14 to -8 LUFS); Peak dB stays below 0.0 dB to prevent clipping.",
    },
    vary: {
      title: "Vary ×6",
      body: "Generates 6 instant variations of your sound while locking any sections you want to keep unchanged.",
    },
    morph: {
      title: "Morph",
      body: "Blends parameters smoothly between your current design and another preset or saved sound (0% = current, 100% = target).",
    },
    bounce: {
      title: "Bounce Pattern to Sample",
      body: "Plays a pattern on EP-133 while recording its USB audio output back as a clean, tempo-synced WAV loop.",
    },
    onsets: {
      title: "Chop Mode (Onsets vs Even)",
      body: "'onsets' detects drum hits automatically so each kick/snare becomes its own slice; 'even' cuts into N equal pieces.",
      hardwareRef: "EP-133 OS 2.5: AUTO CHOP / EQUAL CHOP",
    },
    midiMonitor: {
      title: "MIDI Monitor",
      body: "Displays real-time MIDI notes sent out to EP-133 (OUT) and pads hit directly on the hardware (IN).",
    },
    backup: {
      title: "Device Sample Backup",
      body: "Downloads EP-133's internal sound memory locally (skipping unchanged slots) so you can safely experiment & restore.",
    },
    aliases: {
      title: "Sound Aliases",
      body: "Readable nicknames (e.g. kick → A., bass → ch1) used when writing pattern tracks instead of raw pad codes.",
    },
  },
  ep133: {
    sentHit: "sent hit",
    devicePad: "device pad",
    localControls: "BPM, FX & fader · workbench",
    hardwareSynced: "Synced: project/group/pad · MIDI clk 102 for live BPM",
    hardwareClock: "EP-133 clock",
    kbdPads: "Keys",
    kbdPadsOn: "Keys ON",
    kbdPadsAria: "Toggle QWERTY keyboard pad triggers",
    shiftBadge: "SHIFT",
    keysBadge: "KEYS",
    recordBadge: "REC ARM",
    faderPrefix: "FADER",
    stickyBadge: "HOLD",
    knobDragHint: "(drag vertically)",
    clipboardEmpty: "clipboard empty",
    stickyHint:
      "Approx: a mouse has one pointer, so long-press a key (0.4 s) to keep it held, then click other keys, pads, knobs or the fader for the combo. Click it again or press Esc to release.",
    inspectorLabel: "EP-133 Key Guide",
    inspectorEmpty: "Hover or click any key on EP-133 to see what it does on hardware and in KOII Studio.",
    studioActionLabel: "In Studio",
    comboLabel: "Hardware",
    panel: {
      approx: "approx",
      knob: {
        bpm: "BPM",
        inputGain: "Input gain",
        fxSend: "FX send",
        metronome: "Metronome",
        interval: "Note interval",
        swing: "Swing",
        stepVelocity: "Step velocity",
        stepLength: "Step length",
        key: "Key (hold KEYS)",
        scale: "Scale (hold KEYS)",
        soundAmp: "Amplitude (AMP)",
        soundPitch: "Pitch (PTC)",
        soundPlayMode: "Play mode",
        soundPan: "Pan",
        soundTrimStart: "Trim start",
        soundTrimLength: "Trim length",
        soundAttack: "Attack",
        soundRelease: "Release",
        soundTimeMode: "Time mode",
        soundTimeBpm: "Sample BPM",
        soundTimeBars: "Bars",
        soundMidiChannel: "MIDI channel",
        soundRootNote: "Root note",
        loopStart: "Loop position",
        loopLength: "Loop length",
        timeSigNum: "Beats per bar",
        timeSigDen: "Beat unit",
        fxDelayLength: "Delay length (FX X)",
        fxDelayFeedback: "Delay feedback (FX Y)",
        fxReverbLength: "Reverb length (FX X)",
        fxReverbColor: "Reverb colour (FX Y)",
        fxDistortionDrive: "Distortion drive (FX X)",
        fxDistortionColor: "Distortion colour (FX Y)",
        fxChorusRate: "Chorus rate (FX X)",
        fxChorusFeedback: "Chorus feedback (FX Y)",
        fxFilterCutoff: "Filter cutoff (FX X)",
        fxFilterResonance: "Filter resonance (FX Y)",
        fxCompressorDrive: "Compressor drive (FX X)",
        fxCompressorSpeed: "Compressor speed (FX Y)",
        outputDrive: "Master compressor drive",
        outputSpeed: "Master compressor speed",
        sidechainLength: "Sidechain duck length",
        sidechainShape: "Sidechain duck shape",
        sampleLevel: "Input level",
        sampleThreshold: "Record threshold",
        chopStart: "Slice start",
        chopEnd: "Slice end",
      },
      status: {
        mainMode: "MAIN mode",
        tempoMode:
          "TEMPO mode · X = BPM (60–180) · Y = metronome volume · −/+ = BPM ±1 · hold TEMPO + pads = type BPM",
        timingMode: "TIMING mode {v} · X = note interval · Y = swing · − quantize / + free time",
        bpm: "BPM {v}",
        bpmEntry: "BPM entry {v}",
        bpmEntryApprox: "BPM {v} (approx: a Studio pattern stores whole BPM 40–240)",
        bpmEntryInvalid: "BPM {v} out of range (40–399)",
        tapTempo: "tap tempo {v} BPM",
        metronome:
          "metronome volume {v} — the count-in click's volume (approx: no metronome while recording; range inferred, to verify on hardware)",
        inputGain: "input gain {v} (approx: display only, Studio has no audio input)",
        fxSend:
          "FX send {v} — display only, not connected to any sound (approx: this is the live-input send, and Studio has no live input going through FX)",
        grid: "note interval {v}",
        swing: "swing {v}",
        swingInactive: "swing {v} (only applies at 1/8 and 1/16)",
        quantize: "quantize",
        freeTime: "free time (approx: Studio still records on the grid)",
        stepCursor: "step {v} (BAR.BEAT.STEP · −/+ one step · SHIFT + −/+ one bar; hold to repeat)",
        loopOn: "loop on (approx: toggles pattern loop; hardware captures a loop)",
        loopOff: "loop off",
        shiftLatched: "SHIFT latched (approx: a mouse click latches until the next key)",
        notYet: "{v}: not emulated yet",
        recordArmed:
          "RECORD armed · length {v} bars · −/+ = length · PLAY = 4-beat count-in then record · RECORD + PLAY together = no count-in · stopped pad = write at the step (mouse: arm stands in for the hold, approx)",
        recordOff: "record off",
        countIn: "count-in {v} (approx: click uses Studio's browser sound)",
        recording: "recording",
        recordStopped: "stopped, record disarmed",
        patternLength: "pattern length {v} bars",
        patternLengthCapped:
          "pattern length {v} bars (approx: Studio stores at most 1024 steps; the manual allows 99 bars)",
        duplicated: "notes duplicated, length doubled to {v} bars",
        duplicateTooLong: "cannot double: at most {v} bars",
        overwriteOn:
          "overwrite recording on: steps are cleared as the playhead passes (inferred, to verify on hardware)",
        overwriteOff: "overwrite recording off",
        overwriteHint: "press + for overwrite recording",
        eraseHint: "hold ERASE: + pad clears that pad's notes, + GROUP clears the pattern",
        eraseHold: "keep holding until {v}",
        erasingLive: "erasing {v}'s notes as they pass",
        trackCleared: "TRK: cleared {v}'s notes in this pattern",
        patternCleared: "PTN: pattern cleared",
        soundDeleteHold:
          "keep holding: clear {v}'s local sample (approx: only this browser's pad sample; nothing on a unit, no files)",
        soundLocalCleared:
          "{v}: local sample cleared — the pad plays the kit sound again (approx: nothing on a unit is deleted)",
        systemApprox:
          "SYSTEM (approx: a local menu — type a code on the pads + ENTER, −/+ browse, ENTER open, SHIFT+ENTER back; nothing is applied or sent to a unit)",
        systemMenu: "SYSTEM {v} — −/+ browse, ENTER open, SHIFT+ENTER back (approx: local only)",
        systemOpen: "{v} — −/+ choose, ENTER set, SHIFT+ENTER back (approx: local only)",
        systemEntry: "system code {v} — ENTER to set",
        systemSet: "set {v} (approx: kept in this panel only; not applied, nothing sent to a unit)",
        systemUnknown: "no system code {v}",
        systemLeft: "left SYSTEM",
        newPattern: "new empty pattern (approx: the Studio panel edits one pattern; SHIFT + B undoes)",
        undo: "undo (approx: the screen has no umbrella icon)",
        undoEmpty: "nothing to undo",
        copyBar: "copied bar {v} (SHIFT + C again copies the pattern)",
        copyPattern: "copied the pattern",
        copyPad: "copied {v}'s pattern",
        paste: "pasted at bar {v}",
        pastePad: "pasted to {v}",
        stepWritten: "written at {v}",
        nudge: "nudge {v} (approx: one step, Studio has no ticks)",
        stepVelocity: "step velocity {v} (approx: Studio stores 9 levels)",
        stepLength: "step length {v} steps (approx: whole steps, not ticks)",
        stepEmpty: "no note on this step",
        timingCorrect:
          "timing correct · pad = quantize that pad · hold pad + −/+ = move its track (approx: Studio notes are already on the grid; moves are whole steps)",
        quantizePad: "{v} is on the grid (approx: Studio notes are always on the grid)",
        trackShift: "track moved {v} (approx: one step)",
        playFromStart: "play from the start (approx: Studio always plays a pattern from its top)",
        patternEntry: "pattern {v} (release GROUP or press ENTER to load)",
        patternSelected:
          "pattern {v} (approx: Studio has no per-group patterns; every group browses the saved pattern list)",
        patternNone: "no saved pattern to pick",
        keysOn:
          "KEYS on · {v} · pads = the selected sound at 12 pitches · hold KEYS + −/+ = octave, + pad = transpose, + X = key, + Y = scale · KEYS again = off (layout, octave range and default scale inferred, to verify on hardware)",
        keysOff: "KEYS off: pads play their own sounds",
        keysOctave: "octave {v}",
        keysKey: "key {v}",
        keysScale:
          "scale {v} (scale list beyond CHR/MAJ/MIN/BLU/H.MI/M.MI inferred, to verify on hardware; approx: kept for this Studio session, not per project)",
        keysNote: "{v}",
        keysRecordApprox:
          "recorded {v} (approx: Studio's pattern text has no per-hit pitch on a pad track, so the rhythm is written on that sound's track and the pitch is not stored)",
        keysEraseApprox:
          "erasing {v}'s notes (approx: no pitch is stored, so every note of that sound is erased, not only this key)",
        noteRepeat: "note repeat {v} (approx: browser-timed, not locked to the playhead)",
        noteRepeatLatched: "note repeat held: {v} · TIMING → SHIFT + the same pad releases it",
        noteRepeatUnlatched: "note repeat released: {v}",
        arpeggio: "arpeggio {v} (press order; only for oneshot / legato sounds — key sounds repeat together)",
        stickyHold:
          "{v} held (approx: a mouse long-press keeps the key held; click it again or press Esc to release)",
        faderShow:
          "FADER {v} · hold FADER + pad = pick the parameter (blinking pads have automation; names and pad positions inferred, to verify on hardware)",
        faderParamPicked: "fader → {v} (parameter names / pad positions inferred, to verify on hardware)",
        faderValue: "{v}",
        faderValueApprox: "{v} (approx: applied to Studio's browser sound only roughly)",
        faderValueStored:
          "{v} (approx: stored and shown only; Studio's browser sound has no such control yet)",
        faderFxSend: "group {v} FX send — how much of this group goes into the browser FX (approx)",
        groupVolume: "project volume {v} (whole project, not automated)",
        faderReset:
          "RES: fader {v} (default position inferred, to verify on hardware) · SHIFT + FADER again undoes",
        faderSet: "SET: fader back to {v}",
        faderResetPlaying: "SHIFT + FADER does nothing while playing",
        automationRecorded:
          "automation {v} (approx: kept in this browser with the pattern name, not in the pattern text or on a unit)",
        automationEraseHold:
          "keep holding ERASE + FADER (2 s) to erase group {v}'s fader automation · + pad = one parameter",
        automationErased: "FDR: fader automation of group {v} erased",
        automationDeleted: "DEL: group {v}",
        automationErasingLive: "erasing fader movements of {v} as they pass (the fader returns on release)",
        automationParamErased: "fader automation erased: {v}",
        masterVolume:
          "volume {v} (master level of Studio's browser sound; the manual does not describe this knob, inferred)",
        soundMode:
          "SOUND mode · {v} · −/+ = change this pad's sound (SHIFT = ±10) · hold SOUND + number pads = type a number · X = amp · Y = pitch (Studio's sample catalog; numbers approx)",
        soundEditPage: "Sound edit {v} · −/+ = page · hold SHIFT + SOUND 2 s = save (in this browser)",
        soundPad: "{v} (hold the pad to see the name)",
        soundAmp: "AMP {v} (local sound only)",
        soundPitch: "PTC {v} semitones (local sound only; range ±12 inferred)",
        soundBankEmpty: "Sample catalog not loaded yet — turn on browser sound and try again",
        soundEntry: "sound number {v}",
        soundEntryInvalid: "no sound number {v} in Studio's catalog",
        soundAssigned: "{v} (Studio's local sound for this pad)",
        soundAssignedLocal:
          "{v} — approx: only Studio's local sound changed; the connected unit's kit is NOT changed",
        soundName: "{v}",
        muteGroup: "mute group {v} (the last pad pressed cuts the others; local sound)",
        soundPlayMode: "play mode {v} (local sound)",
        soundPan: "pan {v}",
        soundTrimStart: "trim start {v} (local playback only — the file is not changed)",
        soundTrimLength: "trim length {v} (local playback only — the file is not changed)",
        soundAttack: "attack {v} (0–1 s, inferred)",
        soundRelease: "release {v} (100 = whole sample, inferred)",
        soundTimeMode: "time mode {v} (approx: playback-rate stretch, the pitch moves with it)",
        soundTimeBpm: "sample tempo {v} BPM (approx stretch to the project tempo)",
        soundTimeBars: "fit to {v} bar(s) (approx stretch)",
        soundMidiChannel: "MIDI channel {v} (stored only — Studio sends no MIDI)",
        soundRootNote: "root note {v} (KEYS plays the original pitch on this note)",
        soundSaved: "sound edits saved in this browser (approx: not on a unit)",
        soundCropApprox:
          "CrP {v} — approx: trim points saved in this browser; no sample file is cropped (the unit's crop overwrites the file)",
        soundCopyPad: "copied the sound of {v}",
        soundCopyGroup: "copied the sounds of group {v}",
        soundClipEmpty: "nothing copied yet (SOUND mode SHIFT + C)",
        soundPaste: "pasted onto {v} (Studio's local sounds)",
        soundPasteLocal:
          "pasted onto {v} — approx: local sounds only; the connected unit's kit is NOT changed",
        mainEntry: "{v} · one digit then release MAIN = project · two digits = scene (inferred)",
        projectLocal: "project {v} — approx: a local scratch slot in this browser (pattern draft per slot)",
        projectLocalConnected:
          "project {v} — approx: a local scratch slot in this browser; the connected unit stays on its own project",
        projectInvalid: "no project {v} (1–9)",
        sceneNone:
          "no scenes yet — scenes are the Song page's sections (approx); SHIFT + MAIN makes the first one",
        sceneSelected: "scene {v} (Song page section, approx)",
        sceneInvalid: "no scene {v} (01–99)",
        sceneMissing: "scene {v} does not exist yet",
        sceneCommitted: "commit: pattern saved, scene duplicated as {v} (approx: Song page section)",
        eraseSceneHold: "keep holding ERASE + MAIN (2 s) to clear / delete scene {v}",
        sceneCleared: "CLR: scene {v} cleared (the only scene stays)",
        sceneDeleted: "DEL: scene {v} deleted",
        songEditor:
          "song list editor · position {v} · −/+ = move · SHIFT + A add · SHIFT + −/+ change · SHIFT + C cut · SHIFT + D insert · MAIN = leave (approx: the Song page arrangement)",
        songPosition: "song position {v}",
        songChanged: "position {v}: pattern changed (approx: steps through saved patterns)",
        songAdded: "scene added at position {v}",
        songCut: "scene at position {v} cut",
        songInsert: "scene inserted at position {v}",
        timeSig: "time signature {v} — approx: stored per scene, Studio still plays 4/4",
        loopCapture: "loop capture: keep TEMPO down — how long you hold sets the loop length",
        loopRegion:
          "loop {v} steps — approx: shown on the panel; Studio keeps playing the whole pattern · X = slide · Y = length · TEMPO = leave now · MAIN = leave at next bar",
        loopExitNextBar: "leaving the loop at the next bar",
        fxMode:
          "FX mode: {v} — −/+ effect · X/Y parameters · fader = this group's send (approx: browser FX, sound differs from the unit)",
        fxEffect: "FX effect: {v} (one master effect at a time; approx sound)",
        fxParam: "FX {v} (approx)",
        punchIn:
          "punch-in FX: {v} — while held, stackable (approx: mapping beyond FX+1 beat repeat is an estimate, check on the unit; a mouse has no pressure)",
        punchOff: "punch-in FX off",
        solo: "solo {v} — while FX is held (estimate)",
        soloOff: "solo off",
        outputMode:
          "output: master compressor — X drive · Y speed · + = sidechain (approx, browser audio only)",
        outputDrive: "master compressor drive {v} (approx)",
        outputSpeed: "master compressor speed {v} (approx)",
        sidechainMode:
          "sidechain — hold GROUP + pad = source sound · SHIFT + GROUP = destination · X length · Y shape (approx)",
        sidechainSource: "sidechain source {v}: its notes duck the destination",
        sidechainDest: "sidechain destination: group {v}",
        sidechainLength: "sidechain length {v} (approx)",
        sidechainShape: "sidechain shape {v} (approx)",
        sampleMode:
          "sample mode, source {v} — hold a pad to record (browser microphone, local sample only; approx)",
        sampleSource: "sample source: {v}",
        sampleSourceImpossible:
          "source {v} is not available in a browser — a web page cannot reach the unit's line-in / USB audio inputs or tell line from mic (Studio can only use the browser microphone or resample its own output)",
        sampleSourceMono: "sample source: {v} (approx: the browser records the take in mono)",
        sampleLevel: "input level {v} (approx)",
        sampleThreshold: "record threshold {v} — recording starts when the input is this loud (approx)",
        sampleRecording: "recording {v} while held — release to stop (local only)",
        sampleHandsFree:
          "hands-free sampling into {v} — SAMPLE stops · −/+ bars · PLAY resamples the pattern length (approx)",
        sampleStopped: "sampling stopped ({v})",
        sampleBars: "resample {v} bars on PLAY",
        samplePatternLength: "resample the pattern length on PLAY",
        sampleResample: "resampling {v} bars from the pattern start",
        sampleSaved: "{v} — local sample saved in this browser (not sent to the unit)",
        sampleEmpty: "nothing above the threshold was recorded",
        sampleDenied: "microphone not available — allow microphone access in the browser to sample",
        sampleUnsupported: "this browser cannot record audio here",
        tempoMatchListening:
          "tempo match: listening to the microphone — keep SAMPLE + TEMPO down while the music plays (approx)",
        tempoMatched: "tempo match: {v} BPM (approx estimate)",
        tempoMatchFailed: "tempo match: no clear beat found",
        chopMode:
          "CHOP {v} — GROUP = chop into that group · −/+ slices · hold GROUP + −/+ = equal/attack · X/Y slice edges (local sample, approx)",
        chopSlices: "{v} slices",
        chopModeEqual: "equal-length chop",
        chopModeAttack: "attack chop (cuts at the loudest transients, approx)",
        chopDone: "chopped {v} (local pad samples)",
        chopLive: "live chop: {v} cuts",
        chopEdge: "slice {v}",
        chopNoSample: "nothing to chop — pick a pad with a sample first",
      },
    },
    controls: {
      volume: {
        title: "VOLUME Knob",
        body: "Sets overall unit output gain.",
        combo: "Top-left knob · hardware speaker/line output",
        studio:
          "Drag vertically: master level of Studio's browser sound (approx; the manual does not describe this knob, inferred). Nothing is sent to a unit.",
      },
      sound: {
        title: "SOUND / EDIT",
        body: "Picks samples for the pads, or opens the 6 Sound Edit pages (sound, trim, envelope = attack / release, time, MIDI, mute group). Pitch is Knob Y in SOUND mode, not an edit page.",
        combo:
          "SOUND = pick sound (X level, Y pitch) · SHIFT + SOUND = 6-page Sound Edit · hold SHIFT + SOUND 2 s = save",
        studio:
          "Press = SOUND mode on the panel: pick a pad, −/+ changes its sound from Studio's sample catalog (SHIFT = ±10), hold SOUND + number pads types a number, hold a pad shows its name, X = amp, Y = pitch. SHIFT + SOUND = sound edit (6 pages via −/+; hold SHIFT + SOUND 2 s saves in this browser). SOUND-mode SHIFT + C / D copies / pastes pad sounds. Local sound only (approx): a connected unit's kit is not changed. The Sounds view is in the top navigation.",
      },
      main: {
        title: "MAIN / COMMIT",
        body: "Returns to Main performance view, or Commits the current Scene & duplicates it into a new variation.",
        combo:
          "MAIN = main view · hold MAIN + 1–9 = project · SHIFT + MAIN = Commit · MAIN + TEMPO = time signature",
        studio:
          "Press = MAIN mode (also leaves LOOP at the next bar). Hold MAIN + −/+ or two digits = scene (approx: Song page sections); hold MAIN + one pad 1–9 then release = local project slot (approx, never the unit's project); hold MAIN + ENTER = song list editor; SHIFT + MAIN = commit (save + duplicate the scene); MAIN + TEMPO = time signature (approx: stored, playback stays 4/4); hold ERASE + MAIN 2 s = clear / delete the scene.",
      },
      tempo: {
        title: "TEMPO / LOOP",
        body: "Tempo mode: X sets BPM (60–180), Y the metronome level; the time signature is MAIN + TEMPO. SHIFT + TEMPO is LOOP (capture a loop).",
        combo:
          "TEMPO + X = BPM, + Y = metronome volume · hold TEMPO + number pads = type BPM · SHIFT + TEMPO = Loop",
        studio:
          "Press to enter TEMPO mode (X = BPM 60–180, Y = metronome volume for the count-in, −/+ = BPM ±1); press again quickly to tap the tempo; hold TEMPO + number pads to type a BPM. SHIFT + TEMPO captures a loop as long as TEMPO stays down; in LOOP X slides it, Y sets its length, TEMPO leaves at once, MAIN at the next bar (approx: shown on the panel, Studio keeps playing the whole pattern).",
      },
      knobX: {
        title: "X Knob (first value of the mode)",
        body: "Its meaning follows the mode: TEMPO = BPM (60–180), TIMING = note interval, MAIN = input gain, SOUND = level, FX = effect parameter 1, CHOP = slice start.",
        combo: "Hold SHIFT while turning for fine steps",
        studio:
          "Drag vertically. Meaning follows the mode: TEMPO = BPM, TIMING = note interval, MAIN = input gain (approx, display only), SOUND = level, FX = effect parameter, SAMPLE = input level, CHOP = slice start (approx). Hold SHIFT for fine steps.",
      },
      knobY: {
        title: "Y Knob (second value of the mode)",
        body: "Its meaning follows the mode: TIMING = swing, TEMPO = metronome level, MAIN = FX send, SOUND = pitch, FX = effect parameter 2, CHOP = slice end.",
        combo: "Swing only applies to 1/8 and 1/16 · 50% = straight",
        studio:
          "Drag vertically. Meaning follows the mode: TIMING = swing, TEMPO = metronome volume (count-in), MAIN = FX send (display only, approx), SOUND = pitch, FX = effect parameter, SAMPLE = threshold, CHOP = slice end (approx).",
      },
      keys: {
        title: "KEYS Mode",
        body: "Spreads the selected sound across the 12 pads to play basslines or melodies. Whether the default is chromatic or scale-locked, and the pad layout, are not clear in the manual (Studio: chromatic, laid out from `.`, assumed).",
        combo:
          "Press a pad, then KEYS · hold KEYS + −/+ = octave, + X = key, + Y = scale, + pad = transpose · in KEYS mode hold TIMING + several pads = arpeggio (oneshot / legato only)",
        studio:
          "Select a pad, then press KEYS: the 12 pads play that sound at 12 pitches (local browser audio; layout C3–B3 inferred). Hold KEYS + −/+ = octave, + pad = transpose, + X = key, + Y = scale (mouse: long-press KEYS to keep it held, approx; or bind KEYS to a key). Recording stores the rhythm only (approx).",
      },
      fader: {
        title: "FADER Target",
        body: "Hold FADER and press a pad (see the print above the pads) to choose what the fader controls—12 parameters such as LEVEL, PITCH, LPF, HPF, →FX, ATK, REL.",
        combo: "Hold FADER + Pad = assign · Hold RECORD and move the fader = record fader moves",
        studio:
          "Hold FADER + pad = pick this group's parameter (pads 7 8 9 / 4 5 6 / 1 2 3 / . 0 ENTER = LEVEL PITCH TIME / LPF HPF →FX / ATK REL PAN / TUNE VEL MOD, inferred). Holding FADER blinks automated ones. SHIFT + FADER = RES / SET. ERASE + FADER (2 s) = erase automation, + pad = one parameter. Mouse: long-press FADER to keep it held (approx).",
      },
      faderSlider: {
        title: "Fader Slider",
        body: "Smooth vertical slider controlling the bound mix or filter target for the active Group.",
        combo: "Drag vertically or press Up/Down arrows",
        studio:
          "Moves the group's parameter in Studio's browser sound (LEVEL, PITCH, PAN, LPF, HPF; ATK/REL/TUNE/VEL approx; →FX = send into the browser FX (approx); TIME/MOD stored only). Hold RECORD = record automation (stopped: at the step). Hold GROUP = project volume. Hold SHIFT = fine.",
      },
      shift: {
        title: "SHIFT Modifier",
        body: "Unlocks secondary labels (EDIT, COMMIT, CHOP, CORRECT, OUTPUT, SYSTEM, LOOP) on the keys.",
        combo:
          "SHIFT + MAIN (Commit) · SHIFT + ERASE (System) · SHIFT + − (one bar back; hold to reach 1.1.1)",
        studio:
          "Hold it (mouse or bound key) while pressing another key. A single mouse click latches it for the next key (approx); every combo releases the latch.",
      },
      group: {
        title: "Group A / B / C / D",
        body: "Each Project has 4 Banks × 12 Pads: traditionally A = Drums, B = Bass, C = Melody, D = Loops.",
        combo:
          "Press A–D to switch bank (MIDI range C2–B5 not yet checked against the manual's MIDI page) · Hold + Fader = Mix",
        studio: "Switch visible 12-pad bank (links with Step Grid track hover).",
      },
      pad: {
        title: "4×3 Pressure Pads",
        body: "Pads arranged calculator-style (. / 0 / ENTER on the bottom row, 7 / 8 / 9 on top). Velocity is off until enabled in system settings (301); Punch-in FX read pad pressure.",
        combo: "Orange = triggered from Studio · Blue = pressed on physical EP-133",
        studio:
          "Click (or turn on Keys for 123/QWE/ASD/ZXC) to audition; with RECORD armed a click writes the pad at the current step. Computer Shift / Alt + click = accent, a pen reports pressure (approx).",
      },
      sample: {
        title: "SAMPLE / CHOP",
        body: "Records from Built-in Mic, Line-In, or USB Audio, and slices breaks via Auto/Manual Chop.",
        combo: "Press SAMPLE, then hold a Pad to record (release to stop) · SHIFT + SAMPLE = Chop",
        studio:
          "Press to enter sample mode (lamp blinks): hold a pad to record the browser microphone into it while held, tap again to hear it; SHIFT + pad = hands-free (SAMPLE stops; −/+ bars, PLAY resamples the pattern); −/+ = source (the manual's 9; only MIC and RSP = resample Studio's output work in a browser); X = input level, Y = threshold. SHIFT + SAMPLE = CHOP: GROUP chops into that group, −/+ slices, hold GROUP + −/+ = equal/attack, pads = live chop (the first press starts the sample; no pattern playback needed), X/Y = slice edges. Hold SAMPLE + TEMPO = tempo match. Approx: local samples in this browser only, never sent to the unit.",
      },
      timing: {
        title: "TIMING / CORRECT",
        body: "TIMING mode sets the note interval (8 values: 1/1, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T, 1/32) and swing; hold TIMING + a pad for Note Repeat; SHIFT + TIMING = Correct.",
        combo:
          "TIMING mode: X = note interval, Y = swing · hold TIMING + pad = Note Repeat · SHIFT + TIMING = CORRECT",
        studio:
          "Press to enter TIMING mode: X = note interval, Y = swing, − = quantize / + = free time (approx). Hold TIMING + pad = note repeat (mouse: long-press TIMING to keep it held, approx); TIMING → SHIFT + pad latches it; in KEYS mode hold TIMING + several pads = arpeggio.",
      },
      fx: {
        title: "FX / OUTPUT",
        body: "Assigns 6 master send FX (Delay, Reverb, Distortion, Chorus, Filter, Compressor) and triggers Punch-in FX 2.0.",
        combo:
          "Hold FX + Pad = Punch-in (FX + 1 = beat repeat) · while playing hold FX + GROUP = solo · SHIFT + FX = output (master compressor; + = sidechain)",
        studio:
          "Press to enter FX mode: −/+ = effect (delay, reverb, distortion, chorus, filter, compressor), X/Y = its two parameters, fader = this group's FX send. Hold FX + pads = punch-in FX (stackable; FX+1 = beat repeat, the other 11 are estimates), hold FX + GROUP while playing = solo. SHIFT + FX = output (master compressor X drive / Y speed), then + = sidechain. Approx: browser audio, sound differs from the unit.",
      },
      erase: {
        title: "ERASE / SYSTEM",
        body: "Erases pad hits, clears patterns, or enters System Settings (100–511 codes) with SHIFT.",
        combo:
          "Hold ERASE + Pad = erase · hold ERASE + GROUP = clear pattern · SHIFT + ERASE = System Settings",
        studio:
          "Hold it: + pad erases that pad's notes as they pass (playing) or, held ~1 s, all of them (TRK, stopped); + GROUP held ~1 s clears the pattern (PTN; hold times inferred). SHIFT + ERASE opens SYSTEM: type a code on the pads + ENTER, −/+ browse, SHIFT + ENTER back (approx: a local menu; nothing is applied or sent to a unit).",
      },
      minus: {
        title: "− Minus (Tempo / Prev)",
        body: "Decreases Tempo, steps backward in Step Sequencer, or scrolls down sound numbers.",
        combo: "SHIFT + − = one bar back; keep holding to reach 1.1.1",
        studio:
          "Depends on the mode: MAIN stopped = step cursor −1 (SHIFT = one bar, hold to repeat), TEMPO = BPM −1, TIMING = quantize, after RECORD = pattern length −1.",
      },
      plus: {
        title: "+ Plus (Tempo / Next)",
        body: "Increases Tempo, steps forward in Step Sequencer, or scrolls up sound numbers.",
        combo: "Hold RECORD + −/+ adds or removes a bar · Double: arm RECORD, then hold SHIFT + +",
        studio:
          "Depends on the mode: MAIN stopped = step cursor +1 (SHIFT = one bar, hold to repeat), TEMPO = BPM +1, TIMING = free time (approx), after RECORD = pattern length +1.",
      },
      record: {
        title: "RECORD",
        body: "Tapping RECORD then PLAY starts live recording after a 4-beat count-in; holding RECORD + Pad step-writes.",
        combo: "RECORD + PLAY = Live Rec · RECORD + Pad = Step Rec · RECORD + −/+ = Length",
        studio:
          "Click = arm (screen shows the bars; −/+ change the length); then PLAY = 4-beat count-in and record, RECORD + PLAY together = no count-in; stopped + armed, a pad writes at the step cursor (the arm stands in for the hold, approx); while playing RECORD = overdub; armed, ERASE then + = overwrite (inferred).",
      },
      play: {
        title: "PLAY / STOP",
        body: "Starts and stops current pattern playback immediately.",
        combo: "Spacebar shortcut",
        studio:
          "Play / stop; PLAY while recording stops and disarms. SHIFT + PLAY = from the start (approx: Studio always starts a pattern at its top).",
      },
    },
  },
  guideDrawer: {
    title: "EP-133 Interactive Lessons & Official Manual",
    subtitle: "Grounded in Teenage Engineering official EP-133 K.O. II guides",
    closeAria: "Close lessons & manual drawer",
    tabs: {
      lessons: "Lessons",
      workflow: "Workflow",
      screen: "Screen Atlas",
      combos: "Manual",
    },
    progressLabel: "Beginner progress",
    loadDemo: "Load lesson demo & try it",
    loadDemoLoaded: "Lesson demo loaded! Press Space or Play to listen.",
    jumpView: "Open view",
    markDone: "Mark done",
    doneBadge: "Completed",
    workflowIntro:
      "Everything inside EP-133 follows a clear 5-level hierarchy. Click any node below to see how it maps to KOII Studio:",
    screenIntro:
      "Hover or click any chip below to light up that exact Super Segment zone on the EP-133 display and read its meaning.",
    howToTriggerLabel: "How to trigger",
    screenCategories: {
      mode: "Modes & Readouts",
      group: "Groups A–D & Voice Meters",
      transport: "Transport, Keys & Fader",
      io: "FX, Knobs & Connections",
    },
    searchPlaceholder: "Search combos, Reverb, Velocity, System codes (e.g. 301)…",
    noMatches: "No official guide entries match your search.",
    categoryAll: "All",
    categoryRecord: "Workflow & Rec",
    categoryEdit: "Edit & Chop",
    categoryFx: "6 Master FX",
    categorySystem: "System Codes",
  },
  sampleBank: {
    title: "Built-in Sample Bank",
    subtitle: "CC0-1.0 public domain & MIT synth kits for browser playback",
    closeAria: "Close sample bank drawer",
    samplesCount: "samples",
    loading: "Loading sample catalog…",
    unavailable: "Could not load sample catalog.",
    kitsHeading: "5 Complete 48-Pad Kit Presets",
    assignToPad: "Target pad",
    resetOverrides: "Reset",
    revertPad: "Revert",
    audition: "Play",
    assigned: "Assigned",
    searchPlaceholder: "Search kicks, snares, piano, bass, sax, 808…",
    noMatches: "No samples match your search.",
    categories: {
      all: "All",
      kicks: "Kicks",
      snares: "Snares",
      hats: "Hats & Cym",
      toms: "Toms",
      percussion: "Percussion",
      bass: "Bass",
      keys: "Keys",
      winds_strings: "Winds & Strings",
      fx: "FX",
    },
  },
  sidebar: {
    workspace: "Workspace",
    audioDevice: "Device & Audio",
    tools: "Studio Tools",
    collapse: "Collapse sidebar",
    expand: "Expand sidebar",
    openMenu: "Open navigation",
  },
  soundsTabs: {
    studio: "Pad Map & Designer",
    bank: "Built-in 222 Library",
    packs: "Device Samples & Packs",
  },
  remoteMcp: {
    title: "Remote MCP Bridge",
    subtitle: "Let Codex, Claude Code, or Cursor control this Studio tab and USB EP-133",
    closeAria: "Close Remote MCP drawer",
    statusConnected: "Connected",
    statusConnecting: "Connecting",
    statusDisconnected: "Offline",
    statusError: "Error",
    connectBtn: "Connect Relay",
    disconnectBtn: "Disconnect",
    keepTabHint:
      "Keep this browser tab open while an external Agent runs tools. Audio timing stays 100% local in the browser.",
    relayUrlLabel: "Cloudflare Relay Server URL",
    endpointLabel: "Remote MCP Endpoint (HTTP)",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    rotateBtn: "Rotate Token",
    rotateHint: "Generate a fresh session token and invalidate the old URL",
    clientSetupLabel: "Agent Quick Setup",
    allowWritesLabel: "Allow Hardware Writes",
    allowWritesDesc:
      "Permit external agents to assign pads or upload samples to connected USB EP-133 hardware.",
    writesOn: "Allowed",
    writesOff: "Blocked",
    recentCallsLabel: "Recent Tool Calls",
    clearCallsBtn: "Clear",
    noCallsYet: "No Remote MCP calls recorded in this session yet.",
  },
  learn: {
    tocToggle: "Contents",
    tocTitle: "Official OS 2.5 Guide",
    builtInTocTitle: "EP-133 Interactive Course",
    sourceOfficial: "Official Local",
    sourceBuiltIn: "Built-in",
    searchPlaceholder: "Filter chapters or topics…",
    quickStartLabel: "Quick Start",
    prevChapter: "Previous",
    nextChapter: "Next",
    officialSource: "Official Page",
    loading: "Loading tutorial chapter…",
    unavailableTitle: "Local Official Guide Mirror Not Loaded",
    unavailableBody:
      "The local EP-133 OS 2.5 documentation directory (docs/.local/ep133-reference/) is only served in Vite dev or preview mode. You can open the built-in manual instead.",
    openBuiltInGuide: "Open Built-in Manual",
    noMatches: "No chapters match your search.",
    chapterCount: "chapters",
    archetypes: {
      hub: "Chapter Hub",
      "step-flow": "Step-by-step",
      "table-ref": "Reference Table",
      "topic-cards": "Topic Guide",
      "simple-note": "Focused Note",
    },
    stepMode: "Steps",
    fullMode: "Full Page",
    prevStep: "Prev Step",
    nextStep: "Next Step",
    markDone: "Mark Done",
    doneBadge: "Done",
    completedCount: "Completed",
    reverseLookup: "Inspect Key → Chapter",
    reverseLookupHint: "Click any key on the EP-133 left panel to jump to its official chapter.",
    reverseLookupJumped: "Jumped to chapter",
    dismissNotice: "Dismiss",
    tableFilterPlaceholder: "Filter table rows…",
    noTableMatches: "No rows match this filter.",
    tableRowHighlightHint: "Click any row below to highlight its keys on the left EP-133.",
    midiTableHint: "Click any row below to highlight and audition that pad on the left unit.",
    childChapters: "Subsections",
    noControlsHint: "No specific hardware key combo detected for this section.",
    theoryLabel: "Beginner Concept Note",
    demosLabel: "Audio Comparison Demo",
    stopDemo: "Stop Demo",
    verifyReady: "Waiting for hardware or virtual action",
    verifyPassed: "Verified",
    verifyPendingHits: "Recorded hits",
    usbConnected: "USB Hardware",
    usbSimulator: "Simulator",
    projectPrefix: "P.",
    groupPrefix: "Group",
    padsLoaded: "pads loaded",
    switchToEmptyProject: "Switch to empty P.06",
  },
  keymap: {
    open: "Key mapping",
    title: "Computer key mapping",
    close: "Close",
    presetNumpad: "Numpad",
    presetLetters: "Letter keys",
    reset: "Restore default",
    exportJson: "Export JSON",
    importJson: "Import JSON",
    importFailed: "Couldn't read that file — key mapping unchanged.",
    importDone: "Key mapping imported.",
    accentLabel: "Accent modifier",
    accentShift: "Shift",
    accentAlt: "Alt / Option",
    sectionPads: "Pads",
    sectionGroups: "Groups A–D",
    sectionFunctions: "Panel keys",
    functionsHint:
      "Unbound by default so they never collide with playing. SHIFT follows the key: held while you hold it.",
    record: "Record",
    recording: "Press a key… (Esc cancels)",
    clear: "Clear",
    unbound: "—",
    conflict: "{key} is already bound to {action}.",
    overwrite: "Overwrite",
    cancel: "Cancel",
    reserved: "{key} is reserved for an app shortcut.",
    removeKey: "Remove {key}",
    padName: "Pad {pad}",
    groupName: "Group {group}",
    holdSuffix: "(hold)",
    tempoPlus: "+ (TEMPO +1)",
    tempoMinus: "− (TEMPO −1)",
  },
  appearance: {
    title: "Appearance",
    open: "Appearance settings",
    theme: "Theme",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    zoom: "Zoom",
    zoomReset: "Reset to 100%",
    zoomHint: "Shortcut: Ctrl/⌘ + / − / 0",
  },
  panelSize: {
    resizeUnitColumn: "Drag to resize the EP-133 column",
    resizeHint: "Arrow keys adjust, Home/End jump to min/max, double-click resets",
    enterPerformance: "Performance mode",
    exitPerformance: "Exit performance mode (Esc)",
  },
  auditFixes: {
    renameTitle: "Rename track",
    renameLabel: "New name for {name}",
    renameConfirm: "Rename",
    renameCancel: "Cancel",
    renameInvalid: "Use letters, digits, dot, dash or underscore, starting with a letter or digit.",
    inspectorPlaceholder: "Tap or hover a control on the unit to see what it does.",
  },
};
