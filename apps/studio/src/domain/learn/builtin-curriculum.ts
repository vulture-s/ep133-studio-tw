import type { GuideCatalogEntry } from "@/domain/learn/types";

export const BUILTIN_GUIDE_CATALOG: GuideCatalogEntry[] = [
  {
    id: "1",
    title: "Hardware I/O & Connectivity",
    zhTitle: "硬件接口与连接方式",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/1.md",
    zhPath: "builtin/zh/1.md",
  },
  {
    id: "2",
    title: "Volume & Gain Staging",
    zhTitle: "总音量与电平控制",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/2.md",
    zhPath: "builtin/zh/2.md",
  },
  {
    id: "3",
    title: "Architecture & Quick Start",
    zhTitle: "工程结构与快速上手",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/3.md",
    zhPath: "builtin/zh/3.md",
  },
  {
    id: "4",
    title: "Panel Zones, Keys & Modifiers",
    zhTitle: "面板分区、修饰键与手势",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/4.md",
    zhPath: "builtin/zh/4.md",
  },
  {
    id: "7",
    title: "Beatmaking Workshop",
    zhTitle: "实战做鼓工作坊",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/7.md",
    zhPath: "builtin/zh/7.md",
  },
  {
    id: "7.1",
    title: "Your First Four-Part Beat",
    zhTitle: "从零写出第一段四声部节拍",
    source: "",
    parent: "7",
    kind: "builtin",
    path: "builtin/en/7.1.md",
    zhPath: "builtin/zh/7.1.md",
  },
  {
    id: "7.2",
    title: "Step Entry, Note Interval, Swing & Rolls",
    zhTitle: "逐格编写、格值、Swing 与滚奏",
    source: "",
    parent: "7",
    kind: "builtin",
    path: "builtin/en/7.2.md",
    zhPath: "builtin/zh/7.2.md",
  },
  {
    id: "8",
    title: "Sound, Main & Tempo",
    zhTitle: "选音色、工程切换与速度控制",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/8.md",
    zhPath: "builtin/zh/8.md",
  },
  {
    id: "9",
    title: "Record, Step Mode, Keys & Erase",
    zhTitle: "录音、步进编程、音阶键与擦除",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/9.md",
    zhPath: "builtin/zh/9.md",
  },
  {
    id: "10",
    title: "Sampling & Chopping",
    zhTitle: "采样录制与切片重组",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/10.md",
    zhPath: "builtin/zh/10.md",
  },
  {
    id: "11",
    title: "Master FX, Punch-In & Fader Motion",
    zhTitle: "主效果、Punch-In 与推子自动化",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/11.md",
    zhPath: "builtin/zh/11.md",
  },
  {
    id: "12",
    title: "Velocity, Groove & Scene Arrangement",
    zhTitle: "力度动态、律动与 Scene 编排",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/12.md",
    zhPath: "builtin/zh/12.md",
  },
  {
    id: "14",
    title: "Quick Reference Tables",
    zhTitle: "常用速查表",
    source: "",
    parent: "",
    kind: "builtin",
    path: "builtin/en/14.md",
    zhPath: "builtin/zh/14.md",
  },
  {
    id: "14.1",
    title: "Essential Key Combos",
    zhTitle: "高频组合键速查",
    source: "",
    parent: "14",
    kind: "builtin",
    path: "builtin/en/14.1.md",
    zhPath: "builtin/zh/14.1.md",
  },
  {
    id: "14.2",
    title: "MIDI Note & Pad Map",
    zhTitle: "MIDI 音符与打击垫对照表",
    source: "",
    parent: "14",
    kind: "builtin",
    path: "builtin/en/14.2.md",
    zhPath: "builtin/zh/14.2.md",
  },
];

const BUILTIN_MARKDOWN_BY_PATH: Record<string, string> = {
  "builtin/zh/1.md": `# 硬件接口与连接方式

EP-133 顶部集成了音频输入输出、时钟同步、MIDI 与 USB-C 五个物理接口，点击下方或左侧任意接口即可查看对应作用。

## 音频输出与输入（OUTPUT / INPUT）

- \`OUTPUT\`：3.5mm 立体声线性输出与耳机接口，接监听音箱、耳机或声卡录音通道。
- \`INPUT\`：3.5mm 立体声线性输入口，可在 \`SAMPLE\` 模式下直接录制手机、黑胶唱机、合成器或桌面音频。

## 同步、MIDI 与 USB-C（SYNC / MIDI / USB）

- \`SYNC\`：3.5mm 模拟脉冲时钟输入输出，可与口袋合成器、模块化设备或节奏机同步拍速。
- \`MIDI\`：TRS Type-A 标准 MIDI IN / OUT，可外接 MIDI 键盘弹奏旋律，或驱动外部音源。
- \`USB\`：通过 USB-C 供电并传输双向 MIDI 与高音质采样数据；连上电脑后点击顶部「连接真机」即可双向联动。
`,

  "builtin/en/1.md": `# Hardware I/O & Connectivity

The top edge of the EP-133 houses audio, analog sync, TRS MIDI, and USB-C ports.

## Audio OUTPUT and INPUT

- \`OUTPUT\`: 3.5 mm stereo line/headphone output for monitors, headphones, or recording interfaces.
- \`INPUT\`: 3.5 mm stereo line input used during \`SAMPLE\` capture from synths, phones, turntables, or computers.

## SYNC, MIDI, and USB-C

- \`SYNC\`: 3.5 mm analog clock in/out for locking tempo with Pocket Operators or modular gear.
- \`MIDI\`: TRS Type-A MIDI IN / OUT for external keyboards or controlling outboard hardware synths.
- \`USB\`: USB-C power, class-compliant MIDI, and sample transfer. Connect to control this Studio tab live.
`,

  "builtin/zh/2.md": `# 总音量与电平控制

转动 \`VOLUME\` 旋钮可以调节机内扬声器与 \`OUTPUT\` 耳机/线性输出的整体听音电平；建议演出或采样监听时保持适中输出，避免监听或录音输入削波失真。

在 Studio 面板上，\`VOLUME\` 调的是浏览器音源的总音量（手册没写这颗旋钮的细节，推定），不会送到真机。
`,

  "builtin/en/2.md": `# Volume & Gain Staging

Turn \`VOLUME\` to set the analog gain feeding the built-in speaker and the \`OUTPUT\` stereo jack. Leave headroom before downstream speakers or recording inputs to keep transients clean.

On the Studio panel, \`VOLUME\` sets the master level of the browser sound (the manual does not detail this knob, assumed); nothing is sent to the unit.
`,

  "builtin/zh/3.md": `# 工程结构与快速上手

理解 EP-133 的三层层级，就能立刻在脱离电脑的情况下写出完整编曲。

## 工程、场景与分组层级

- **Project（1–9）**：机身最多保存 9 个独立工程；按住 \`MAIN\` 再按 \`1\`–\`9\` 切换。常见说法是出厂 \`1–5\` 放了示范曲、\`6–9\` 为空（手册未载，待实机核对）。Studio 面板上这是本机工程暂存格，不会切换真机的工程（近似）。
- **Group（\`A\` / \`B\` / \`C\` / \`D\`）**：每个工程分成 4 个互相独立的乐器组，常见分法是 \`A\` 鼓组、\`B\` 贝斯、\`C\` 和弦/旋律、\`D\` 人声或采样切片。
- **Pad（\`.\` \`0\` \`ENTER\` \`1\`–\`9\`）**：每组有 12 个打击垫，可以各自装载机内或自录采样，并写进当前 Pattern。力度感应要先到系统设置开启（代码 \`301\`），出厂没有力度。

## 一分钟写入第一段节奏

1. 按住 \`MAIN\` 并按 \`6\` 切换到 6 号工程（鼠标：长按 \`MAIN\` 约半秒会锁住，再按 \`6\`，近似）。
2. 按 \`SOUND\`，选 \`A\` 组的打击垫，用 \`−\` / \`+\` 换音色，再按 \`MAIN\` 回到主界面。
3. 先按一下 \`RECORD\` 再按 \`PLAY\`：4 拍预备拍后开始录音，敲击 \`.\` 和 \`1\` 录下基础律动。两键同时按则没有预备拍、直接开录。
`,

  "builtin/en/3.md": `# Architecture & Quick Start

EP-133 organizes every song into three clear layers so you can build full grooves without menu diving.

## Projects, Scenes, Groups, and Pads

- **Project (1–9)**: Up to 9 independent projects live on the unit; hold \`MAIN\` and press \`1\`–\`9\` to switch. It is often said that \`1\`–\`5\` hold factory demos and \`6\`–\`9\` start empty (not in the manual, to be checked on the unit). On the Studio panel these are local project slots; the unit's project is never switched (approx.).
- **Groups (\`A\` / \`B\` / \`C\` / \`D\`)**: Four parallel instrument banks per project—typically Drums on \`A\`, Bass on \`B\`, Keys/Chords on \`C\`, and Samples on \`D\`.
- **12 Pads (\`.\` \`0\` \`ENTER\` \`1\`–\`9\`)**: Pads that trigger samples and enter numbers. Velocity is off until you enable it in system settings (code \`301\`).

## One-Minute Quick Start

1. Hold \`MAIN\` and press \`6\` to open project slot 6 (mouse: long-press \`MAIN\` to keep it held, then press \`6\`, approx.).
2. Press \`SOUND\`, pick a pad in Group \`A\`, change its sound with \`−\` / \`+\`, then press \`MAIN\` to return.
3. Press \`RECORD\`, then \`PLAY\`: after a 4-beat count-in recording starts; tap \`.\` and \`1\` on the beat. Pressing both together starts recording without a count-in.
`,

  "builtin/zh/4.md": `# 面板分区、修饰键与手势

EP-133 机身几乎没有隐藏二级菜单，大部分高阶动作都靠「按住一个键再按另一个键」完成。

## 四大组别与 12 个打击垫

- 左侧 \`A\`、\`B\`、\`C\`、\`D\` 切换四个声部分组；右下 12 枚打击垫（\`.\`、\`0\`、\`ENTER\` 及 \`1\`–\`9\`）兼具音色触发、数值输入与参数切换功能。
- \`−\` / \`+\` 的意义跟着模式走：\`MAIN\` 停止时是逐格移动光标，\`TEMPO\` 模式是 BPM ±1，\`SOUND\` 模式是换音色，\`FX\` 模式是换效果。

## SHIFT 修饰键与双字印刷

- 按住 \`SHIFT\` 时，按键会切换为第二功能（例如 \`SHIFT\` + \`SOUND\` 进入 \`EDIT\`，\`SHIFT\` + \`MAIN\` 执行 \`COMMIT\`，\`SHIFT\` + \`TEMPO\` 是 \`LOOP\`）。
- Studio 面板上：鼠标按住 \`SHIFT\` 是真的按住；点一下会锁定到下一个按键（近似）。

## 在 Studio 面板上「按住」

- 鼠标一次只能按住一个键：长按功能键（\`KEYS\`、\`TIMING\`、\`FADER\`、\`ERASE\`、\`RECORD\`、\`MAIN\`、\`SOUND\`、\`TEMPO\`、\`SAMPLE\`、\`FX\` 或 \`A\`–\`D\`）约半秒，放开后仍算按住，再按其他键就是组合；再点一下该键或按 Esc 放开（近似）。
- 用键盘：在 Keymap 把功能键绑到电脑按键，就能真正同时按住两个键。

## FADER 推子与 X / Y 旋钮

- 按住 \`FADER\` 再按某个打击垫，选推子要控制的参数（音量、音高、滤波等，参数与打击垫的对应为推定）；之后推 \`FADER\` 就是改这个参数。
- 转动 \`X\` 和 \`Y\` 可分别控制当前模式下的两个参数（例如 \`TEMPO\` 模式的 BPM 与节拍器音量、\`TIMING\` 模式的格值与 Swing、\`SOUND\` 模式的音量与音高）。

## TIMING 量化与 SAMPLE 采样

- 按 \`TIMING\` 进入格值与 Swing 设置；按住 \`TIMING\` 再按打击垫是 Note Repeat（连发）；\`SHIFT\` + \`TIMING\` 进入对齐修正（\`CORRECT\`）。
- 按 \`SAMPLE\` 进入采样模式；\`SHIFT\` + \`SAMPLE\` 进入 \`CHOP\` 切片模式。
`,

  "builtin/en/4.md": `# Panel Zones, Keys & Modifiers

Almost every EP-133 workflow lives right on the faceplate: hold one key and press another.

## Four Groups & Twelve Pads

- Use \`A\`, \`B\`, \`C\`, and \`D\` to focus any instrument group. The 12 numbered pads (\`.\`, \`0\`, \`ENTER\`, \`1\`–\`9\`) trigger sounds, pick parameters, and enter numbers.
- \`−\` and \`+\` follow the mode: step the cursor in \`MAIN\` while stopped, BPM ±1 in \`TEMPO\`, change sound in \`SOUND\`, change effect in \`FX\`.

## SHIFT & Printed Secondary Labels

- Hold \`SHIFT\` to access a key's secondary function: \`SHIFT\` + \`SOUND\` opens \`EDIT\`, \`SHIFT\` + \`MAIN\` runs \`COMMIT\`, and \`SHIFT\` + \`TEMPO\` is \`LOOP\`.
- On the Studio panel, holding \`SHIFT\` with the mouse is a real hold; a single click latches it for the next key (approx.).

## Holding keys on the Studio panel

- A mouse holds one key at a time: long-press a function key (\`KEYS\`, \`TIMING\`, \`FADER\`, \`ERASE\`, \`RECORD\`, \`MAIN\`, \`SOUND\`, \`TEMPO\`, \`SAMPLE\`, \`FX\` or \`A\`–\`D\`) for about half a second and it stays held after you let go; then press the other key. Click it again or press Esc to release (approx.).
- With the keyboard: bind the function keys in Keymap and you can really hold two keys at once.

## FADER, X, and Y Performance Controls

- Hold \`FADER\` and press a pad to choose what the fader controls (level, pitch, filter…; the pad-to-parameter map is assumed), then slide \`FADER\`.
- Turn \`X\` and \`Y\` to adjust the two parameters of the current mode—BPM / metronome level in \`TEMPO\`, note interval / swing in \`TIMING\`, level / pitch in \`SOUND\`.

## TIMING & SAMPLE Keys

- Press \`TIMING\` for the note interval and swing; hold \`TIMING\` + a pad for Note Repeat; \`SHIFT\` + \`TIMING\` opens \`CORRECT\`.
- Press \`SAMPLE\` to enter sample mode; \`SHIFT\` + \`SAMPLE\` opens \`CHOP\`.
`,

  "builtin/zh/7.md": `# 实战做鼓工作坊

本单元带你从空白工程出发，用两套连续实战把 EP-133 的核心制作工作流走通：先实时搭好四声部律动，再用逐格编写、格值、Swing、滚奏与 Scene 提交形成完整段落。

- 第一课推荐新手先完成：[7.1 从零写出第一段四声部节拍](./7.1.md)
- 掌握基础后再进阶演练：[7.2 逐格编写、格值、Swing 与滚奏](./7.2.md)
`,

  "builtin/en/7.md": `# Beatmaking Workshop

Follow two guided hands-on lessons in order: first play a four-part groove live from a blank project, then build one step by step with note interval, swing, note repeat fills, and Scene commits.

- Start here: [7.1 Your First Four-Part Beat](./7.1.md)
- Level up next: [7.2 Step Entry, Note Interval, Swing & Rolls](./7.2.md)
`,

  "builtin/zh/7.1.md": `# 从零写出第一段四声部节拍

跟着下面 16 个连贯动作，从零开始搭建一段包含底鼓、军鼓、贝斯、旋律与采样的完整节拍。

## 1. 选一个空白工程（P.06–P.09）

按住 \`MAIN\` 再按 \`6\`，切到 6 号工程（鼠标：长按 \`MAIN\` 锁住再按 \`6\`，近似）。Studio 面板上是本机的工程暂存格，不会切换真机的工程。

## 2. 给底鼓打击垫挑一个音色

按 \`SOUND\` 进入 SOUND 模式，在 \`A\` 组按 \`.\`，再用 \`−\` 或 \`+\` 换一个低频饱满的 Kick（Studio 用自己的样本库，近似）。

## 3. 切换声部分组检查分轨习惯

依次按 \`A\`、\`B\`、\`C\`、\`D\`，确认四组的分工：\`A\` 鼓组、\`B\` 贝斯、\`C\` 旋律和弦、\`D\` 采样。

## 4. 回到 MAIN 查看节拍定位

按 \`MAIN\` 返回主界面，屏幕显示 \`BAR.BEAT.STEP\`（例如 \`1.1.1\`）。

## 5. 实时录下底鼓与军鼓

先按一下 \`RECORD\` 再按 \`PLAY\`：4 拍预备拍后开始录音，在每拍敲 \`.\`、在第 2、4 拍敲 \`1\`。两键同时按则没有预备拍。再按一次 \`RECORD\` 停止录音、继续播放。

## 6. 把 Pattern 加长到两小节

按住 \`RECORD\` 再按 \`+\`，一次加一小节，屏幕显示小节数（鼠标：长按 \`RECORD\` 锁住再按 \`+\`；或先按一下 \`RECORD\` 待命再按 \`+\`）。

## 7. 切到 B 组用 KEYS 弹贝斯

按 \`B\`，先按一个贝斯音色的打击垫，再按 \`KEYS\`：12 个打击垫变成这个音色的 12 个音高（C3 起的排列为推定）。按住 \`KEYS\` + \`−\` / \`+\` 换八度。

## 8. 跟着鼓点练一条贝斯线

先按 \`PLAY\` 跟着鼓点试弹，找准后再用 \`RECORD\` → \`PLAY\` 录进去。Studio 里 KEYS 录音只存节奏、不存音高（近似）。

## 9. 切到 C 组准备旋律

按 \`C\`，先按一个旋律音色的打击垫，再按 \`KEYS\` 试奏。

## 10. 叠一两句短旋律

在鼓组与贝斯的底子上叠一两句短乐句就够了，留出呼吸空间。

## 11. 切到 D 组准备采样

按 \`D\` 再按 \`SAMPLE\` 进入采样模式。Studio 只能用浏览器麦克风，或重录自己的输出（近似）。

## 12. 按住空打击垫录一段采样

按住一个空打击垫开始录音，放开结束。Studio 把它存成这个浏览器的本机样本，不会传到真机。

## 13. 回到 MAIN 把采样写进节拍

按 \`MAIN\` 回到主界面，在节拍空隙敲一下 D 组的采样。

## 14. 用 FX 加一点空间感

按 \`FX\` 进入 FX 模式，用 \`−\` / \`+\` 换主效果（Delay、Reverb…），\`X\` / \`Y\` 调参数，推子是这一组送进效果的量（音色近似）。

## 15. 播放中试 Punch-in FX

播放时按住 \`FX\` 再按 \`1\`（beat repeat），放开就停（鼠标：长按 \`FX\` 锁住，近似）。其他打击垫各对应什么效果，手册没列，Studio 的对应为推定。

## 16. 提交（COMMIT）保存为第一个 Scene

节拍成型后，按住 \`SHIFT\` 再按 \`MAIN\`（\`COMMIT\`）把目前状态存成 Scene，并复制出下一个 Scene 继续做变奏。想单独听某一组，播放中按住 \`FX\` 再按 \`A\`–\`D\`（solo）。
`,

  "builtin/en/7.1.md": `# Your First Four-Part Beat

Follow these 16 connected steps to build a full beat with drums, bass, melody and a sample from an empty project.

## 1. Select an Empty Project (P.06–P.09)

Hold \`MAIN\` and press \`6\` to load project slot 6 (mouse: long-press \`MAIN\` to keep it held, then press \`6\`, approx.). On the Studio panel this is a local slot; the unit's project is not switched.

## 2. Pick a Kick Sound in Group A

Press \`SOUND\` to enter SOUND mode, press pad \`.\` in Group \`A\`, then change its sound with \`−\` and \`+\` (Studio uses its own sample library, approx.).

## 3. Check Group Roles A–D

Tap \`A\`, \`B\`, \`C\`, and \`D\` in turn: Drums on \`A\`, Bass on \`B\`, Keys/Chords on \`C\`, Samples on \`D\`.

## 4. Return to MAIN View

Press \`MAIN\` and watch the \`BAR.BEAT.STEP\` counter (\`1.1.1\`).

## 5. Record Kick and Snare Live

Press \`RECORD\`, then \`PLAY\`: after a 4-beat count-in, tap \`.\` on every beat and \`1\` on beats 2 and 4. Pressing both together skips the count-in. Press \`RECORD\` again to stop recording and keep playing.

## 6. Extend the Pattern to Two Bars

Hold \`RECORD\` and press \`+\` to add one bar; the screen shows the bar count (mouse: long-press \`RECORD\` to keep it held, or press \`RECORD\` once to arm, then \`+\`).

## 7. Play Bass with KEYS in Group B

Press \`B\`, press a pad with a bass sound, then press \`KEYS\`: the 12 pads play that sound at 12 pitches (layout from C3 is assumed). Hold \`KEYS\` + \`−\` / \`+\` to change octave.

## 8. Practice a Bassline over the Drums

Press \`PLAY\` and jam along; when it feels right, record it with \`RECORD\` → \`PLAY\`. In Studio a KEYS recording stores the rhythm, not the pitch (approx.).

## 9. Get a Melody Ready in Group C

Press \`C\`, press a pad with a melodic sound, then press \`KEYS\`.

## 10. Layer a Short Phrase

One or two short phrases over drums and bass are enough—leave room to breathe.

## 11. Arm Sampling in Group D

Press \`D\`, then \`SAMPLE\`. Studio can only use the browser microphone or resample its own output (approx.).

## 12. Hold an Empty Pad to Sample

Hold an empty pad to record and release to stop. Studio keeps it as a local sample in this browser; nothing goes to the unit.

## 13. Back to MAIN

Press \`MAIN\` and drop the Group \`D\` sample into a gap in the beat.

## 14. Add Space with FX

Press \`FX\` to enter FX mode: \`−\` / \`+\` pick the master effect (Delay, Reverb…), \`X\` / \`Y\` set its parameters, the fader is this group's send (sound approx.).

## 15. Try Punch-in FX While Playing

While playing, hold \`FX\` and press \`1\` (beat repeat); let go to stop (mouse: long-press \`FX\`, approx.). The manual does not list the other pads' effects; Studio's map is assumed.

## 16. Commit Your Scene

Hold \`SHIFT\` and press \`MAIN\` (\`COMMIT\`) to save this state as a Scene and copy it to the next one. To hear one group alone, hold \`FX\` and press \`A\`–\`D\` while playing (solo).
`,

  "builtin/zh/7.2.md": `# 逐格编写、格值、Swing 与滚奏

7.1 用手指实时打；这一课改用逐格方式，把时间切成一格一格，再把声音精准放进去，最后加上格值、Swing、Note Repeat 与 Scene 提交。

## 1. 打开练习用的工程

按住 \`MAIN\` 再按 \`6\` 切到 6 号工程（鼠标：长按 \`MAIN\` 锁住再按 \`6\`，近似）。

## 2. 给 A 组打击垫挑音色

按 \`SOUND\`，在 \`A\` 组按 \`.\`，用 \`−\` / \`+\` 换音色。

## 3. 按声部分工装填四组

按 \`A\` / \`B\` / \`C\` / \`D\` 检查分工：鼓、贝斯、旋律、采样。

## 4. 回到 MAIN

按 \`MAIN\` 回到主界面，屏幕显示光标位置 \`1.1.1\`。

## 5. 把光标退回 1.1.1

按住 \`SHIFT\` 再按 \`−\`：一次退一小节，按住不放会连续退，直到 \`1.1.1\`。

## 6. 把底鼓写进这一格

停止时按住 \`RECORD\` 再按 \`.\`，底鼓就写进光标所在的格子（鼠标：先按一下 \`RECORD\` 待命再按打击垫，或长按 \`RECORD\` 锁住，近似）。

## 7. 用 − / + 移动光标

停止时在 \`MAIN\` 按 \`−\` / \`+\` 一次移一格，屏幕显示 \`BAR.BEAT.STEP\`。

## 8. 放好四拍底鼓与反拍军鼓

把底鼓放在 \`1.1.1\`、\`1.2.1\`、\`1.3.1\`、\`1.4.1\`，军鼓放在 \`1.2.1\` 与 \`1.4.1\`。

## 9. 用 X 旋钮切换格值

按 \`TIMING\` 进入 TIMING 模式，转动 \`X\` 在 8 种格值间切换（1/1、1/2、1/4、1/8、1/8T、1/16、1/16T、1/32），听听 1/8 与 1/16 的差别。

## 10. 用 Y 旋钮调 Swing

在 \`TIMING\` 模式转动 \`Y\` 把 Swing 从 \`50\` 往上调。Swing 只对 1/8 与 1/16 格值生效（Studio 的范围 50–75 为推定）。

## 11. 用 Note Repeat 做踩镲连发

按住 \`TIMING\` 再按住 \`4\`，踩镲会按目前格值连续发声，放开就停（鼠标：长按 \`TIMING\` 锁住再按住 \`4\`，近似）。

## 12. 把 Pattern 加长

按住 \`RECORD\` 再按 \`+\`，一次加一小节，屏幕显示小节数。

## 13. 切到 B 组开 KEYS

按 \`B\`，先按贝斯音色的打击垫再按 \`KEYS\`，12 个打击垫变成它的不同音高。

## 14. 写入贝斯

停止时按住 \`RECORD\` + 打击垫逐格写入，或用 \`RECORD\` → \`PLAY\`（4 拍预备拍）实时录。Studio 里 KEYS 录音只存节奏（近似）。

## 15. 切到 C 组开 KEYS

按 \`C\`，先按旋律音色的打击垫再按 \`KEYS\` 试奏。

## 16. 写入主旋律

用逐格或实时方式写一句短旋律。

## 17. 切到 D 组采样

按 \`D\` 再按 \`SAMPLE\`，按住空打击垫录音、放开结束（Studio：浏览器麦克风，本机样本，近似）。

## 18. 回到 MAIN 放进采样

按 \`MAIN\`，把 D 组采样放进节拍留白处。

## 19. 加上 FX 并提交 Scene

按 \`FX\` 进入 FX 模式调好效果，再按住 \`SHIFT\` + \`MAIN\`（\`COMMIT\`）把这一段存成 Scene。
`,

  "builtin/en/7.2.md": `# Step Entry, Note Interval, Swing & Rolls

7.1 was played live; this lesson places notes step by step, then adds note interval, swing, Note Repeat and a Scene commit.

## 1. Open Your Practice Project

Hold \`MAIN\` and press \`6\` (mouse: long-press \`MAIN\` to keep it held, approx.).

## 2. Pick Sounds in Group A

Press \`SOUND\`, press \`.\` in Group \`A\`, and change its sound with \`−\` / \`+\`.

## 3. Lay Out the Four Groups

Tap \`A\` / \`B\` / \`C\` / \`D\`: drums, bass, melody, samples.

## 4. Back to MAIN

Press \`MAIN\`; the screen shows the cursor at \`1.1.1\`.

## 5. Send the Cursor Back to 1.1.1

Hold \`SHIFT\` and press \`−\`: one bar back per press; keep holding and it keeps going until \`1.1.1\`.

## 6. Write a Kick on This Step

While stopped, hold \`RECORD\` and press \`.\` to write the kick at the cursor (mouse: press \`RECORD\` once to arm, or long-press it, then press the pad, approx.).

## 7. Move the Cursor with − / +

While stopped in \`MAIN\`, \`−\` / \`+\` move one step; the screen shows \`BAR.BEAT.STEP\`.

## 8. Place Four-on-the-Floor and Backbeat

Kick on \`1.1.1\`, \`1.2.1\`, \`1.3.1\`, \`1.4.1\`; snare on \`1.2.1\` and \`1.4.1\`.

## 9. Change the Note Interval with X

Press \`TIMING\` to enter TIMING mode and turn \`X\` through the 8 intervals (1/1, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T, 1/32). Compare 1/8 and 1/16.

## 10. Add Swing with Y

In \`TIMING\`, turn \`Y\` up from \`50\`. Swing only applies to 1/8 and 1/16 (Studio's 50–75 range is assumed).

## 11. Hi-Hat Note Repeat

Hold \`TIMING\` and hold pad \`4\`: the hat repeats at the current interval until you let go (mouse: long-press \`TIMING\`, then hold \`4\`, approx.).

## 12. Extend the Pattern

Hold \`RECORD\` and press \`+\` to add a bar; the screen shows the bar count.

## 13. Group B with KEYS

Press \`B\`, press a bass pad, then press \`KEYS\` to play it at different pitches.

## 14. Write the Bass

Step-write with \`RECORD\` held + pads, or record live with \`RECORD\` → \`PLAY\`. In Studio KEYS recordings store rhythm only (approx.).

## 15. Group C with KEYS

Press \`C\`, press a melodic pad, then press \`KEYS\`.

## 16. Write the Melody

Add a short phrase, step by step or live.

## 17. Sample in Group D

Press \`D\`, then \`SAMPLE\`; hold an empty pad to record, release to stop (Studio: browser mic, local sample, approx.).

## 18. Back to MAIN

Press \`MAIN\` and place the Group \`D\` sample in a gap.

## 19. Add FX & Commit the Scene

Press \`FX\` to set an effect, then hold \`SHIFT\` + \`MAIN\` (\`COMMIT\`) to save the section as a Scene.
`,

  "builtin/zh/8.md": `# 选音色、工程切换与速度控制

这一课集中掌握顶栏核心模式键：\`SOUND\` 挑音色、\`SHIFT\` + \`SOUND\` 精修声音、\`MAIN\` 切工程、\`TEMPO\` 管速度与循环。

## 1. 用 SOUND 浏览并给打击垫装入采样

先在左侧选择目标组（例如 \`A\`），按 \`SOUND\`，再按下任意打击垫（例如 \`.\`）并用 \`−\` / \`+\` 更换采样编号；SOUND 模式下 \`X\` 是音量、\`Y\` 是音高。Studio 用自己的样本库，只改本机声音（近似）。

## 2. 按住 SHIFT + SOUND 进入音色精修（EDIT）

按住 \`SHIFT\` 再按 \`SOUND\` 进入 sound edit，用 \`−\` / \`+\` 换页：sound（播放模式、声像）、trim（起点、长度）、envelope（attack、release）、time、midi、mute group，每页用 \`X\` / \`Y\` 调两个值。按住 \`SHIFT\` + \`SOUND\` 约 2 秒才会保存。

## 3. 用 MAIN 组合切换 1–9 独立工程

按 \`MAIN\` 回到主界面；若要换工程，按住 \`MAIN\` 再按数字 \`1\`–\`9\`（鼠标：长按 \`MAIN\` 锁住，近似；Studio 里是本机暂存格，不切真机）。

## 4. 用 TEMPO 改拍速并开关循环（LOOP）

按 \`TEMPO\` 进入速度模式，转动 \`X\` 调整 BPM（60–180），\`Y\` 是节拍器音量；按住 \`TEMPO\` 再按数字打击垫可直接输入 BPM。\`SHIFT\` + \`TEMPO\`（\`LOOP\`）是截取循环：按住 \`TEMPO\` 的时间就是循环长度，再按 \`TEMPO\` 离开。
`,

  "builtin/en/8.md": `# Sound, Main & Tempo

Master the core top-row keys: picking samples with \`SOUND\`, refining sounds in \`EDIT\`, switching projects with \`MAIN\`, and tempo and loop with \`TEMPO\`.

## 1. Browse & Load Samples with SOUND

Select Group \`A\`, press \`SOUND\`, press pad \`.\`, and step through samples with \`−\` and \`+\`; in SOUND mode \`X\` is level and \`Y\` is pitch. Studio uses its own library and changes local sounds only (approx.).

## 2. Hold SHIFT + SOUND for EDIT

Hold \`SHIFT\` and press \`SOUND\` for sound edit; \`−\` / \`+\` turn the pages: sound (play mode, pan), trim (start, length), envelope (attack, release), time, midi, mute group, with two values per page on \`X\` / \`Y\`. Hold \`SHIFT\` + \`SOUND\` for about 2 seconds to save.

## 3. Switch Projects 1–9 with MAIN

Press \`MAIN\` to return to the main view; hold \`MAIN\` and press \`1\`–\`9\` to change project (mouse: long-press \`MAIN\`, approx.; Studio switches local slots, never the unit's project).

## 4. Set BPM & Loop with TEMPO

Press \`TEMPO\` for tempo mode: \`X\` sets BPM (60–180), \`Y\` the metronome level; hold \`TEMPO\` and type a BPM on the number pads. \`SHIFT\` + \`TEMPO\` (\`LOOP\`) captures a loop—how long you hold \`TEMPO\` is the loop length; press \`TEMPO\` to leave.
`,

  "builtin/zh/9.md": `# 录音、逐格编写、音阶键与擦除

除了直接手敲录音，EP-133 还允许用 \`−\` / \`+\` 像鼓机的步进音序器一样一格格写入，并在 \`KEYS\` 模式下弹旋律。

## 1. 实时录音：先按 RECORD 再按 PLAY

先按一下 \`RECORD\` 再按 \`PLAY\`：4 拍预备拍后开始录音；两键同时按则没有预备拍、直接开录。想停止录音但继续播放，再按一次 \`RECORD\`。

## 2. 逐格写鼓：停止状态用 − / + 走格写点

停止播放并切到 \`MAIN\` 时，按 \`−\` / \`+\` 把光标停到某一格（\`1.2.1\` 等），再按住 \`RECORD\` + 目标打击垫写进这一格（鼠标：先按一下 \`RECORD\` 待命再按打击垫，近似）。

## 3. 打开 KEYS 模式用 12 个打击垫弹奏

先按一个打击垫，再按 \`KEYS\`：12 个打击垫用这个音色的不同音高发声（预设半音阶；排列为推定）。按住 \`KEYS\` + \`−\` / \`+\` 换八度，\`KEYS\` + \`X\` 换调，\`KEYS\` + \`Y\` 换音阶，\`KEYS\` + 打击垫移调（鼠标：长按 \`KEYS\` 锁住，近似）。

## 4. 按住 ERASE 擦除音符、单个打击垫或整个 Pattern

播放中按住 \`ERASE\` 再按住某枚打击垫，会擦掉播放头经过的音符；停止时按住 \`ERASE\` + 打击垫约 1 秒（\`TRK\`）清掉这个打击垫的全部音符，按住 \`ERASE\` + 组键清掉整个 Pattern（鼠标：长按 \`ERASE\` 锁住，近似）。
`,

  "builtin/en/9.md": `# Record, Step Entry, Keys & Erase

Combine live finger drumming with step placement, playable \`KEYS\`, and \`ERASE\` cleanup.

## 1. Live Recording: RECORD, then PLAY

Press \`RECORD\`, then \`PLAY\`: recording starts after a 4-beat count-in. Press both together to start without a count-in. Press \`RECORD\` again to stop recording and keep playing.

## 2. Step Sequencing with − and +

When stopped in \`MAIN\`, tap \`−\` and \`+\` to move the cursor to a step (such as \`1.2.1\`), then hold \`RECORD\` and press a pad to write it there (mouse: press \`RECORD\` once to arm, then the pad, approx.).

## 3. Play Melodies with KEYS

Press a pad, then \`KEYS\`: the 12 pads play that sound at different pitches (chromatic by default; layout assumed). Hold \`KEYS\` + \`−\` / \`+\` for octave, \`KEYS\` + \`X\` for key, \`KEYS\` + \`Y\` for scale, \`KEYS\` + a pad to transpose (mouse: long-press \`KEYS\`, approx.).

## 4. Cleanup with ERASE

While playing, hold \`ERASE\` and hold a pad to wipe its notes as the playhead passes; when stopped, hold \`ERASE\` + a pad for about a second (\`TRK\`) to clear that pad, or \`ERASE\` + a group key to clear the pattern (mouse: long-press \`ERASE\`, approx.).
`,

  "builtin/zh/10.md": `# 采样录制与切片重组

EP-133 是一台随身的采样鼓机：既能从 \`INPUT\` 外接音源现场抓采样，也能把一段鼓 loop 切碎重新编排。

## 1. 选定目标组并按 SAMPLE 准备采样

先切换到一个合适声部（例如 \`D\`），再按一下 \`SAMPLE\` 进入采样模式，观察输入电平，\`−\` / \`+\` 选输入来源，\`X\` 是输入音量、\`Y\` 是门槛。Studio 只能用浏览器麦克风或重录自己的输出（近似）。

## 2. 按住任意空白打击垫开始并松手结束录制

挑一枚空打击垫按住不放即开始录音，放开结束，录到的声音就放在这个打击垫。Studio 存成本机浏览器的样本，不传到真机。

## 3. 按住 SHIFT + SAMPLE 进入 CHOP 切片

按住 \`SHIFT\` 再按 \`SAMPLE\`（\`CHOP\`），再按一个组键，把最后按过的打击垫的采样切开铺到那一组；\`−\` / \`+\` 改片数，按住组键 + \`−\` / \`+\` 切换均分与依起音（近似）。

## 4. 用 X 与 Y 旋钮修剪切片起止点

在 CHOP 里选中一片后，转动 \`X\` 调整起点、转动 \`Y\` 调整终点，消掉首尾多余的静音。
`,

  "builtin/en/10.md": `# Sampling & Chopping

Capture external audio on the fly, slice longer loops across pads, and trim slices tight.

## 1. Pick a Target Group & Enter SAMPLE

Select a group (such as \`D\`) and press \`SAMPLE\` once: watch the input level; \`−\` / \`+\` pick the source, \`X\` is input level and \`Y\` the threshold. Studio can only use the browser microphone or resample its own output (approx.).

## 2. Hold Any Open Pad to Record Audio

Hold the destination pad for the length of your take and release to finish—the sample lands on that pad. Studio keeps it locally in this browser; nothing goes to the unit.

## 3. Slice Loops Across Pads with SHIFT + SAMPLE

Hold \`SHIFT\` and press \`SAMPLE\` (\`CHOP\`), then press a group key to slice the last pad's sample across that group; \`−\` / \`+\` set the slice count, hold the group key + \`−\` / \`+\` to switch equal / attack slicing (approx.).

## 4. Fine-Tune Slice Start & End with X / Y

In CHOP, select a slice and turn \`X\` for its start and \`Y\` for its end.
`,

  "builtin/zh/11.md": `# 主效果、Punch-In 与推子自动化

学会用好 \`FX\` 与 \`FADER\`，就能把静态 Loop 变成有现场起伏的表演。

## 1. 按 FX 挑选主效果与发送量

按 \`FX\` 进入 FX 模式，用 \`−\` / \`+\` 在 Delay、Reverb、Distortion、Chorus、Filter、Compressor 之间切换，\`X\` / \`Y\` 调这个效果的两个参数，推子是这一组送进效果的量。Studio 用浏览器音源模拟，音色与真机不同（近似）。

## 2. 按住 FX + 打击垫触发 Punch-In 效果

播放中按住 \`FX\` 再按住数字打击垫，触发瞬时效果，放开就恢复。手册写到的只有 \`FX\` + \`1\`＝beat repeat 与 tape stop；其他打击垫各是什么效果，Studio 的对应为推定。鼠标：长按 \`FX\` 锁住再按打击垫（近似）。播放中按住 \`FX\` + 组键是 solo。

## 3. 按住 FADER 给推子指定参数

按住 \`FADER\` 后按你希望推子控制的参数所在的打击垫（例如滤波或音高），之后推子就控制这一组的这个参数（参数与打击垫的对应为推定）。

## 4. 按住 RECORD 推 FADER 录下自动化

播放中按住 \`RECORD\` 再推拉 \`FADER\`，推子动作会写进当前 Pattern、跟着循环回放（鼠标：长按 \`RECORD\` 锁住再推，近似；Studio 存在本机浏览器，不写进 Pattern 文字）。
`,

  "builtin/en/11.md": `# Master FX, Punch-In & Fader Motion

Turn static patterns into live performances using the master \`FX\`, Punch-In tricks, and recorded \`FADER\` automation.

## 1. Choose an Effect with FX

Press \`FX\` for FX mode: \`−\` / \`+\` step through Delay, Reverb, Distortion, Chorus, Filter and Compressor, \`X\` / \`Y\` set the effect's two parameters, the fader is the group's send. Studio models them in the browser; the sound differs from the unit (approx.).

## 2. Perform Punch-In FX

While playing, hold \`FX\` and hold a numbered pad for a momentary effect—release to snap back. The manual only names \`FX\` + \`1\` = beat repeat and a tape stop; Studio's map for the other pads is assumed. Mouse: long-press \`FX\`, then the pad (approx.). Holding \`FX\` + a group key while playing solos that group.

## 3. Assign the FADER

Hold \`FADER\` and press the pad of the parameter you want (filter, pitch…); the fader then drives it for that group (the pad-to-parameter map is assumed).

## 4. Record Fader Motion

While playing, hold \`RECORD\` and move \`FADER\`: the motion is written into the pattern and plays back with the loop (mouse: long-press \`RECORD\`, approx.; Studio stores it in this browser, not in the pattern text).
`,

  "builtin/zh/12.md": `# 力度动态、律动与 Scene 编排

写出好听律动的最后一公里在于动态对比与段落过渡：轻重区分拍打、摇摆微调与适时提交 Scene。

## 1. 用轻重不同力度敲击打击垫，拉开鼓点呼吸感

连敲同一枚打击垫 \`3\` 次以上，故意做出明显「重拍 + 轻拍幽灵音（Ghost Note）」差异。真机的力度感应要先在系统设置开启（\`301\`）；Studio 用鼠标时，电脑 Shift / Alt + 点击是重音，触控笔会读压力（近似）。

## 2. 用 TIMING + Y 把微摇摆融入节拍

按 \`TIMING\` 再转动 \`Y\`，把轻微 Swing 铺在军鼓幽灵音与踩镲里（Swing 只对 1/8 与 1/16 格值生效）。

## 3. 在四小节结尾加入滚奏过门

按住 \`TIMING\` 再按住打击垫（Note Repeat），在第 4 小节最后一拍加入短促过门（鼠标：长按 \`TIMING\` 锁住，近似）。

## 4. 按住 SHIFT + MAIN 提交（COMMIT）整组 Scene

满意当前变奏后，按住 \`SHIFT\` 再按 \`MAIN\`（\`COMMIT\`），将其保存成 Scene 并复制出下一个，演出时可以在不同段落间切换。

## 5. 在步进音序器用力度轨画出轻重

这一节在 Studio 的「节拍」页练习（步进音序器是 Studio 的编辑画面，真机上没有）。先在 hat 轨把 16 格写满：画笔选「x」，按住第一格横向拖过整排。再按 hat 轨名称右边的「VEL」打开力度轨，每一格下面会出现一根长条，越高越重（1–127）。按住长条往上拖变重、往下拖变轻；横扫过多格可以一次画出起伏。把每拍第 1 格拉到 110 以上、其余拉到 50 上下，按播放，和全部 100 的版本比较。力度轨只改已经有音的格子，不会新增或删除音符。
`,

  "builtin/en/12.md": `# Velocity, Groove & Scene Arrangement

Musical beats breathe through velocity contrast, swing, turnaround fills, and Scene commits.

## 1. Play Distinct Soft & Hard Velocities

Strike a pad at least \`3\` times with light ghost notes and heavy accents. On the unit, enable velocity in system settings first (\`301\`); in Studio with a mouse, computer Shift / Alt + click is an accent and a pen reports pressure (approx.).

## 2. Add Subtle Swing with TIMING + Y

Press \`TIMING\` and turn \`Y\` slightly past 50 (swing only applies to 1/8 and 1/16).

## 3. Build Bar-End Turnaround Fills

Hold \`TIMING\` and hold a pad (Note Repeat) on the last beat of bar 4 (mouse: long-press \`TIMING\`, approx.).

## 4. Commit Completed Sections with SHIFT + MAIN

Hold \`SHIFT\` and press \`MAIN\` (\`COMMIT\`) to save the variation as a Scene and copy it to the next one.

## 5. Draw Dynamics in the Step Sequencer's Velocity Lane

Practise this in Studio's Beat page (the step sequencer is Studio's own editor; the unit has no such screen). Fill all 16 steps of the hat track: pick the "x" brush, press the first step and drag across the row. Then press "VEL" next to the hat track's name to open its velocity lane: each step gets a tall bar, higher is louder (1–127). Drag a bar up for louder, down for softer; sweep across several steps to draw a curve in one go. Pull the first step of each beat above 110 and the rest to around 50, press play, and compare with the all-100 version. The lane only reshapes steps that already have a note; it never adds or removes notes.
`,

  "builtin/zh/14.md": `# 常用速查表

汇总 EP-133 日常制作最常用的双键组合与四组 48 键 MIDI 音符映射；进入下方表格页可按关键词即时检索，点击任意行直接在左侧面板联动高亮或试听。

- [14.1 高频组合键速查](./14.1.md)
- [14.2 MIDI 音符与打击垫对照表](./14.2.md)
`,

  "builtin/en/14.md": `# Quick Reference Tables

Keep key combinations and full 48-pad MIDI note mappings one click away. Search any row and click to highlight keys or audition pads on the left unit.

- [14.1 Essential Key Combos](./14.1.md)
- [14.2 MIDI Note & Pad Map](./14.2.md)
`,

  "builtin/zh/14.1.md": `# 高频组合键速查

| 组合键 | 功能名称 | 实际用途 |
| :--- | :--- | :--- |
| \`MAIN\` + \`6\` | 切换工程 | 按住 \`MAIN\` 再按 \`6\` 切到 6 号工程（Studio：本机暂存格，近似） |
| \`SHIFT\` + \`MAIN\` | COMMIT 提交 | 把当前状态存成 Scene 并复制出下一个 |
| \`SHIFT\` + \`SOUND\` | EDIT 声音编辑 | 6 页：sound、trim、envelope（attack／release）、time、midi、mute group |
| \`SHIFT\` + \`SAMPLE\` | CHOP 采样切片 | 再按组键，把采样切开铺到那一组 |
| \`SHIFT\` + \`TIMING\` | CORRECT 对齐 | 将已录音符修正到当前格值 |
| \`SHIFT\` + \`ERASE\` | SYSTEM 系统设置 | 进入系统设置（输入三位数代码） |
| \`SHIFT\` + \`TEMPO\` | LOOP 循环 | 截取循环：按住 \`TEMPO\` 的时间＝循环长度 |
| \`RECORD\` → \`PLAY\` | 实时录音 | 4 拍预备拍后开录；两键同时按＝直接录 |
| \`TIMING\` + \`4\` | Note Repeat | 按住 \`TIMING\` 再按住打击垫，按当前格值连发 |
| \`KEYS\` + \`TIMING\` + 多个打击垫 | 琶音 | 在 KEYS 模式按住 \`TIMING\` 再按住多个打击垫；只对 oneshot／legato 声音有效 |
| \`FX\` + \`A\`–\`D\` | Solo | 播放中按住 \`FX\` 再按组键 |
| \`FADER\` + 打击垫 | 指定推子参数 | 按住 \`FADER\` 再按打击垫，选推子控制的参数 |
`,

  "builtin/en/14.1.md": `# Essential Key Combos

| Combo | Function | Purpose |
| :--- | :--- | :--- |
| \`MAIN\` + \`6\` | Load Project 6 | Hold \`MAIN\`, press \`6\` (Studio: local slot, approx.) |
| \`SHIFT\` + \`MAIN\` | COMMIT Scene | Save the current state as a Scene and copy it to the next |
| \`SHIFT\` + \`SOUND\` | SOUND EDIT | 6 pages: sound, trim, envelope (attack / release), time, midi, mute group |
| \`SHIFT\` + \`SAMPLE\` | CHOP Slices | Then a group key slices the sample across that group |
| \`SHIFT\` + \`TIMING\` | CORRECT Timing | Pull recorded hits onto the grid |
| \`SHIFT\` + \`ERASE\` | SYSTEM Settings | Open system settings (three-digit codes) |
| \`SHIFT\` + \`TEMPO\` | LOOP | Capture a loop: how long you hold \`TEMPO\` = loop length |
| \`RECORD\` → \`PLAY\` | Live Recording | 4-beat count-in; both together = no count-in |
| \`TIMING\` + \`4\` | Note Repeat | Hold \`TIMING\`, hold a pad: repeats at the current interval |
| \`KEYS\` + \`TIMING\` + pads | Arpeggio | In KEYS mode hold \`TIMING\` and several pads; oneshot / legato sounds only |
| \`FX\` + \`A\`–\`D\` | Solo | While playing, hold \`FX\` and press a group key |
| \`FADER\` + pad | Assign Fader | Hold \`FADER\`, press a pad to choose the fader's parameter |
`,

  "builtin/zh/14.2.md": `# MIDI 音符与打击垫对照表

下表列出 EP-133 默认四组 \`A\`–\`D\` 共 48 个打击垫对应的标准 MIDI 音符编号（可按音名、组别或垫号筛选）。

| MIDI | 音符 | 组别 | 打击垫 |
| :--- | :--- | :--- | :--- |
| 36 | c2 | A | . |
| 37 | c#2 | A | 0 |
| 38 | d2 | A | ENTER |
| 39 | d#2 | A | 1 |
| 40 | e2 | A | 2 |
| 41 | f2 | A | 3 |
| 42 | f#2 | A | 4 |
| 43 | g2 | A | 5 |
| 44 | g#2 | A | 6 |
| 45 | a2 | A | 7 |
| 46 | a#2 | A | 8 |
| 47 | b2 | A | 9 |
| 48 | c3 | B | . |
| 49 | c#3 | B | 0 |
| 50 | d3 | B | ENTER |
| 51 | d#3 | B | 1 |
| 52 | e3 | B | 2 |
| 53 | f3 | B | 3 |
| 54 | f#3 | B | 4 |
| 55 | g3 | B | 5 |
| 56 | g#3 | B | 6 |
| 57 | a3 | B | 7 |
| 58 | a#3 | B | 8 |
| 59 | b3 | B | 9 |
| 60 | c4 | C | . |
| 61 | c#4 | C | 0 |
| 62 | d4 | C | ENTER |
| 63 | d#4 | C | 1 |
| 64 | e4 | C | 2 |
| 65 | f4 | C | 3 |
| 66 | f#4 | C | 4 |
| 67 | g4 | C | 5 |
| 68 | g#4 | C | 6 |
| 69 | a4 | C | 7 |
| 70 | a#4 | C | 8 |
| 71 | b4 | C | 9 |
| 72 | c5 | D | . |
| 73 | c#5 | D | 0 |
| 74 | d5 | D | ENTER |
| 75 | d#5 | D | 1 |
| 76 | e5 | D | 2 |
| 77 | f5 | D | 3 |
| 78 | f#5 | D | 4 |
| 79 | g5 | D | 5 |
| 80 | g#5 | D | 6 |
| 81 | a5 | D | 7 |
| 82 | a#5 | D | 8 |
| 83 | b5 | D | 9 |
`,

  "builtin/en/14.2.md": `# MIDI Note & Pad Map

Full 48-pad default MIDI note mapping across Groups \`A\`–\`D\`. Filter by note name, group letter, or pad label.

| MIDI | Note | Group | Pad |
| :--- | :--- | :--- | :--- |
| 36 | c2 | A | . |
| 37 | c#2 | A | 0 |
| 38 | d2 | A | ENTER |
| 39 | d#2 | A | 1 |
| 40 | e2 | A | 2 |
| 41 | f2 | A | 3 |
| 42 | f#2 | A | 4 |
| 43 | g2 | A | 5 |
| 44 | g#2 | A | 6 |
| 45 | a2 | A | 7 |
| 46 | a#2 | A | 8 |
| 47 | b2 | A | 9 |
| 48 | c3 | B | . |
| 49 | c#3 | B | 0 |
| 50 | d3 | B | ENTER |
| 51 | d#3 | B | 1 |
| 52 | e3 | B | 2 |
| 53 | f3 | B | 3 |
| 54 | f#3 | B | 4 |
| 55 | g3 | B | 5 |
| 56 | g#3 | B | 6 |
| 57 | a3 | B | 7 |
| 58 | a#3 | B | 8 |
| 59 | b3 | B | 9 |
| 60 | c4 | C | . |
| 61 | c#4 | C | 0 |
| 62 | d4 | C | ENTER |
| 63 | d#4 | C | 1 |
| 64 | e4 | C | 2 |
| 65 | f4 | C | 3 |
| 66 | f#4 | C | 4 |
| 67 | g4 | C | 5 |
| 68 | g#4 | C | 6 |
| 69 | a4 | C | 7 |
| 70 | a#4 | C | 8 |
| 71 | b4 | C | 9 |
| 72 | c5 | D | . |
| 73 | c#5 | D | 0 |
| 74 | d5 | D | ENTER |
| 75 | d#5 | D | 1 |
| 76 | e5 | D | 2 |
| 77 | f5 | D | 3 |
| 78 | f#5 | D | 4 |
| 79 | g5 | D | 5 |
| 80 | g#5 | D | 6 |
| 81 | a5 | D | 7 |
| 82 | a#5 | D | 8 |
| 83 | b5 | D | 9 |
`,
};

export function getBuiltInTutorialMarkdown(docPath: string): string | null {
  return BUILTIN_MARKDOWN_BY_PATH[docPath] ?? null;
}
