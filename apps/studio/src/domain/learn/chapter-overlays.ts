import type { ChapterOverlay } from "@/domain/learn/types";

const DEMO_FOUR_ON_FLOOR = `@bpm 116
@swing 50
@grid 1/16

kick:  X...|X...|X...|X...`;

const DEMO_FOUR_ON_FLOOR_WITH_BACKBEAT = `@bpm 116
@swing 50
@grid 1/16

kick:  X...|X...|X...|X...
snare: ....|X...|....|X...`;

const DEMO_DRUM_PLUS_BASS = `@bpm 112
@swing 52
@grid 1/16

kick:  X...|..x.|X...|....
snare: ....|X...|....|X...
hat:   x.x.|x.x.|x.x.|x.x.
bass:  x...|..x.|....|x..o`;

const DEMO_FULL_BEAT = `@bpm 112
@swing 54
@grid 1/16

kick:  X...|..x.|X...|....
snare: ....|X...|....|X...
hat:   x.x.|x.x.|x.x.|x.x.
bass:  x...|..x.|....|x..o
keys:  ..x.|....|.x..|..x.`;

const DEMO_TIMING_EIGHTH = `@bpm 108
@swing 50
@grid 1/8

kick:  X...|X...|X...|X...
snare: ....|X...|....|X...
hat:   x.o.|x.o.|x.o.|x.o.`;

const DEMO_TIMING_SIXTEENTH = `@bpm 108
@swing 50
@grid 1/16

kick:  X...|X...|X...|X...
snare: ....|X...|....|X...
hat:   xxxx|xxxx|xxxx|xxxx`;

const DEMO_SWING_50 = `@bpm 96
@swing 50
@grid 1/16

kick:  X..o|..x.|X...|..o.
snare: ....|X...|....|X...
hat:   x.x.|x.x.|x.x.|x.x.`;

const DEMO_SWING_62 = `@bpm 96
@swing 62
@grid 1/16

kick:  X..o|..x.|X...|..o.
snare: ....|X...|....|X...
hat:   x.x.|x.x.|x.x.|x.x.`;

const DEMO_NOTE_REPEAT_HAT = `@bpm 114
@swing 52
@grid 1/16

kick:  X...|..x.|X...|....
snare: ....|X...|....|X...
hat:   xxxx|xxox|xxxx|xXxx`;

const DEMO_KEYS_CHORD_STAB = `@bpm 110
@swing 54
@grid 1/16

kick:  X...|..x.|X...|....
snare: ....|X...|....|X...
bass:  X...|..x.|....|x..o
keys:  ..x.|..o.|..x.|.x..`;

const DEMO_FLAT_DYNAMICS = `@bpm 104
@swing 50
@grid 1/16

kick:  X...|X...|X...|X...
snare: ....|X...|....|X...
hat:   XXXX|XXXX|XXXX|XXXX`;

/** Chapter 12 §5: the flat demo with only the hi-hat velocities reshaped (loud · soft · medium · soft). */
const DEMO_LANE_SHAPED_HATS = `@bpm 104
@swing 50
@grid 1/16

kick:  X...|X...|X...|X...
snare: ....|X...|....|X...
hat:   Xo5o|Xo5o|Xo5o|Xo5o`;

const DEMO_HUMAN_GROOVE = `@bpm 104
@swing 58
@grid 1/16

kick:  X...|..o.|X...|....
snare: ....|X..o|....|X.o.
hat:   Xoxx|Xoxx|Xoxx|XoXx`;

const DEMO_FX_SWEEP_TURNAROUND = `@bpm 118
@swing 53
@grid 1/16

kick:  X...|..x.|X...|....
snare: ....|X...|....|X.xx
hat:   x.x.|x.x.|x.xx|xXxx
perc:  ..o.|....|..o.|xxoX`;

export const CHAPTER_7_1_OVERLAY: ChapterOverlay = {
  chapterId: "7.1",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [
        { id: "MAIN", intent: "hold" },
        { id: "PAD_6", intent: "press" },
      ],
      screenPreview: {
        digits: "P.06",
        activeMode: "main",
        caption:
          "按住 MAIN + 6（鼠标：长按 MAIN 锁住，近似）切到 6 号工程；Studio 里是本机工程暂存格，不切真机（近似）",
        captionEn:
          "Hold MAIN + 6 (mouse: long-press MAIN to keep it held, approx.) to switch to project 6; in Studio this is a local project slot and the unit's project is not switched (approx.)",
      },
      theoryNote: {
        title: "为什么要从空项目（6–9）开始？",
        titleEn: "Why start from an empty project (6–9)?",
        body: "常见说法是出厂 1–5 号放了示范曲、6–9 号为空（手册未载，待实机核对）。选一个空工程可以避免误改既有内容。",
        bodyEn:
          "It is often said that projects 1–5 ship with demo songs and 6–9 are empty (not in the manual — assumed, verify on the unit). Picking an empty project keeps you from overwriting existing material.",
      },
      verify: { kind: "device_project", min: 6, max: 9 },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [
        { id: "SOUND", intent: "press" },
        { id: "GROUP_A", intent: "press" },
        { id: "PAD_DOT", intent: "press" },
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "014",
        activeMode: "sound",
        caption: "SOUND 浏览模式：数字代表当前打击垫选中的机内采样编号",
        captionEn: "SOUND browse mode: the number is the built-in sample assigned to the selected pad",
      },
      theoryNote: {
        title: "先选底鼓、军鼓与踩镲三件核心",
        titleEn: "Start with the three essentials: kick, snare and hi-hat",
        body: "新手不需要一下子填满 12 个垫子：通常在 A 组 . 放底鼓（Kick）、1 放军鼓（Snare）、4 放踩镲（Hi-Hat），就足够搭出大多数现代流行或嘻哈鼓点。",
        bodyEn:
          "You don't need to fill all 12 pads at once: a kick on Group A pad ., a snare on 1 and a hi-hat on 4 are enough to build most modern pop or hip-hop beats.",
      },
      verify: { kind: "device_pad_sound_changed", pad: "A." },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "GROUP_A", intent: "press" },
        { id: "GROUP_B", intent: "press" },
        { id: "GROUP_C", intent: "press" },
        { id: "GROUP_D", intent: "press" },
      ],
      screenPreview: {
        digits: "042",
        activeMode: "sound",
        caption: "A=鼓组 / B=贝斯 / C=旋律 / D=循环与自录采样",
        captionEn: "A = drums / B = bass / C = melody / D = loops and your own samples",
      },
      theoryNote: {
        title: "按音高与职责分清四个 Group",
        titleEn: "Split the four groups by pitch range and role",
        body: "同一时刻每组内部是 12 个独立通道，但分开 A/B/C/D 四组后，后续可以用左侧推子分别控制整组音量，也可以在 Scene 里单独静音某一组来做段落变化。",
        bodyEn:
          "Each group has 12 independent pads, and keeping drums, bass, melody and samples in groups A/B/C/D means you can later set each group's level with the fader, or mute a whole group in a Scene to change sections.",
      },
      verify: { kind: "device_group", group: "B" },
    },
    {
      stepAnchor: "step-4",
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "主界面显示当前「小节 . 拍 . 步」位置，默认从 1.1.1 起步",
        captionEn: "The main screen shows the BAR . BEAT . STEP position, starting at 1.1.1",
      },
      theoryNote: {
        title: "怎么读懂 1.1.1 坐标",
        titleEn: "How to read the 1.1.1 position",
        body: "第一位是第几小节（Bar），第二位是该小节的第几拍（Beat，常见 4/4 拍共 4 拍），第三位是拍内的细分步进位置（Step）。",
        bodyEn:
          "The first number is the bar, the second is the beat within that bar (4 beats in common 4/4 time), and the third is the step subdivision within the beat.",
      },
      verify: { kind: "virtual_control_action", controls: ["MAIN"] },
    },
    {
      stepAnchor: "step-5",
      screenPreview: {
        digits: "rEc",
        activeMode: "main",
        caption: "先点 RECORD 再点 PLAY：4 拍预备拍后开始录音；两键同时按＝没有预备拍直接录",
        captionEn:
          "Press RECORD, then PLAY: recording starts after a 4-beat count-in; pressing both together records straight away with no count-in",
      },
      theoryNote: {
        title: "为什么会有四拍预备拍（Count-in）？",
        titleEn: "Why is there a four-beat count-in?",
        body: "那四下滴答声帮你提前对准速度心里默数「1-2-3-4」，保证你第一下敲底鼓时正好落在大拍第 1 拍上，不会总慢半拍。",
        bodyEn:
          'The four clicks let you lock onto the tempo and count "1-2-3-4" in your head, so your first kick lands right on beat 1 instead of half a beat late.',
      },
      demos: [
        {
          id: "7.1-live-drums",
          label: "示范：经典四踩 + 反拍军鼓",
          labelEn: "Demo: classic four-on-the-floor + backbeat snare",
          bpm: 116,
          swing: 50,
          notationText: DEMO_FOUR_ON_FLOOR_WITH_BACKBEAT,
        },
      ],
      verify: { kind: "device_pad_hit", count: 4 },
    },
    {
      stepAnchor: "step-6",
      controlsOverride: [
        { id: "RECORD", intent: "hold" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "2",
        activeMode: "main",
        caption:
          "按住 RECORD + 点按 +（鼠标：长按 RECORD 锁住，近似；或先点 RECORD 待命再点 +）一次加一小节，屏幕显示小节数",
        captionEn:
          "Hold RECORD + press + (mouse: long-press RECORD to keep it held, approx.; or press RECORD once to arm, then +) to add one bar at a time; the screen shows the bar count",
      },
      verify: { kind: "panel_combo", hold: ["RECORD"], press: ["PLUS"] },
    },
    {
      stepAnchor: "step-7",
      controlsOverride: [
        { id: "GROUP_B", intent: "press" },
        { id: "KEYS", intent: "press" },
      ],
      screenPreview: {
        digits: "C3",
        activeMode: "keys",
        caption: "先按一个打击垫（选中音色）再按 KEYS：12 个打击垫用这个音色的不同音高发声",
        captionEn:
          "Press a pad first (to pick the sound), then KEYS: the 12 pads play that sound at different pitches",
      },
      theoryNote: {
        title: "KEYS 模式是怎么弹贝斯和旋律的？",
        titleEn: "How does KEYS mode play bass and melodies?",
        body: "平时每枚打击垫放不同音色；先按一个打击垫再开 KEYS，12 枚打击垫就变成这个音色的 12 个音高（预设半音阶，C3 起排列为推定）。按住 KEYS + −／+ 换八度，按住 KEYS + Y 换音阶。",
        bodyEn:
          "Normally each pad holds a different sound; press a pad and then KEYS, and the 12 pads become 12 pitches of that sound (chromatic by default; the layout from C3 is assumed — verify on the unit). Hold KEYS + − / + to change octave, hold KEYS + Y to change scale.",
      },
      verify: { kind: "device_group", group: "B" },
    },
    {
      stepAnchor: "step-8",
      screenPreview: {
        digits: "rEc",
        activeMode: "main",
        caption: "先 PLAY 跟着鼓点练习贝斯走向，找准后再 RECORD + PLAY 写入",
        captionEn:
          "Press PLAY and practise the bass line over the drums; once it feels right, record it with RECORD + PLAY",
      },
      demos: [
        {
          id: "7.1-drum-bass",
          label: "示范：鼓组配合简单贝斯线",
          labelEn: "Demo: drums with a simple bass line",
          bpm: 112,
          swing: 52,
          notationText: DEMO_DRUM_PLUS_BASS,
        },
      ],
      verify: { kind: "manual" },
    },
    {
      stepAnchor: "step-9",
      controlsOverride: [
        { id: "GROUP_C", intent: "press" },
        { id: "KEYS", intent: "press" },
      ],
      screenPreview: {
        digits: "C3",
        activeMode: "keys",
        caption: "切到 C 组，先按一个旋律音色的打击垫，再按 KEYS",
        captionEn: "Switch to Group C, press a pad with a melodic sound, then press KEYS",
      },
      verify: { kind: "device_group", group: "C" },
    },
    {
      stepAnchor: "step-10",
      screenPreview: {
        digits: "rEc",
        activeMode: "main",
        caption: "在鼓组与贝斯的底子上叠加 1–2 个短乐句即可，留出呼吸空间",
        captionEn: "One or two short phrases over the drums and bass are enough — leave room to breathe",
      },
      demos: [
        {
          id: "7.1-full-loop",
          label: "示范：鼓 + 贝斯 + 旋律三声部",
          labelEn: "Demo: drums + bass + melody, three parts",
          bpm: 112,
          swing: 54,
          notationText: DEMO_FULL_BEAT,
        },
      ],
      verify: { kind: "manual" },
    },
    {
      stepAnchor: "step-11",
      controlsOverride: [
        { id: "GROUP_D", intent: "press" },
        { id: "SAMPLE", intent: "press" },
      ],
      screenPreview: {
        digits: "SMP",
        activeMode: null,
        caption: "D 组进入 SAMPLE 准备录音（Studio 只能用浏览器麦克风或重录自己的输出，近似）",
        captionEn:
          "Group D enters SAMPLE, ready to record (Studio can only use the browser microphone or resample its own output, approx.)",
      },
      verify: { kind: "device_group", group: "D" },
    },
    {
      stepAnchor: "step-12",
      controlsOverride: [{ id: "PAD_DOT", intent: "hold" }],
      screenPreview: {
        digits: "rEc",
        activeMode: null,
        caption: "按住空打击垫即开始采样，松手结束（Studio：存成本机浏览器的样本，不传到真机）",
        captionEn:
          "Hold an empty pad to start sampling, release to stop (Studio: stored as a local browser sample, never sent to the unit)",
      },
      verify: { kind: "manual" },
    },
    {
      stepAnchor: "step-13",
      controlsOverride: [{ id: "MAIN", intent: "press" }],
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "回到 MAIN 主界面，把刚录好的采样录入当前节拍",
        captionEn: "Return to the MAIN screen and play the new sample into the current beat",
      },
      verify: { kind: "virtual_control_action", controls: ["MAIN"] },
    },
    {
      stepAnchor: "step-14",
      controlsOverride: [
        { id: "FX", intent: "press" },
        { id: "FADER_SLIDER", intent: "slide" },
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "dLY",
        activeMode: "fx",
        caption: "按 FX 进 FX 模式：− / + 换主效果，X / Y 调参数，推子＝这组送进效果的量（音色近似）",
        captionEn:
          "Press FX to enter FX mode: − / + change the master effect, X / Y adjust its parameters, the fader sets how much of this group is sent to the effect (sound approx.)",
      },
      verify: { kind: "panel_sequence", steps: ["FX", "PLUS"] },
    },
    {
      stepAnchor: "step-15",
      controlsOverride: [
        { id: "PLAY", intent: "press" },
        { id: "FX", intent: "hold" },
        { id: "PAD_1", intent: "press" },
      ],
      screenPreview: {
        digits: "dLY",
        activeMode: "fx",
        caption: "播放时按住 FX（鼠标：长按 FX 锁住，近似）再按 1＝beat repeat；其余打击垫的效果为推定",
        captionEn:
          "While playing, hold FX (mouse: long-press FX to keep it held, approx.) and press 1 = beat repeat; the effects on the other pads are assumed — verify on the unit",
      },
      verify: { kind: "panel_combo", hold: ["FX"], press: ["PAD_1"] },
    },
    {
      stepAnchor: "step-16",
      controlsOverride: [
        { id: "SHIFT", intent: "hold" },
        { id: "MAIN", intent: "press" },
      ],
      screenPreview: {
        digits: "Cmt",
        activeMode: "main",
        caption: "SHIFT + MAIN (COMMIT)：把当前片段定格为一幕 Scene，并复制到下一幕",
        captionEn:
          "SHIFT + MAIN (COMMIT): fixes the current pattern as a Scene and copies it to the next Scene",
      },
      theoryNote: {
        title: "Commit 是复制分镜，不是「保存后清零」",
        titleEn: "COMMIT copies the Scene — it does not save and wipe",
        body: "按下 SHIFT + MAIN 后，机器会把刚才录好的 Scene 保存进工程，同时复制出一模一样的新 Scene 让你继续加料或做变奏，前面那段会完整保留下来。",
        bodyEn:
          "After SHIFT + MAIN, the unit stores the Scene you just recorded in the project and makes an identical copy for you to keep adding to or vary; the earlier section is kept intact.",
      },
      verify: { kind: "panel_combo", hold: ["SHIFT"], press: ["MAIN"] },
    },
  ],
};

export const CHAPTER_7_2_OVERLAY: ChapterOverlay = {
  chapterId: "7.2",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [
        { id: "MAIN", intent: "hold" },
        { id: "PAD_6", intent: "press" },
      ],
      screenPreview: {
        digits: "P.06",
        activeMode: "main",
        caption: "按住 MAIN + 6（鼠标：长按 MAIN 锁住，近似）切到 6 号工程；Studio 里是本机暂存格（近似）",
        captionEn:
          "Hold MAIN + 6 (mouse: long-press MAIN to keep it held, approx.) to switch to project 6; in Studio this is a local slot (approx.)",
      },
      theoryNote: {
        title: "实时录制 vs 步进音序有什么区别？",
        titleEn: "Live recording vs step entry — what's the difference?",
        body: "7.1 是「跟着节拍器用手指实时打」；7.2 是「先把时间切成一格一格的坐标，一格格精准放进声音」。对节奏感还在培养中的新手，步进音序零门槛且最稳。",
        bodyEn:
          "7.1 has you play by hand along with the metronome; 7.2 cuts time into a grid of positions and places each sound precisely on a step. If your sense of rhythm is still developing, step entry is the easiest and steadiest way in.",
      },
      verify: { kind: "device_project", min: 6, max: 9 },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [
        { id: "SOUND", intent: "press" },
        { id: "GROUP_A", intent: "press" },
        { id: "PAD_DOT", intent: "press" },
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "014",
        activeMode: "sound",
        caption: "在 SOUND 下选中 A 组某枚打击垫，用 − / + 挑选采样",
        captionEn: "In SOUND, select a pad in Group A and choose a sample with − / +",
      },
      verify: { kind: "device_pad_sound_changed", pad: "A." },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "GROUP_A", intent: "press" },
        { id: "GROUP_B", intent: "press" },
        { id: "GROUP_C", intent: "press" },
        { id: "GROUP_D", intent: "press" },
      ],
      screenPreview: {
        digits: "042",
        activeMode: "sound",
        caption: "按鼓（A）/ 贝斯（B）/ 旋律（C）/ 采样（D）分工装填声部",
        captionEn: "Load the parts by role: drums (A) / bass (B) / melody (C) / samples (D)",
      },
      verify: { kind: "device_group", group: "A" },
    },
    {
      stepAnchor: "step-4",
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "按 MAIN 回到步进位置坐标视图，准备精准放音符",
        captionEn: "Press MAIN to return to the step-position view, ready to place notes precisely",
      },
      verify: { kind: "virtual_control_action", controls: ["MAIN"] },
    },
    {
      stepAnchor: "step-5",
      controlsOverride: [
        { id: "SHIFT", intent: "hold" },
        { id: "MINUS", intent: "press" },
      ],
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "SHIFT + − 一次退一小节；按住不放会连续退，直到 1.1.1",
        captionEn: "SHIFT + − goes back one bar per press; hold it to keep going back, down to 1.1.1",
      },
      verify: { kind: "panel_combo", hold: ["SHIFT"], press: ["MINUS"] },
    },
    {
      stepAnchor: "step-6",
      controlsOverride: [
        { id: "RECORD", intent: "hold" },
        { id: "PAD_DOT", intent: "press" },
      ],
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "按住 RECORD 同时点按目标打击垫，就把该音色盖章写进当前这一步",
        captionEn: "Hold RECORD and press the target pad to stamp that sound onto the current step",
      },
      verify: { kind: "panel_combo", hold: ["RECORD"], press: ["PAD_DOT"] },
    },
    {
      stepAnchor: "step-7",
      controlsOverride: [
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "1.2.1",
        activeMode: "main",
        caption: "短按 − / + 在步进网格中前后挪动步子位置",
        captionEn: "Tap − / + to move the step position back and forth in the step grid",
      },
      verify: { kind: "virtual_control_action", controls: ["PLUS"] },
    },
    {
      stepAnchor: "step-8",
      controlsOverride: [
        { id: "RECORD", intent: "hold" },
        { id: "PAD_DOT", intent: "press" },
        { id: "PAD_1", intent: "press" },
      ],
      screenPreview: {
        digits: "1.2.1",
        activeMode: "main",
        caption: "底鼓放 1.1.1 / 1.2.1 / 1.3.1 / 1.4.1，军鼓放 1.2.1 与 1.4.1",
        captionEn: "Kick on 1.1.1 / 1.2.1 / 1.3.1 / 1.4.1, snare on 1.2.1 and 1.4.1",
      },
      theoryNote: {
        title: "5 秒听懂「四踩（Four-on-the-Floor）」与「反拍（Backbeat）」",
        titleEn: "Hear four-on-the-floor and backbeat in 5 seconds",
        body: "1、2、3、4 每一整拍都敲底鼓叫「四踩」，带来稳步推进感；把军鼓放在第 2、4 拍而不是 1、3 拍，就是「反拍」，人听起来会自然点头。",
        bodyEn:
          "A kick on every beat — 1, 2, 3, 4 — is called four-on-the-floor and gives a steady forward drive; putting the snare on beats 2 and 4 instead of 1 and 3 is the backbeat, the thing that makes people nod along.",
      },
      demos: [
        {
          id: "7.2-four-on-floor",
          label: "A：只有四踩底鼓（1.1 / 1.2 / 1.3 / 1.4）",
          labelEn: "A: four-on-the-floor kick only (1.1 / 1.2 / 1.3 / 1.4)",
          bpm: 116,
          swing: 50,
          notationText: DEMO_FOUR_ON_FLOOR,
        },
        {
          id: "7.2-backbeat",
          label: "B：加上 2、4 拍反拍军鼓",
          labelEn: "B: add the backbeat snare on beats 2 and 4",
          bpm: 116,
          swing: 50,
          notationText: DEMO_FOUR_ON_FLOOR_WITH_BACKBEAT,
        },
      ],
      verify: { kind: "device_pad_hit", count: 4 },
    },
    {
      stepAnchor: "step-9",
      controlsOverride: [
        { id: "TIMING", intent: "press" },
        { id: "KNOB_X", intent: "turn" },
      ],
      screenPreview: {
        digits: "16",
        activeMode: null,
        caption: "按 TIMING 后转动 X，在 8 种格值间切换（1/1、1/2、1/4、1/8、1/8T、1/16、1/16T、1/32）",
        captionEn:
          "Press TIMING, then turn X to step through the 8 note intervals (1/1, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T, 1/32)",
      },
      theoryNote: {
        title: "步进时值（1/8 vs 1/16 vs 三连音）是什么？",
        titleEn: "What is a note interval (1/8 vs 1/16 vs triplets)?",
        body: "时值决定一小节被切成几份：1/8 一拍分 2 格（适合快速写骨架）；1/16 一拍分 4 格（最常用）；带 T 的三连音（1/8T / 1/16T）适合 Shuffle 或 Trap 滚奏。",
        bodyEn:
          "The note interval sets how finely a bar is divided: 1/8 gives 2 steps per beat (good for sketching the skeleton quickly); 1/16 gives 4 steps per beat (the most common); the triplet intervals marked T (1/8T / 1/16T) suit shuffles and trap rolls.",
      },
      demos: [
        {
          id: "7.2-timing-8th",
          label: "A：1/8 步进网格（每拍 2 下踩镲）",
          labelEn: "A: 1/8 step grid (2 hi-hats per beat)",
          bpm: 108,
          swing: 50,
          notationText: DEMO_TIMING_EIGHTH,
        },
        {
          id: "7.2-timing-16th",
          label: "B：1/16 步进网格（每拍 4 下踩镲）",
          labelEn: "B: 1/16 step grid (4 hi-hats per beat)",
          bpm: 108,
          swing: 50,
          notationText: DEMO_TIMING_SIXTEENTH,
        },
      ],
      verify: { kind: "panel_sequence", steps: ["TIMING", "KNOB_X"] },
    },
    {
      stepAnchor: "step-10",
      controlsOverride: [
        { id: "TIMING", intent: "press" },
        { id: "KNOB_Y", intent: "turn" },
      ],
      screenPreview: {
        digits: "62",
        activeMode: null,
        caption: "按 TIMING 后转动 Y 调 Swing（只对 1/8 与 1/16 生效；Studio 范围 50–75 为推定）",
        captionEn:
          "Press TIMING, then turn Y to set swing (only applies to 1/8 and 1/16; Studio's 50–75 range is assumed — verify on the unit)",
      },
      theoryNote: {
        title: "为什么电脑写的鼓总有点机械？试试把 Swing 扭到 62%",
        titleEn: "Why do programmed drums sound a bit mechanical? Try swing at 62%",
        body: "Swing = 50% 表示正拍与偶数半拍完全平分；增大 Swing 会把双数十六分音符稍微往后拖一点点（比如 62%），鼓组立刻多出真人的摇摆呼吸感。",
        bodyEn:
          "Swing at 50% splits the on-beat and off-beat steps exactly evenly; raising swing pushes the even-numbered sixteenths slightly later (for example 62%), and the groove immediately gains a human, swinging feel.",
      },
      demos: [
        {
          id: "7.2-swing-50",
          label: "A：Swing 50%（完全均分机械感）",
          labelEn: "A: swing 50% (perfectly even, mechanical)",
          bpm: 96,
          swing: 50,
          notationText: DEMO_SWING_50,
        },
        {
          id: "7.2-swing-62",
          label: "B：Swing 62%（Lo-Fi / Boom Bap 摇摆感）",
          labelEn: "B: swing 62% (lo-fi / boom bap swing)",
          bpm: 96,
          swing: 62,
          notationText: DEMO_SWING_62,
        },
      ],
      verify: { kind: "panel_sequence", steps: ["TIMING", "KNOB_Y"] },
    },
    {
      stepAnchor: "step-11",
      controlsOverride: [
        { id: "TIMING", intent: "hold" },
        { id: "PAD_4", intent: "hold" },
      ],
      screenPreview: {
        digits: "16",
        activeMode: null,
        caption: "按住 TIMING 再按住 4（鼠标：长按 TIMING 锁住，近似），按当前格值连发",
        captionEn:
          "Hold TIMING, then hold 4 (mouse: long-press TIMING to keep it held, approx.) to repeat at the current note interval",
      },
      demos: [
        {
          id: "7.2-note-repeat",
          label: "示范：Note Repeat 连续踩镲滚奏",
          labelEn: "Demo: note repeat hi-hat roll",
          bpm: 114,
          swing: 52,
          notationText: DEMO_NOTE_REPEAT_HAT,
        },
      ],
      verify: { kind: "panel_combo", hold: ["TIMING"], press: ["PAD_4"] },
    },
    {
      stepAnchor: "step-12",
      controlsOverride: [
        { id: "RECORD", intent: "hold" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "2",
        activeMode: "main",
        caption: "按住 RECORD + 点按 + 一次加一小节，屏幕显示小节数",
        captionEn: "Hold RECORD + press + to add one bar at a time; the screen shows the bar count",
      },
      verify: { kind: "panel_combo", hold: ["RECORD"], press: ["PLUS"] },
    },
    {
      stepAnchor: "step-13",
      controlsOverride: [
        { id: "GROUP_B", intent: "press" },
        { id: "KEYS", intent: "press" },
      ],
      screenPreview: {
        digits: "C3",
        activeMode: "keys",
        caption: "选 B 组，先按贝斯音色的打击垫再按 KEYS，12 个打击垫变成它的音高",
        captionEn: "Select Group B, press a pad with a bass sound, then KEYS: the 12 pads become its pitches",
      },
      verify: { kind: "device_group", group: "B" },
    },
    {
      stepAnchor: "step-14",
      controlsOverride: [
        { id: "PLAY", intent: "press" },
        { id: "RECORD", intent: "hold" },
        { id: "PAD_1", intent: "press" },
      ],
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "可暂停后按住 RECORD + 音高打击垫逐格写入贝斯，或用 Count-in 实录",
        captionEn:
          "While stopped, hold RECORD + a pitch pad to write the bass step by step, or record it live with the count-in",
      },
      verify: { kind: "manual" },
    },
    {
      stepAnchor: "step-15",
      controlsOverride: [
        { id: "GROUP_C", intent: "press" },
        { id: "KEYS", intent: "press" },
      ],
      screenPreview: {
        digits: "C3",
        activeMode: "keys",
        caption: "选 C 组，先按旋律音色的打击垫再开 KEYS 试奏",
        captionEn: "Select Group C, press a pad with a melodic sound, then turn on KEYS and try it out",
      },
      verify: { kind: "device_group", group: "C" },
    },
    {
      stepAnchor: "step-16",
      controlsOverride: [
        { id: "PLAY", intent: "press" },
        { id: "RECORD", intent: "hold" },
        { id: "PAD_5", intent: "press" },
      ],
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "逐格步进或实时写入主旋律声部",
        captionEn: "Write the lead part step by step or record it live",
      },
      verify: { kind: "manual" },
    },
    {
      stepAnchor: "step-17",
      controlsOverride: [
        { id: "GROUP_D", intent: "press" },
        { id: "SAMPLE", intent: "press" },
      ],
      screenPreview: {
        digits: "SMP",
        activeMode: null,
        caption: "切到 D 组并按 SAMPLE，按住空打击垫录音（Studio：浏览器麦克风，本机样本，近似）",
        captionEn:
          "Switch to Group D and press SAMPLE; hold an empty pad to record (Studio: browser microphone, local sample, approx.)",
      },
      verify: { kind: "device_group", group: "D" },
    },
    {
      stepAnchor: "step-18",
      controlsOverride: [{ id: "MAIN", intent: "press" }],
      screenPreview: {
        digits: "1.1.1",
        activeMode: "main",
        caption: "返回 MAIN，把 D 组自录采样写入节拍空隙",
        captionEn: "Return to MAIN and write Group D's own samples into the gaps in the beat",
      },
      verify: { kind: "virtual_control_action", controls: ["MAIN"] },
    },
    {
      stepAnchor: "step-19",
      controlsOverride: [
        { id: "FX", intent: "press" },
        { id: "FADER_SLIDER", intent: "slide" },
        { id: "SHIFT", intent: "hold" },
        { id: "MAIN", intent: "press" },
      ],
      screenPreview: {
        digits: "Cmt",
        activeMode: "main",
        caption: "加上 FX 发送后，用 SHIFT + MAIN (COMMIT) 定格当前 Scene",
        captionEn: "After adding FX sends, fix the current Scene with SHIFT + MAIN (COMMIT)",
      },
      theoryNote: {
        title: "Commit 与 Punch-in FX 的实战节奏",
        titleEn: "A working rhythm for COMMIT and punch-in FX",
        body: "写完一段稳定的 Loop 后先执行一次 SHIFT + MAIN 提交 Scene，再在播放中按住 FX + 打击垫做 Punch-in 表演，这样永远有干净版本可以切回来。",
        bodyEn:
          "Once a loop is solid, commit it with SHIFT + MAIN first, then play punch-in effects by holding FX + a pad during playback — that way you always have a clean version to switch back to.",
      },
      verify: { kind: "panel_combo", hold: ["SHIFT"], press: ["MAIN"] },
    },
  ],
};

export const CHAPTER_8_OVERLAY: ChapterOverlay = {
  chapterId: "8",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [
        { id: "GROUP_A", intent: "press" },
        { id: "SOUND", intent: "press" },
        { id: "PAD_DOT", intent: "press" },
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
      ],
      screenPreview: {
        digits: "014",
        activeMode: "sound",
        caption: "选中 A 组 . 垫后用 − / + 切换机内采样编号",
        captionEn: "Select Group A pad ., then switch the built-in sample number with − / +",
      },
      theoryNote: {
        title: "先选对干净源音色，比后期硬调效果更省事",
        titleEn: "Picking a clean source sound saves more effort than forcing it with effects later",
        body: "EP-133 机身自带鼓、贝斯、合成器等数百个采样。先挑一颗瞬态干脆、基频对味的底鼓（Kick），后续混音才不容易发闷。",
        bodyEn:
          "The EP-133 has hundreds of built-in drum, bass and synth samples. Start with a kick that has a crisp transient and a fundamental that suits the track, and the mix is less likely to sound muddy later.",
      },
      verify: { kind: "device_pad_sound_changed", pad: "A." },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [
        { id: "SHIFT", intent: "hold" },
        { id: "SOUND", intent: "press" },
        { id: "KNOB_X", intent: "turn" },
        { id: "KNOB_Y", intent: "turn" },
      ],
      screenPreview: {
        digits: "Edt",
        activeMode: "sound",
        caption:
          "SHIFT + SOUND 进 sound edit（6 页：sound／trim／envelope／time／midi／mute group），−／+ 换页，X／Y 调该页两个值",
        captionEn:
          "SHIFT + SOUND opens sound edit (6 pages: sound / trim / envelope / time / midi / mute group); − / + change page, X / Y adjust that page's two values",
      },
      verify: { kind: "panel_combo", hold: ["SHIFT"], press: ["SOUND"] },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "MAIN", intent: "hold" },
        { id: "PAD_6", intent: "press" },
      ],
      screenPreview: {
        digits: "P.06",
        activeMode: "main",
        caption: "按住 MAIN + 6 切到 6 号工程（Studio：本机暂存格，近似）",
        captionEn: "Hold MAIN + 6 to switch to project 6 (Studio: local slot, approx.)",
      },
      verify: { kind: "device_project", min: 6, max: 9 },
    },
    {
      stepAnchor: "step-4",
      controlsOverride: [
        { id: "TEMPO", intent: "press" },
        { id: "KNOB_X", intent: "turn" },
        { id: "SHIFT", intent: "hold" },
        { id: "TEMPO", intent: "press" },
      ],
      screenPreview: {
        digits: "120",
        activeMode: "tempo",
        caption: "TEMPO 进速度模式，X 调 BPM（60–180）；SHIFT + TEMPO 是 LOOP（按住 TEMPO 的时间＝循环长度）",
        captionEn:
          "TEMPO enters tempo mode, X sets the BPM (60–180); SHIFT + TEMPO is LOOP (how long you hold TEMPO = loop length)",
      },
      verify: { kind: "device_transport_bpm", min: 80, max: 145 },
    },
  ],
};

export const CHAPTER_9_OVERLAY: ChapterOverlay = {
  chapterId: "9",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [
        { id: "RECORD", intent: "press" },
        { id: "PLAY", intent: "press" },
        { id: "PAD_DOT", intent: "press" },
      ],
      screenPreview: {
        digits: "rEc",
        activeMode: "main",
        caption: "先点 RECORD 再点 PLAY＝4 拍预备拍后录音；两键同时按＝直接录",
        captionEn:
          "Press RECORD, then PLAY = record after a 4-beat count-in; pressing both together = record straight away",
      },
      verify: { kind: "panel_sequence", steps: ["RECORD", "PLAY"] },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [
        { id: "MAIN", intent: "press" },
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
        { id: "PAD_1", intent: "press" },
      ],
      screenPreview: {
        digits: "1.2.1",
        activeMode: "main",
        caption: "停止时在 MAIN 按 − / + 移动光标，再按住 RECORD + 打击垫写进这一格",
        captionEn:
          "While stopped in MAIN, move the cursor with − / +, then hold RECORD + a pad to write it on that step",
      },
      verify: { kind: "virtual_control_action", controls: ["PLUS"] },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "GROUP_C", intent: "press" },
        { id: "KEYS", intent: "press" },
      ],
      screenPreview: {
        digits: "C3",
        activeMode: null,
        caption: "先按一个打击垫再按 KEYS：12 个打击垫用这个音色的不同音高发声",
        captionEn: "Press a pad first, then KEYS: the 12 pads play that sound at different pitches",
      },
      theoryNote: {
        title: "为什么用 KEYS 弹贝斯和和弦不容易跑调？",
        titleEn: "Why is it harder to play off-key with KEYS for bass and chords?",
        body: "KEYS 模式按住 KEYS + Y 可以选音阶，选了音阶后打击垫只排这个音阶里的音，比较不容易弹错。预设是不是半音阶、有哪些音阶，手册写得不够明确（Studio 预设半音阶，推定）。",
        bodyEn:
          "In KEYS mode, hold KEYS + Y to choose a scale; once a scale is chosen the pads only lay out notes from that scale, so wrong notes are less likely. The manual is not explicit about whether the default is chromatic or which scales exist (Studio defaults to chromatic — assumed, verify on the unit).",
      },
      demos: [
        {
          id: "ch9-keys-chord",
          label: "KEYS 低音 + 和弦联动示范 (110 BPM)",
          labelEn: "Demo: KEYS bass + chords together (110 BPM)",
          bpm: 110,
          swing: 54,
          notationText: DEMO_KEYS_CHORD_STAB,
        },
      ],
      verify: { kind: "virtual_control_action", controls: ["KEYS"] },
    },
    {
      stepAnchor: "step-4",
      controlsOverride: [
        { id: "ERASE", intent: "hold" },
        { id: "PAD_1", intent: "press" },
      ],
      screenPreview: {
        digits: "ErS",
        activeMode: null,
        caption: "播放时按住 ERASE + 目标垫擦除错音",
        captionEn: "While playing, hold ERASE + the target pad to erase wrong notes",
      },
      verify: { kind: "panel_combo", hold: ["ERASE"], press: ["PAD_1"] },
    },
  ],
};

export const CHAPTER_10_OVERLAY: ChapterOverlay = {
  chapterId: "10",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [
        { id: "GROUP_D", intent: "press" },
        { id: "SAMPLE", intent: "press" },
      ],
      screenPreview: {
        digits: "SMP",
        activeMode: null,
        caption: "切到 D 组并点按 SAMPLE 观察输入电平等待采样",
        captionEn: "Switch to Group D, press SAMPLE and watch the input level while waiting to sample",
      },
      verify: { kind: "device_group", group: "D" },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [{ id: "PAD_2", intent: "hold" }],
      screenPreview: {
        digits: "rEc",
        activeMode: null,
        caption: "按住空打击垫录音，松手结束（Studio：浏览器麦克风，存成本机样本，近似）",
        captionEn:
          "Hold an empty pad to record, release to stop (Studio: browser microphone, stored as a local sample, approx.)",
      },
      verify: { kind: "device_pad_selection", pad: "D2" },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "SHIFT", intent: "hold" },
        { id: "SAMPLE", intent: "press" },
      ],
      screenPreview: {
        digits: "CHP",
        activeMode: null,
        caption: "SHIFT + SAMPLE 进 CHOP，再按一个 GROUP 把样本切开铺到那一组（Studio：本机样本，近似）",
        captionEn:
          "SHIFT + SAMPLE enters CHOP; then press a GROUP key to slice the sample across that group (Studio: local sample, approx.)",
      },
      theoryNote: {
        title: "瞬态切片（Onsets）和均分切片（Even）的区别",
        titleEn: "Slicing by attack vs slicing equally",
        body: "CHOP 有均分（equal）与依起音（attack）两种：鼓 Loop 用起音切比较容易把底鼓、军鼓拆开；旋律段落用均分比较整齐。−／+ 改片数。",
        bodyEn:
          "CHOP has two modes, equal and attack: for drum loops, slicing by attack separates kick and snare more easily; for melodic phrases, equal slices are tidier. − / + change the number of slices.",
      },
      verify: { kind: "panel_combo", hold: ["SHIFT"], press: ["SAMPLE"] },
    },
    {
      stepAnchor: "step-4",
      controlsOverride: [
        { id: "KNOB_X", intent: "turn" },
        { id: "KNOB_Y", intent: "turn" },
      ],
      screenPreview: {
        digits: "CHP",
        activeMode: null,
        caption: "在 CHOP 里选一片后，X 调起点、Y 调终点，去掉首尾空白",
        captionEn:
          "After picking a slice in CHOP, X sets the start and Y the end, to trim silence at either side",
      },
      verify: { kind: "manual" },
    },
  ],
};

export const CHAPTER_11_OVERLAY: ChapterOverlay = {
  chapterId: "11",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [
        { id: "FX", intent: "press" },
        { id: "MINUS", intent: "press" },
        { id: "PLUS", intent: "press" },
        { id: "KNOB_X", intent: "turn" },
      ],
      screenPreview: {
        digits: "dLY",
        activeMode: "fx",
        caption: "点按 FX 进 FX 模式，−／+ 换 Delay／Reverb 等效果，X／Y 调参数（音色近似）",
        captionEn:
          "Press FX to enter FX mode; − / + switch between effects such as delay and reverb, X / Y adjust parameters (sound approx.)",
      },
      verify: { kind: "panel_sequence", steps: ["FX", "PLUS"] },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [
        { id: "MAIN", intent: "press" },
        { id: "FX", intent: "hold" },
        { id: "PAD_1", intent: "hold" },
      ],
      screenPreview: {
        digits: "dLY",
        activeMode: "fx",
        caption: "播放时按住 FX + 1＝beat repeat（鼠标：长按 FX 锁住，近似）；其他打击垫的效果为推定",
        captionEn:
          "While playing, hold FX + 1 = beat repeat (mouse: long-press FX to keep it held, approx.); the effects on the other pads are assumed — verify on the unit",
      },
      demos: [
        {
          id: "ch11-fx-turnaround",
          label: "第 4 小节加花 + Punch-In 张力示范 (118 BPM)",
          labelEn: "Demo: bar-4 fill + punch-in tension (118 BPM)",
          bpm: 118,
          swing: 53,
          notationText: DEMO_FX_SWEEP_TURNAROUND,
        },
      ],
      verify: { kind: "panel_combo", hold: ["FX"], press: ["PAD_1"] },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "FADER", intent: "hold" },
        { id: "PAD_7", intent: "press" },
      ],
      screenPreview: {
        digits: "LVL",
        activeMode: null,
        caption: "按住 FADER + 打击垫选推子参数（鼠标：长按 FADER 锁住，近似；参数与打击垫对应为推定）",
        captionEn:
          "Hold FADER + a pad to choose the fader parameter (mouse: long-press FADER to keep it held, approx.; the pad-to-parameter map is assumed — verify on the unit)",
      },
      verify: { kind: "panel_combo", hold: ["FADER"], press: ["PAD_7"] },
    },
    {
      stepAnchor: "step-4",
      controlsOverride: [
        { id: "RECORD", intent: "hold" },
        { id: "FADER_SLIDER", intent: "slide" },
      ],
      screenPreview: {
        digits: "rEc",
        activeMode: "main",
        caption: "播放时按住 RECORD 推 FADER，推子动作写进 Pattern（Studio：存在本机浏览器，近似）",
        captionEn:
          "While playing, hold RECORD and move FADER: the fader motion is written into the pattern (Studio: stored in this browser, approx.)",
      },
      verify: { kind: "panel_combo", hold: ["RECORD"], press: ["FADER_SLIDER"] },
    },
  ],
};

export const CHAPTER_12_OVERLAY: ChapterOverlay = {
  chapterId: "12",
  steps: [
    {
      stepAnchor: "step-1",
      controlsOverride: [{ id: "PAD_4", intent: "press" }],
      screenPreview: {
        digits: "VEL",
        activeMode: null,
        caption: "轻重交替敲击 3 次以上（拉开力度差 ≥ 25）即可通过校验",
        captionEn:
          "Strike a pad 3 or more times, alternating soft and hard (velocity spread ≥ 25), to pass the check",
      },
      theoryNote: {
        title: "为什么机械鼓点听起来不如真人鼓组生动？",
        titleEn: "Why do programmed beats sound less alive than a real drummer?",
        body: "秘密往往就在 Ghost Note（幽灵轻击）：主重音力度放在 105–120，过渡踩镲放到 40–65，瞬间就能听出呼吸与弹性。",
        bodyEn:
          "The secret is often ghost notes: put the main accents at velocity 105–120 and the in-between hi-hats at 40–65, and you immediately hear breath and bounce.",
      },
      demos: [
        {
          id: "ch12-flat",
          label: "对比 A：无力度起伏（机械等强）",
          labelEn: "Compare A: no velocity variation (mechanical, all equal)",
          bpm: 104,
          swing: 50,
          notationText: DEMO_FLAT_DYNAMICS,
        },
        {
          id: "ch12-dynamic",
          label: "对比 B：轻重对比 + 58% Swing 律动",
          labelEn: "Compare B: soft / hard contrast + 58% swing groove",
          bpm: 104,
          swing: 58,
          notationText: DEMO_HUMAN_GROOVE,
        },
      ],
      verify: { kind: "device_pad_hit", count: 3, minVelocitySpread: 25 },
    },
    {
      stepAnchor: "step-2",
      controlsOverride: [
        { id: "TIMING", intent: "press" },
        { id: "KNOB_Y", intent: "turn" },
      ],
      screenPreview: {
        digits: "58",
        activeMode: null,
        caption: "按 TIMING 再转 Y 加一点 Swing，避免律动死板",
        captionEn: "Press TIMING, then turn Y to add a little swing so the groove doesn't feel stiff",
      },
      verify: { kind: "panel_sequence", steps: ["TIMING", "KNOB_Y"] },
    },
    {
      stepAnchor: "step-3",
      controlsOverride: [
        { id: "TIMING", intent: "hold" },
        { id: "PAD_4", intent: "hold" },
      ],
      screenPreview: {
        digits: "16",
        activeMode: null,
        caption: "按住 TIMING + 4（鼠标：长按 TIMING 锁住，近似）在段落收尾打出连发过门",
        captionEn:
          "Hold TIMING + 4 (mouse: long-press TIMING to keep it held, approx.) to play a repeat fill at the end of the section",
      },
      verify: { kind: "panel_combo", hold: ["TIMING"], press: ["PAD_4"] },
    },
    {
      stepAnchor: "step-4",
      controlsOverride: [
        { id: "SHIFT", intent: "hold" },
        { id: "MAIN", intent: "press" },
      ],
      screenPreview: {
        digits: "Cmt",
        activeMode: "main",
        caption: "SHIFT + MAIN (COMMIT) 定格当前 Scene，方便现场切换变奏",
        captionEn: "SHIFT + MAIN (COMMIT) fixes the current Scene so you can switch variations live",
      },
      verify: { kind: "panel_combo", hold: ["SHIFT"], press: ["MAIN"] },
    },
    {
      stepAnchor: "step-5",
      controlsOverride: [],
      theoryNote: {
        title: "力度轨上的重音该放哪里？",
        titleEn: "Where do the accents go in the velocity lane?",
        body: "从每拍第 1 格开始：拍点重、拍与拍之间轻。踩镲先试「重 · 轻 · 中 · 轻」，听起来就会有手感。",
        bodyEn:
          "Start on the first step of each beat: loud on the beat, soft in between. For hi-hats try loud · soft · medium · soft and it starts to feel played.",
      },
      demos: [
        {
          id: "ch12-lane-flat",
          label: "对比 A：踩镲全部 100",
          labelEn: "Compare A: every hi-hat at 100",
          bpm: 104,
          swing: 50,
          notationText: DEMO_FLAT_DYNAMICS,
        },
        {
          id: "ch12-lane-shaped",
          label: "对比 B：用力度轨画出轻重",
          labelEn: "Compare B: dynamics drawn in the velocity lane",
          bpm: 104,
          swing: 50,
          notationText: DEMO_LANE_SHAPED_HATS,
        },
      ],
      verify: { kind: "manual" },
    },
  ],
};

export const CHAPTER_OVERLAYS: Readonly<Record<string, ChapterOverlay>> = {
  "7.1": CHAPTER_7_1_OVERLAY,
  "7.2": CHAPTER_7_2_OVERLAY,
  "8": CHAPTER_8_OVERLAY,
  "9": CHAPTER_9_OVERLAY,
  "10": CHAPTER_10_OVERLAY,
  "11": CHAPTER_11_OVERLAY,
  "12": CHAPTER_12_OVERLAY,
};

export function getChapterOverlay(chapterId: string): ChapterOverlay | undefined {
  return CHAPTER_OVERLAYS[chapterId];
}
