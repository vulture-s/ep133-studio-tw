import type { ScreenLayerId } from "@ep133/hardware/screen-data";
import type { LocaleId } from "@/i18n";
import type { ViewId } from "@/stores/layout-store";

export interface GuideLesson {
  id: string;
  num: string;
  title: string;
  duration: string;
  summary: string;
  targetView: ViewId;
  hardwareRef: string;
  steps: readonly string[];
  tip: string;
  demoPattern?: {
    name: string;
    text: string;
  };
}

export interface WorkflowNodeDoc {
  id: "project" | "group" | "pattern" | "scene" | "song";
  title: string;
  badge: string;
  plainExplain: string;
  hardwareCombo: string;
  studioView: ViewId;
  studioNote: string;
}

export type ScreenCategory = "mode" | "group" | "transport" | "io";

export interface ScreenIconDoc {
  layerId: ScreenLayerId;
  highlightLayers?: readonly ScreenLayerId[];
  category: ScreenCategory;
  label: string;
  meaning: string;
  howToTrigger: string;
}

export type CheatsheetCategory = "record" | "edit" | "fx" | "system";

export interface CheatsheetItem {
  id: string;
  category: CheatsheetCategory;
  keys: string;
  title: string;
  detail: string;
  knobHint?: string;
}

export interface Ep133GuideContent {
  lessons: readonly GuideLesson[];
  workflowNodes: readonly WorkflowNodeDoc[];
  commitCallout: {
    keys: string;
    title: string;
    body: string;
  };
  screenIcons: readonly ScreenIconDoc[];
  cheatsheetItems: readonly CheatsheetItem[];
}

const DEMO_L1_TEXT = `@bpm 118
@swing 50
@grid 1/16

kick:  x...|x...|x...|x...
snare: ....|x...|....|x...
hat:   x.x.|x.x.|x.x.|x.x.
`;

const DEMO_L2_TEXT = `@bpm 90
@swing 62
@grid 1/16

kick:  X..o|..x.|x...|..o.
snare: ....|X..o|....|X...
hat:   x.x.|x.x.|x.x.|x.o.
`;

const DEMO_L3_TEXT = `@bpm 96
@swing 56
@grid 1/16

kick:  X...|..x.|X...|....
snare: ....|X...|....|X...
hat:   x.x.|x.x.|x.x.|x.x.
B.:    x...|..x.|....|x...
`;

const ZH_CN_GUIDE: Ep133GuideContent = {
  lessons: [
    {
      id: "l1-beat",
      num: "01",
      title: "1 分钟打出第一段经典 4/4 拍鼓点",
      duration: "1 min",
      summary: "对应官方《Get Started 7.2》：认识四拍底鼓（Four-on-the-Floor）和反拍军鼓，立刻听见节奏。",
      targetView: "beat",
      hardwareRef: "对应 EP-133：MAIN 模式 + 4×3 打击垫（Group A 鼓组）",
      steps: [
        "点下方「加载本课示例」把经典 House/流行底鼓写进 Pattern Grid（无需硬件也能开电脑试听）。",
        "按键盘空格（或顶部 Pattern）开始循环播放，看着红色播放头扫过 1.1 → 1.4。",
        "用左侧画笔（普通 x / 重音 X / 弱音 o / 擦除 ·）在 hat 行多点几个格子，感受踩镲松紧变化。",
      ],
      tip: "在 Beat 页里，1.1.1、1.2.1、1.3.1、1.4.1 就是每小节的 4 个重拍：bottom row「.」通常是 Kick，第 3 行「1」通常是 Snare。",
      demoPattern: {
        name: "lesson01_four_on_floor",
        text: DEMO_L1_TEXT,
      },
    },
    {
      id: "l2-swing",
      num: "02",
      title: "玩转 BPM 与 Swing：做出慵懒 Boom Bap 律动",
      duration: "2 min",
      summary:
        "同样几个鼓点，把 BPM 降到 90、Swing 拉到 62%，加上重音（X）与鬼音（o），立刻变身老派 Hip-Hop。",
      targetView: "beat",
      hardwareRef: "对应 EP-133：TEMPO 模式转 X 调 BPM · TIMING 模式转 Y 调 Swing",
      steps: [
        "加载本课 Boom Bap 示例，先以 62% Swing 听一遍带有拖曳感的律动。",
        "先点左侧 EP-133 面板的 TIMING 进 TIMING 模式，再上下拖动「Y」旋钮，在 50%（机械直拍）与 65%（强烈摇摆）之间对比。",
        "开启底部「键盘打鼓」，按下键盘 123/QWE/ASD/ZXC 在循环播放时叠加你的即兴敲击；播放中按 RECORD 就能直接录进格子！",
      ],
      tip: "官方提示：鬼音（Ghost Note，轻敲的低力度音符）放在军鼓前 1 格或底鼓后半拍，是最快让机械鼓点“像真人打”的秘诀。",
      demoPattern: {
        name: "lesson02_boombap_swing",
        text: DEMO_L2_TEXT,
      },
    },
    {
      id: "l3-groups-keys",
      num: "03",
      title: "分组思维与 KEYS 模式：A 鼓 / B 贝斯 / C 旋律",
      duration: "2 min",
      summary: "学会 Teenage Engineering 官方最推荐的 4 组音色分工，并用 KEYS 模式把单个采样变成钢琴键盘。",
      targetView: "beat",
      hardwareRef: "对应 EP-133：Group A–D 键 + KEYS 按钮 + 按住 KEYS + −/+ 换八度",
      steps: [
        "加载本课 Drum + Bass 示例，观察最后一行 B. 音轨（MIDI 48）。",
        "将鼠标移到 Pattern Grid 里的 B. 行，注意看左侧 EP-133 的 Group B 键亮起青蓝提示——按 B 即可切到贝斯组！",
        "先点一个打击垫（例如 B 组的贝斯），再点 EP-133 面板最左列的「KEYS」：12 个打击垫用这个声音发出 12 个音高（显示 C3–B3，排列为推定），像小键盘一样弹贝斯或旋律。按住 KEYS + −/+ 换八度（鼠标：长按 KEYS 锁住，近似）。",
      ],
      tip: "EP-133 官方标准分工：Group A=鼓组、Group B=贝斯、Group C=和弦/主旋律、Group D=人声或整段循环采样。",
      demoPattern: {
        name: "lesson03_drum_and_bass",
        text: DEMO_L3_TEXT,
      },
    },
    {
      id: "l4-song-commit",
      num: "04",
      title: "从一段鼓到一首歌：Commit 叠变奏与 Song 编曲",
      duration: "2 min",
      summary:
        "学会只用一段好听的 4 小节节奏，通过「Commit 复制变奏」和 Song 时间线，快速拼出前奏、主歌与副歌。",
      targetView: "song",
      hardwareRef: "对应 EP-133：SHIFT + MAIN (Commit) · SONG MODE 编排",
      steps: [
        "在 Beat 页先点击左侧面板的 SHIFT 再点 MAIN/COMMIT，可以把当前改好的节奏立刻保存成一个可复用段落。",
        "切换到「Song 编曲」页，从左侧 Song Parts 把不同段落（如 intro、main、drums_only）拖入或点击 + 加进右侧竖列。",
        "同一竖列里点亮多行（比如鼓 + 贝斯），它们就会同步叠在一起响；横排则是前后推进的歌曲结构，最后点 Export 导出 MIDI / 乐谱。",
      ],
      tip: "在真机上做变奏不怕改坏原曲：先按 SHIFT + MAIN Commit 存好当前 Scene，再放心在下一段加花或删掉底鼓作 Break。",
    },
    {
      id: "l5-sound-fx",
      num: "05",
      title: "捏音色、切采样与 6 大效果器（+ Punch-in FX）",
      duration: "3 min",
      summary: "不仅会打现成音色，还能自己合成底鼓、把一段音频自动切碎（Chop），并用发送效果与推子玩现场。",
      targetView: "sounds",
      hardwareRef: "对应 EP-133：SOUND / SAMPLE / CHOP / FADER / FX 2.0",
      steps: [
        "点击下面「去 Sounds 视图」，在顶部音色工作台试一试「Design 合成」的 Vary ×6，一键随机撞出 6 个新底鼓/合成器音色。",
        "切到「Sample 采样」标签页，点击「Bounce 内录」录下刚才写好的节奏，再用 onsets（自动瞬态切片）切分成单个鼓点。",
        "回到 Beat 页，按住 EP-133 面板的 FADER 再点一个打击垫，就是指定推子要控制的参数（12 个，打击垫对应为推定；鼠标：长按 FADER 锁住，近似）。按住 RECORD 再推推子是录制推子动作。",
      ],
      tip: "真机小彩蛋：播放时按住 EP-133 的 FX 键同时敲击任意打击垫，就会触发压力感应的 Punch-in FX 2.0 即兴特效！",
    },
  ],
  workflowNodes: [
    {
      id: "project",
      title: "1. Project（工程 1–9）",
      badge: "整首歌大文件夹 · 共 9 个",
      plainExplain:
        "一台 EP-133 机身最多保存 9 个彼此独立的 Project（相当于 9 首歌）。常见说法是出厂 1–5 装有演示、6–9 为空（手册未载，待实机核对），适合自己做歌或装 Sound Pack。",
      hardwareCombo: "按住 MAIN + 打击垫 1–9 切换工程",
      studioView: "sounds",
      studioNote: "在 Sounds 页左侧 Pad Map 选 Project 1–9 查看各垫样本，或给 6–9 号空工程一键安装 Pack。",
    },
    {
      id: "group",
      title: "2. Group（A / B / C / D 四分组）",
      badge: "每工程 4 组 × 12 打击垫",
      plainExplain:
        "每个工程内固定分成 A、B、C、D 四个声部组，每组 12 个打击垫。推荐 A 放鼓、B 放贝斯、C 放旋律、D 放循环人声采样。",
      hardwareCombo: "单按左侧 A / B / C / D 切换当前操作组",
      studioView: "beat",
      studioNote: "点 EP-133 面板的 A–D 键即可切换，悬停 Pattern Grid 的音轨还会反向高亮它所在的组。",
    },
    {
      id: "pattern",
      title: "3. Pattern（节奏段落）",
      badge: "每组最多 99 个 · 最长 99 小节",
      plainExplain:
        "一段可循环的演奏记录（比如“A 组 4 小节鼓”）。同一个工程里每组都能分别存 99 个不同的鼓点或旋律段落，默认新建为 1 小节。",
      hardwareCombo: "按住 RECORD + + 加长小节 · 按住 SHIFT + − 退到 1.1.1",
      studioView: "beat",
      studioNote: "Pattern Grid 就是网页版可视化 Pattern 编辑器，同时支持导出标准 MIDI 和五线谱 MusicXML。",
    },
    {
      id: "scene",
      title: "4. Scene（舞台场景快照）",
      badge: "每工程最多 99 个场景",
      plainExplain:
        "Scene 就是把 A/B/C/D 四个组各自选出的 1 个 Pattern 组合拍照定格成一个完整段落（例如 Scene 1 = 只有鼓；Scene 2 = 鼓 + 贝斯）。",
      hardwareCombo: "SHIFT + MAIN (Commit) 定格并复制出下一段",
      studioView: "song",
      studioNote: "对应 Song Timeline 中的每一「竖列」：一列里同时点亮的几行就会作为这个 Scene 一起发声。",
    },
    {
      id: "song",
      title: "5. Song Position（歌曲时间线）",
      badge: "最多 99 个顺序槽位",
      plainExplain:
        "把做好的各个 Scene 按时间顺序串起来（如 前奏 ×2 → 主歌 ×4 → 副歌 ×4），切换到 Song 模式就会从头到尾自动播放整首歌。",
      hardwareCombo: "进入 SONG MODE · −/+ 选择小节顺序位置",
      studioView: "song",
      studioNote:
        "在 Song 视图横向排开段落列、填写重复次数或直接输入文本表达式，点上方「Song」按钮播放全曲。",
    },
  ],
  commitCallout: {
    keys: "SHIFT + MAIN (COMMIT)",
    title: "核心神技：为什么官方教程一直在提「Commit」？",
    body: "写好一段基础鼓后，按一次 Commit 会把当前状态安全存成一个 Scene，并自动复制出完全一样的新场景让你继续往上加贝斯或变奏——就像写代码做版本快照一样，永远不用怕把原本好听的鼓点改乱！",
  },
  screenIcons: [
    {
      layerId: "modeMain",
      category: "mode",
      label: "MAIN 主模式",
      meaning: "处于主节奏与场景编排视图，中央数字显示小节/拍（BAR.BEAT.STEP）。",
      howToTrigger: "按面板上方橙黑双层键 MAIN",
    },
    {
      layerId: "modeSound",
      category: "mode",
      label: "SOUND 音色模式",
      meaning: "正在为当前打击垫挑选 001–999 机内采样，或调节音色编辑页（EDIT）。",
      howToTrigger: "按 SOUND 选音色 · SHIFT + SOUND 进深度调音",
    },
    {
      layerId: "modeTempo",
      category: "mode",
      label: "TEMPO 速度模式",
      meaning: "速度模式：X 旋钮调 BPM、Y 旋钮调节拍器音量（拍号在 MAIN + TEMPO）。",
      howToTrigger: "按 TEMPO，再转 X 旋钮调 BPM",
    },
    {
      layerId: "modeSystem",
      category: "mode",
      label: "SYSTEM / SHIFT 状态",
      meaning: "进入系统数字设置菜单（100–511 代码），或软件中已锁定 SHIFT 次级功能。",
      howToTrigger: "真机 SHIFT + ERASE · 网页点击 SHIFT 键",
    },
    {
      layerId: "barBadge",
      category: "mode",
      label: "BAR 小节指示",
      meaning: "提示当前屏幕数字正在显示或调节小节数 / 段落位置。",
      howToTrigger: "MAIN 主界面 / RECORD + + 增加小节",
    },
    {
      layerId: "bpmBadge",
      category: "mode",
      label: "BPM 速度单位",
      meaning:
        "提示中央数码管显示的是每分钟节拍数（旋钮 60–180；按住 TEMPO + 数字可输入 40–399，Studio 存入时限 40–240）。",
      howToTrigger: "TEMPO 模式下转 X 或按 −/+",
    },
    {
      layerId: "groupA",
      highlightLayers: ["groupA", "meterA"],
      category: "group",
      label: "Group A 指示 & 电平柱",
      meaning: "当前选中 A 组（官方推荐放鼓组 Drums），右侧竖条实时跳动表示触发动态音量。",
      howToTrigger: "按面板第 2 列按键 A",
    },
    {
      layerId: "groupB",
      highlightLayers: ["groupB", "meterB"],
      category: "group",
      label: "Group B 指示 & 电平柱",
      meaning: "当前选中 B 组（官方推荐放贝斯 Bassline），触发时实时反映电平。",
      howToTrigger: "按面板第 2 列按键 B",
    },
    {
      layerId: "groupC",
      highlightLayers: ["groupC", "meterC"],
      category: "group",
      label: "Group C 指示 & 电平柱",
      meaning: "当前选中 C 组（官方推荐放和弦/主旋律），在屏幕上以标志性洋红/青区分。",
      howToTrigger: "按面板第 2 列按键 C",
    },
    {
      layerId: "groupD",
      highlightLayers: ["groupD", "meterD"],
      category: "group",
      label: "Group D 指示 & 电平柱",
      meaning: "当前选中 D 组（官方推荐放人声与循环长采样 Loops）。",
      howToTrigger: "按面板第 2 列按键 D",
    },
    {
      layerId: "playIcon",
      category: "transport",
      label: "PLAY 播放中",
      meaning: "走带正在运行播放当前 Pattern 或 Song。",
      howToTrigger: "按 PLAY 键（或空格键）",
    },
    {
      layerId: "recIcon",
      category: "transport",
      label: "REC 录音待命",
      meaning: "红色警示图标：已进入实时录制或步进写入待命状态。",
      howToTrigger: "按右下角橙色 RECORD 键",
    },
    {
      layerId: "loopIcon",
      category: "transport",
      label: "LOOP 循环开启",
      meaning: "播放到当前 Pattern 末尾会自动无缝回到第 1 拍重播。",
      howToTrigger:
        "顶部「循环」按钮；实机按 SHIFT + TEMPO 开启（按 TEMPO 立即退出，按 MAIN 在下一小节退出）",
    },
    {
      layerId: "metronomeIcon",
      category: "transport",
      label: "METRONOME 节拍器",
      meaning: "表示节拍器或时钟节拍高亮跟着速度闪烁。",
      howToTrigger: "SHIFT + ERASE 进系统设置 → sequencer → met 选模式；音量在 TEMPO 模式下转 Y 旋钮",
    },
    {
      layerId: "swingIcon",
      category: "transport",
      label: "SWING 摇摆感启用",
      meaning: "当前节奏设置了大于 50% 的 Swing（偶数步进微延后，产生人为律动）。",
      howToTrigger: "按 TIMING 再转 Y 旋钮（Studio 也可用 Pattern Grid 的 Swing 滑块）",
    },
    {
      layerId: "keysIcon",
      category: "transport",
      label: "KEYS 音阶键盘模式",
      meaning:
        "12 个打击垫正用选中的声音发出不同音高（默认半音阶，按住 KEYS + Y 换音阶），可像琴键一样弹奏。",
      howToTrigger: "先按一个打击垫，再按 KEYS",
    },
    {
      layerId: "faderIcon",
      category: "transport",
      label: "FADER 推子调制激活",
      meaning: "正在滑动左侧物理推子或已记录该分组的推子自动化曲线。",
      howToTrigger: "拖动左侧推子；按住 FADER + 打击垫指派参数（Studio 鼠标：长按 FADER 锁住，近似）",
    },
    {
      layerId: "fxIcon",
      category: "io",
      label: "FX 效果器激活",
      meaning: "主发送效果器（Delay/Reverb/Distortion 等）或 Punch-in FX 正在生效。",
      howToTrigger: "按面板 FX 键或按住 FX + Pad",
    },
    {
      layerId: "dialX",
      category: "io",
      label: "X / Y 旋钮指示",
      highlightLayers: ["dialX", "dialY"],
      meaning: "提示当前界面左右两个矮帽编码器分别绑定了核心微调参数。",
      howToTrigger: "拖动橙色 X 旋钮或黑色 Y 旋钮",
    },
    {
      layerId: "midiIcon",
      highlightLayers: ["midiIcon", "syncIcon"],
      category: "io",
      label: "MIDI / SYNC 连接",
      meaning: "USB MIDI 或 3.5mm Sync 时钟端口已正常接通外部设备 / 本软件。",
      howToTrigger: "用 USB-C 线连接电脑并选择 EP-133 端口",
    },
    {
      layerId: "stereoIcon",
      category: "io",
      label: "STEREO 立体声监听",
      meaning: "当前音频通路（或电脑内置合成器）以立体声双通道输出。",
      howToTrigger: "开启顶部「试听」或连接立体声输出",
    },
    {
      layerId: "batteryIcon",
      highlightLayers: ["batteryIcon", "rightMeterTop", "rightMeterMid", "rightMeterBot"],
      category: "io",
      label: "电量与主电平柱",
      meaning: "电池供电图标与屏幕最右侧总输出立体声实时电平刻度。",
      howToTrigger: "开机供电即亮；右侧随触发强度实时跳动",
    },
  ],
  cheatsheetItems: [
    {
      id: "c-project",
      category: "record",
      keys: "MAIN + 1–9",
      title: "切换机内工程 Project",
      detail: "按住 MAIN 再按 1–9 切换工程（出厂 1–5 有演示、6–9 为空的说法手册未载，待实机核对）。",
    },
    {
      id: "c-commit",
      category: "record",
      keys: "SHIFT + MAIN",
      title: "Commit 定格并复制变奏",
      detail: "把当前所有 Group 组合保存成新 Scene 并以此为底继续改下一段，不改坏原曲。",
    },
    {
      id: "c-liverec",
      category: "record",
      keys: "RECORD → PLAY",
      title: "4 拍倒数实时录音",
      detail: "听到 4 下滴答倒数后直接拍打击垫录鼓点或旋律，再按一次 RECORD 退回试听。",
    },
    {
      id: "c-steprec",
      category: "record",
      keys: "按住 RECORD + Pad",
      title: "步进精准写入",
      detail: "不播放也能编鼓：按住 RECORD 不松手同时敲想录的打击垫，写入当前步进格。",
    },
    {
      id: "c-extend",
      category: "record",
      keys: "按住 RECORD + −/+ · 翻倍：RECORD 待命后按住 SHIFT + +",
      title: "调整 / 翻倍 Pattern 长度",
      detail:
        "默认 Pattern 只有 1 小节。按住 RECORD 再按 + 或 − 一次增减一小节（最长 99 小节）。要连音符一起翻倍，先按一下 RECORD 进入待命，再按住 SHIFT + +，已有内容会复制到新增的小节。",
    },
    {
      id: "c-step1",
      category: "record",
      keys: "按住 SHIFT + −",
      title: "一次退一小节，按住退回 1.1.1",
      detail: "SHIFT + −／+ 一次移一小节；按住 SHIFT + − 不放会连续退，直到屏幕显示 1.1.1。",
    },
    {
      id: "c-sound",
      category: "edit",
      keys: "SHIFT + SOUND",
      title: "进入 6 页 Sound Edit 调音",
      detail:
        "共 6 页：sound（X 选 oneshot / key / legato，Y 调声像）、trim 首尾裁剪、envelope 包络、time（按 BPM 或小节做时间伸缩、反向播放）、MIDI、mute group 静音组。按住 SHIFT + SOUND 约 2 秒才会保存。",
    },
    {
      id: "c-keys-arp",
      category: "edit",
      keys: "按住 KEYS + −/+ / X / Y / 打击垫 · KEYS 模式中按住 TIMING + 多个打击垫",
      title: "KEYS：八度、调、音阶、移调 / 琶音",
      detail:
        "先按一个打击垫再按 KEYS 进 KEYS 模式。按住 KEYS + −/+ 换八度、+ X 换调、+ Y 换音阶、+ 打击垫移调。琶音：在 KEYS 模式按住 TIMING 再按住多个打击垫，依按下顺序轮流发声，只对 oneshot／legato 声音有效。",
    },
    {
      id: "c-fader",
      category: "edit",
      keys: "按住 FADER + 带丝印 Pad · 录制：按住 RECORD 推推子",
      title: "指派推子功能 / 录制推子动作",
      detail:
        "推子默认控制该 GROUP 的音量。按住 FADER 再按 Pad，可改成丝印上的参数（LEVEL/PITCH/LPF/HPF/→FX/ATK/REL…），这一步只是指派。要把推子动作录进 Pattern，是按住 RECORD 再推推子。停止时按住 ERASE + FADER 约 2 秒可清除推子录制。",
    },
    {
      id: "c-timing",
      category: "edit",
      keys: "TIMING → X · 按住 TIMING + Pad",
      title: "格值切换 & Note Repeat 连击",
      detail:
        "TIMING 模式转 X 选 8 种格值（1/1、1/2、1/4、1/8、1/8T、1/16、1/16T、1/32）；按住 TIMING + 打击垫就能打出 Trap 风格的滚奏 Hi-Hat。",
    },
    {
      id: "c-chop",
      category: "edit",
      keys: "按一下 SAMPLE → 按住空 Pad · SHIFT + SAMPLE 进 Chop",
      title: "录音采样与 Chop 切片",
      detail:
        "按一下 SAMPLE 进入采样模式（不用一直按住），再按住空 Pad 开始录、放开停止；−/+ 切换输入来源，X 旋钮调增益，Y 旋钮调触发门槛。按住 SHIFT 再按 SAMPLE 进 Chop：按 Pad 是现场切（第一下开始放样本）；选 GROUP 再用 −/+ 设片数是自动切，会覆盖该 GROUP 原本的 Pad 指派。",
    },
    {
      id: "c-erase",
      category: "edit",
      keys: "按住 ERASE + Pad",
      title: "擦除单轨音符",
      detail: "保留其他鼓点，只把这一颗不需要的采样音符从当前 Pattern 清空。",
    },
    {
      id: "c-fx-delay",
      category: "fx",
      keys: "FX · Delay 延迟回声",
      title: "主发送 FX 1：空间回声",
      detail: "把选中分组推子往上推即送入回声，让鼓点或人声产生山谷般的节奏重复。",
      knobHint: "X = 回声间隔时间（Length） · Y = 重复次数（Feedback）",
    },
    {
      id: "c-fx-reverb",
      category: "fx",
      keys: "FX · Reverb 混响",
      title: "主发送 FX 2：空间混响",
      detail: "从小房间到大教堂，为干涩的军鼓或旋律铺一层空气感尾韵。",
      knobHint: "X = 房间大小与尾音长度 · Y = 明暗滤波音色（Color）",
    },
    {
      id: "c-fx-dist",
      category: "fx",
      keys: "FX · Distortion 失真",
      title: "主发送 FX 3：过载失真",
      detail: "削波放大让底鼓或贝斯变得更燥、更有颗粒感和冲击力。",
      knobHint: "X = 失真驱动量（Drive） · Y = 共振滤波色彩（Color）",
    },
    {
      id: "c-fx-chorus",
      category: "fx",
      keys: "FX · Chorus 合唱",
      title: "主发送 FX 4：立体声加厚",
      detail: "复制信号做轻微调制晃动，特别适合把电钢琴、Pad 或和弦撑宽变厚。",
      knobHint: "X = 晃动速率（Modulation） · Y = 反馈深度（Feedback）",
    },
    {
      id: "c-fx-filter",
      category: "fx",
      keys: "FX · Filter 滤波器",
      title: "主发送 FX 5：总滤波扫频",
      detail: "做 DJ 风格的段落过渡神器——拧死高频只留水下闷低频，或切掉低频准备进副歌。",
      knobHint: "X = 截止频率（左切高频 / 右切低频） · Y = 尖锐共振（Resonance）",
    },
    {
      id: "c-fx-comp",
      category: "fx",
      keys: "FX · Compressor 压缩器",
      title: "主发送 FX 6：动态压实",
      detail: "压住过大的峰值同时抬高整体响度，让散乱的鼓点瞬间抱团、拳拳到肉。",
      knobHint: "X = 驱动输入量（Drive） · Y = 响应速度（Speed）",
    },
    {
      id: "c-fx-punch",
      category: "fx",
      keys: "按住 FX + 打击垫 · FX + Group",
      title: "Punch-in FX 2.0 即兴特效 & 分组独奏",
      detail:
        "播放时按住 FX 再按打击垫触发 punch-in 效果（会读按压力度）：手册只写到 FX + 1＝beat repeat 与 tape stop，其他打击垫的效果待实机核对。播放中按住 FX + A~D 可独奏某几组。",
    },
    {
      id: "c-sys-enter",
      category: "system",
      keys: "SHIFT + ERASE (SYSTEM)",
      title: "进入系统设置（直接输入 3 位数字 + ENTER）",
      detail: "可用 −/+ 翻看，也能直接按数字键敲代码跳入配置页，按 SHIFT + ENTER 返回上一级。",
    },
    {
      id: "c-sys-100",
      category: "system",
      keys: "100 / 101 / 102",
      title: "系统代码：MIDI 时钟同步模式",
      detail:
        "100 关闭（默认）、101 仅接收外部时钟（Slave）、102 仅对外输出时钟（Master）（各代码内容未逐码核对手册，待核对）。",
    },
    {
      id: "c-sys-110",
      category: "system",
      keys: "110 / 111–126",
      title: "系统代码：MIDI 收发通道",
      detail:
        "110 接收全部通道/Channel 1 发送；111–126 指定仅收发在 MIDI Channel 1–16（各代码内容未逐码核对手册，待核对）。",
    },
    {
      id: "c-sys-301",
      category: "system",
      keys: "301 + ENTER",
      title: "系统代码：开启打击垫力度感应",
      detail: "出厂打击垫没有力度，要在这里开启（可选 off／hi／low）：轻拍声音小、重拍声音大。",
    },
  ],
};

const ZH_TW_GUIDE: Ep133GuideContent = {
  lessons: [
    {
      id: "l1-beat",
      num: "01",
      title: "1 分鐘打出第一段經典 4/4 拍鼓點",
      duration: "1 min",
      summary: "對應官方《Get Started 7.2》：認識四拍大鼓（Four-on-the-Floor）和反拍小鼓，立刻聽見節奏。",
      targetView: "beat",
      hardwareRef: "對應 EP-133：MAIN 模式 + 4×3 Pad（Group A 鼓組）",
      steps: [
        "點下方「載入本課範例」把經典 House/流行大鼓寫進 Pattern Grid（無需硬體也能開電腦試聽）。",
        "按鍵盤空格（或頂部 Pattern）開始循環播放，看著紅色播放頭掃過 1.1 → 1.4。",
        "用左側畫筆（普通 x / 重音 X / 弱音 o / 擦除 ·）在 hat 行多點幾個格子，感受 hi-hat 鬆緊變化。",
      ],
      tip: "在 Beat 頁裡，1.1.1、1.2.1、1.3.1、1.4.1 就是每小節的 4 個重拍：bottom row「.」通常是 Kick，第 3 行「1」通常是 Snare。",
      demoPattern: {
        name: "lesson01_four_on_floor",
        text: DEMO_L1_TEXT,
      },
    },
    {
      id: "l2-swing",
      num: "02",
      title: "玩轉 BPM 與 Swing：做出慵懶 Boom Bap 律動",
      duration: "2 min",
      summary:
        "同樣幾個鼓點，把 BPM 降到 90、Swing 拉到 62%，加上重音（X）與鬼音（o），立刻變身老派 Hip-Hop。",
      targetView: "beat",
      hardwareRef: "對應 EP-133：TEMPO 模式轉 X 調 BPM · TIMING 模式轉 Y 調 Swing",
      steps: [
        "載入本課 Boom Bap 範例，先以 62% Swing 聽一遍帶有拖曳感的律動。",
        "先點左側 EP-133 面板的 TIMING 進 TIMING 模式，再上下拖動「Y」旋鈕，在 50%（機械直拍）與 65%（強烈搖擺）之間對比。",
        "開啟底部「鍵盤打鼓」，按下鍵盤 123/QWE/ASD/ZXC 在循環播放時疊加你的即興敲擊；播放中按 RECORD 就能直接錄進格子！",
      ],
      tip: "官方提示：鬼音（Ghost Note，輕敲的低力度音符）放在小鼓前 1 格或大鼓後半拍，是最快讓機械鼓點「像真人打」的秘訣。",
      demoPattern: {
        name: "lesson02_boombap_swing",
        text: DEMO_L2_TEXT,
      },
    },
    {
      id: "l3-groups-keys",
      num: "03",
      title: "群組思維與 KEYS 模式：A 鼓 / B 貝斯 / C 旋律",
      duration: "2 min",
      summary: "學會 Teenage Engineering 官方最推薦的 4 組音色分工，並用 KEYS 模式把單個採樣變成鋼琴鍵盤。",
      targetView: "beat",
      hardwareRef: "對應 EP-133：Group A–D 鍵 + KEYS 按鈕 + 按住 KEYS + −/+ 換八度",
      steps: [
        "載入本課 Drum + Bass 範例，觀察最後一行 B. 音軌（MIDI 48）。",
        "將滑鼠移到 Pattern Grid 裡的 B. 行，注意看左側 EP-133 的 Group B 鍵亮起青藍提示——按 B 即可切到貝斯組！",
        "先點一個 Pad（例如 B 組的貝斯），再點 EP-133 面板最左列的「KEYS」：12 個 Pad 用這個聲音發出 12 個音高（顯示 C3–B3，排列為推定），像小鍵盤一樣彈貝斯或旋律。按住 KEYS + −/+ 換八度（滑鼠：長按 KEYS 鎖住，近似）。",
      ],
      tip: "EP-133 官方標準分工：Group A=鼓組、Group B=貝斯、Group C=和弦/主旋律、Group D=人聲或整段循環採樣。",
      demoPattern: {
        name: "lesson03_drum_and_bass",
        text: DEMO_L3_TEXT,
      },
    },
    {
      id: "l4-song-commit",
      num: "04",
      title: "從一段鼓到一首歌：Commit 疊變奏與 Song 編曲",
      duration: "2 min",
      summary:
        "學會只用一段好聽的 4 小節節奏，透過「Commit 複製變奏」和 Song 時間軸，快速拼出前奏、主歌與副歌。",
      targetView: "song",
      hardwareRef: "對應 EP-133：SHIFT + MAIN (Commit) · SONG MODE 編排",
      steps: [
        "在 Beat 頁先點選左側面板的 SHIFT 再點 MAIN/COMMIT，可以把目前改好的節奏立刻儲存成一個可重複使用的段落。",
        "切換到「Song 編曲」頁，從左側 Song Parts 把不同段落（如 intro、main、drums_only）拖入或點選 + 加進右側豎列。",
        "同一豎列裡點亮多行（比如鼓 + 貝斯），它們就會同步疊在一起響；橫排則是前後推進的歌曲結構，最後點 Export 匯出 MIDI / 樂譜。",
      ],
      tip: "在真機上做變奏不怕改壞原曲：先按 SHIFT + MAIN Commit 存好目前 Scene，再放心在下一段加花或刪掉大鼓作 Break。",
    },
    {
      id: "l5-sound-fx",
      num: "05",
      title: "捏音色、切採樣與 6 大效果器（+ Punch-in FX）",
      duration: "3 min",
      summary: "不僅會打現成音色，還能自己合成大鼓、把一段音訊自動切碎（Chop），並用傳送效果與推桿玩現場。",
      targetView: "sounds",
      hardwareRef: "對應 EP-133：SOUND / SAMPLE / CHOP / FADER / FX 2.0",
      steps: [
        "點選下面「去 Sounds 檢視」，在頂部音色工作區試一試「Design 合成」的 Vary ×6，一鍵隨機撞出 6 個新大鼓/合成器音色。",
        "切到「Sample 採樣」標籤頁，點選「Bounce 內錄」錄下剛才寫好的節奏，再用 onsets（自動瞬態切片）切分成單個鼓點。",
        "回到 Beat 頁，按住 EP-133 面板的 FADER 再點一個 Pad，就是指定推桿要控制的參數（12 個，Pad 對應為推定；滑鼠：長按 FADER 鎖住，近似）。按住 RECORD 再推推桿是錄製推桿動作。",
      ],
      tip: "真機小彩蛋：播放時按住 EP-133 的 FX 鍵同時敲擊任意 Pad，就會觸發壓力感應的 Punch-in FX 2.0 即興特效！",
    },
  ],
  workflowNodes: [
    {
      id: "project",
      title: "1. Project（專案 1–9）",
      badge: "整首歌大資料夾 · 共 9 個",
      plainExplain:
        "一台 EP-133 機身最多儲存 9 個彼此獨立的 Project（相當於 9 首歌）。常見說法是出廠 1–5 裝有示範曲、6–9 為空（手冊未載，待實機核對），適合自己做歌或裝 Sound Pack。",
      hardwareCombo: "按住 MAIN + Pad 1–9 切換專案",
      studioView: "sounds",
      studioNote: "在 Sounds 頁左側 Pad Map 選 Project 1–9 檢視各 Pad 樣本，或給 6–9 號空專案一鍵安裝 Pack。",
    },
    {
      id: "group",
      title: "2. Group（A / B / C / D 四群組）",
      badge: "每專案 4 組 × 12 Pad",
      plainExplain:
        "每個專案內固定分成 A、B、C、D 四個聲部組，每組 12 個 Pad。推薦 A 放鼓、B 放貝斯、C 放旋律、D 放循環人聲採樣。",
      hardwareCombo: "單按左側 A / B / C / D 切換目前操作組",
      studioView: "beat",
      studioNote: "點 EP-133 面板的 A–D 鍵即可切換，游標移到 Pattern Grid 的音軌上時，它所在的組也會亮起。",
    },
    {
      id: "pattern",
      title: "3. Pattern",
      badge: "每組最多 99 個 · 最長 99 小節",
      plainExplain:
        "一段可循環的演奏記錄（比如「A 組 4 小節鼓」）。同一個專案裡每組都能分別存 99 個不同的鼓點或旋律段落，預設新增為 1 小節。",
      hardwareCombo: "按住 RECORD + + 加長小節 · 按住 SHIFT + − 退到 1.1.1",
      studioView: "beat",
      studioNote: "Pattern Grid 就是網頁版視覺化 Pattern 編輯器，同時支援匯出標準 MIDI 和五線譜 MusicXML。",
    },
    {
      id: "scene",
      title: "4. Scene（舞台快照）",
      badge: "每專案最多 99 個 scene",
      plainExplain:
        "Scene 就是把 A/B/C/D 四個組各自選出的 1 個 Pattern 組合拍照定格成一個完整段落（例如 Scene 1 = 只有鼓；Scene 2 = 鼓 + 貝斯）。",
      hardwareCombo: "SHIFT + MAIN (Commit) 定格並複製出下一段",
      studioView: "song",
      studioNote: "對應 Song Timeline 中的每一「豎列」：一列裡同時點亮的幾行就會作為這個 Scene 一起發聲。",
    },
    {
      id: "song",
      title: "5. Song Position（歌曲時間軸）",
      badge: "最多 99 個順序槽位",
      plainExplain:
        "把做好的各個 Scene 按時間順序串起來（如 前奏 ×2 → 主歌 ×4 → 副歌 ×4），切換到 Song 模式就會從頭到尾自動播放整首歌。",
      hardwareCombo: "進入 SONG MODE · −/+ 選擇小節順序位置",
      studioView: "song",
      studioNote:
        "在 Song 檢視橫向排開段落列、填寫重複次數或直接輸入文字表示式，點上方「Song」按鈕播放全曲。",
    },
  ],
  commitCallout: {
    keys: "SHIFT + MAIN (COMMIT)",
    title: "核心神技：為什麼官方教學一直在提「Commit」？",
    body: "寫好一段基礎鼓後，按一次 Commit 會把目前狀態安全存成一個 Scene，並自動複製出完全一樣的新 scene 讓你繼續往上加貝斯或變奏——就像寫程式碼做版本快照一樣，永遠不用怕把原本好聽的鼓點改亂！",
  },
  screenIcons: [
    {
      layerId: "modeMain",
      category: "mode",
      label: "MAIN 主模式",
      meaning: "處於主節奏與 scene 編排檢視，中央數字顯示小節/拍（BAR.BEAT.STEP）。",
      howToTrigger: "按面板上方橙黑雙層鍵 MAIN",
    },
    {
      layerId: "modeSound",
      category: "mode",
      label: "SOUND 音色模式",
      meaning: "正在為目前 Pad 挑選 001–999 機內採樣，或調節音色編輯頁（EDIT）。",
      howToTrigger: "按 SOUND 選音色 · SHIFT + SOUND 進深度調音",
    },
    {
      layerId: "modeTempo",
      category: "mode",
      label: "TEMPO 速度模式",
      meaning: "速度模式：X 旋鈕調 BPM、Y 旋鈕調節拍器音量（拍號在 MAIN + TEMPO）。",
      howToTrigger: "按 TEMPO，再轉 X 旋鈕調 BPM",
    },
    {
      layerId: "modeSystem",
      category: "mode",
      label: "SYSTEM / SHIFT 狀態",
      meaning: "進入系統數字設定選單（100–511 代碼），或軟體中已鎖定 SHIFT 次級功能。",
      howToTrigger: "真機 SHIFT + ERASE · 網頁點選 SHIFT 鍵",
    },
    {
      layerId: "barBadge",
      category: "mode",
      label: "BAR 小節指示",
      meaning: "提示目前螢幕數字正在顯示或調節小節數 / 段落位置。",
      howToTrigger: "MAIN 主介面 / RECORD + + 增加小節",
    },
    {
      layerId: "bpmBadge",
      category: "mode",
      label: "BPM 速度單位",
      meaning:
        "提示中央七段顯示器顯示的是每分鐘節拍數（旋鈕 60–180；按住 TEMPO + 數字可輸入 40–399，Studio 存入時限 40–240）。",
      howToTrigger: "TEMPO 模式下轉 X 或按 −/+",
    },
    {
      layerId: "groupA",
      highlightLayers: ["groupA", "meterA"],
      category: "group",
      label: "Group A 指示 & 電平柱",
      meaning: "目前選中 A 組（官方推薦放鼓組 Drums），右側豎條即時跳動表示觸發動態音量。",
      howToTrigger: "按面板第 2 列按鍵 A",
    },
    {
      layerId: "groupB",
      highlightLayers: ["groupB", "meterB"],
      category: "group",
      label: "Group B 指示 & 電平柱",
      meaning: "目前選中 B 組（官方推薦放貝斯 Bassline），觸發時即時反映電平。",
      howToTrigger: "按面板第 2 列按鍵 B",
    },
    {
      layerId: "groupC",
      highlightLayers: ["groupC", "meterC"],
      category: "group",
      label: "Group C 指示 & 電平柱",
      meaning: "目前選中 C 組（官方推薦放和弦/主旋律），在螢幕上以標誌性洋紅/青區分。",
      howToTrigger: "按面板第 2 列按鍵 C",
    },
    {
      layerId: "groupD",
      highlightLayers: ["groupD", "meterD"],
      category: "group",
      label: "Group D 指示 & 電平柱",
      meaning: "目前選中 D 組（官方推薦放人聲與循環長採樣 Loops）。",
      howToTrigger: "按面板第 2 列按鍵 D",
    },
    {
      layerId: "playIcon",
      category: "transport",
      label: "PLAY 播放中",
      meaning: "走帶正在執行播放目前 Pattern 或 Song。",
      howToTrigger: "按 PLAY 鍵（或空格鍵）",
    },
    {
      layerId: "recIcon",
      category: "transport",
      label: "REC 錄音待命",
      meaning: "紅色警示圖示：已進入即時錄製或逐格寫入待命狀態。",
      howToTrigger: "按右下角橙色 RECORD 鍵",
    },
    {
      layerId: "loopIcon",
      category: "transport",
      label: "LOOP 循環開啟",
      meaning: "播放到目前 Pattern 末尾會自動無縫回到第 1 拍重播。",
      howToTrigger:
        "頂部「循環」按鈕；實機按 SHIFT + TEMPO 開啟（按 TEMPO 立即退出，按 MAIN 在下一小節退出）",
    },
    {
      layerId: "metronomeIcon",
      category: "transport",
      label: "METRONOME 節拍器",
      meaning: "表示節拍器或時鐘節拍跟著速度亮起閃爍。",
      howToTrigger: "SHIFT + ERASE 進系統設定 → sequencer → met 選模式；音量在 TEMPO 模式下轉 Y 旋鈕",
    },
    {
      layerId: "swingIcon",
      category: "transport",
      label: "SWING 搖擺感啟用",
      meaning: "目前節奏設定了大於 50% 的 Swing（偶數格微延後，產生人為律動）。",
      howToTrigger: "按 TIMING 再轉 Y 旋鈕（Studio 也可用 Pattern Grid 的 Swing 滑桿）",
    },
    {
      layerId: "keysIcon",
      category: "transport",
      label: "KEYS 音階鍵盤模式",
      meaning: "12 個 Pad 正用選中的聲音發出不同音高（預設半音階，按住 KEYS + Y 換音階），可像琴鍵一樣彈奏。",
      howToTrigger: "先按一個 Pad，再按 KEYS",
    },
    {
      layerId: "faderIcon",
      category: "transport",
      label: "FADER 推桿調變啟用",
      meaning: "正在滑動左側物理推桿或已記錄該群組的推桿自動化曲線。",
      howToTrigger: "拖動左側推桿；按住 FADER + Pad 指派參數（Studio 滑鼠：長按 FADER 鎖住，近似）",
    },
    {
      layerId: "fxIcon",
      category: "io",
      label: "FX 效果器啟用",
      meaning: "主傳送效果器（Delay/Reverb/Distortion 等）或 Punch-in FX 正在生效。",
      howToTrigger: "按面板 FX 鍵或按住 FX + Pad",
    },
    {
      layerId: "dialX",
      category: "io",
      label: "X / Y 旋鈕指示",
      highlightLayers: ["dialX", "dialY"],
      meaning: "提示目前介面左右兩個矮帽編碼器分別綁定了核心微調參數。",
      howToTrigger: "拖動橙色 X 旋鈕或黑色 Y 旋鈕",
    },
    {
      layerId: "midiIcon",
      highlightLayers: ["midiIcon", "syncIcon"],
      category: "io",
      label: "MIDI / SYNC 連線",
      meaning: "USB MIDI 或 3.5mm Sync 時鐘埠已正常接通外部裝置 / 本軟體。",
      howToTrigger: "用 USB-C 線連線電腦並選擇 EP-133 埠",
    },
    {
      layerId: "stereoIcon",
      category: "io",
      label: "STEREO 立體聲監聽",
      meaning: "目前音訊通路（或電腦內建合成器）以立體聲雙通道輸出。",
      howToTrigger: "開啟頂部「試聽」或連線立體聲輸出",
    },
    {
      layerId: "batteryIcon",
      highlightLayers: ["batteryIcon", "rightMeterTop", "rightMeterMid", "rightMeterBot"],
      category: "io",
      label: "電量與主電平柱",
      meaning: "電池供電圖示與螢幕最右側總輸出立體聲即時電平刻度。",
      howToTrigger: "開機供電即亮；右側隨觸發強度即時跳動",
    },
  ],
  cheatsheetItems: [
    {
      id: "c-project",
      category: "record",
      keys: "MAIN + 1–9",
      title: "切換機內專案 Project",
      detail: "按住 MAIN 再按 1–9 切換專案（出廠 1–5 有示範曲、6–9 為空的說法手冊未載，待實機核對）。",
    },
    {
      id: "c-commit",
      category: "record",
      keys: "SHIFT + MAIN",
      title: "Commit 定格並複製變奏",
      detail: "把目前所有 Group 組合儲存成新 Scene 並以此為底繼續改下一段，不改壞原曲。",
    },
    {
      id: "c-liverec",
      category: "record",
      keys: "RECORD → PLAY",
      title: "4 拍數拍即時錄音",
      detail: "聽到 4 下滴答數拍後直接拍 Pad 錄鼓點或旋律，再按一次 RECORD 退回試聽。",
    },
    {
      id: "c-steprec",
      category: "record",
      keys: "按住 RECORD + Pad",
      title: "逐格精準寫入",
      detail: "不播放也能編鼓：按住 RECORD 不鬆手同時敲想錄的 Pad，寫入目前格子。",
    },
    {
      id: "c-extend",
      category: "record",
      keys: "按住 RECORD + −/+ · 翻倍：RECORD 待命後按住 SHIFT + +",
      title: "調整 / 翻倍 Pattern 長度",
      detail:
        "預設 Pattern 只有 1 小節。按住 RECORD 再按 + 或 − 一次增減一小節（最長 99 小節）。要連音符一起翻倍，先按一下 RECORD 進入待命，再按住 SHIFT + +，已有內容會複製到新增的小節。",
    },
    {
      id: "c-step1",
      category: "record",
      keys: "按住 SHIFT + −",
      title: "一次退一小節，按住退回 1.1.1",
      detail: "SHIFT + −／+ 一次移一小節；按住 SHIFT + − 不放會連續退，直到螢幕顯示 1.1.1。",
    },
    {
      id: "c-sound",
      category: "edit",
      keys: "SHIFT + SOUND",
      title: "進入 6 頁 Sound Edit 調音",
      detail:
        "共 6 頁：sound（X 選 oneshot / key / legato，Y 調聲像）、trim 首尾裁剪、envelope 包絡、time（按 BPM 或小節做時間伸縮、反向播放）、MIDI、mute group 靜音組。按住 SHIFT + SOUND 約 2 秒才會儲存。",
    },
    {
      id: "c-keys-arp",
      category: "edit",
      keys: "按住 KEYS + −/+ / X / Y / Pad · KEYS 模式中按住 TIMING + 多個 Pad",
      title: "KEYS：八度、調、音階、移調 / 琶音",
      detail:
        "先按一個 Pad 再按 KEYS 進 KEYS 模式。按住 KEYS + −/+ 換八度、+ X 換調、+ Y 換音階、+ Pad 移調。琶音：在 KEYS 模式按住 TIMING 再按住多個 Pad，依按下順序輪流發聲，只對 oneshot／legato 聲音有效。",
    },
    {
      id: "c-fader",
      category: "edit",
      keys: "按住 FADER + 帶絲印 Pad · 錄製：按住 RECORD 推推桿",
      title: "指派推桿功能 / 錄製推桿動作",
      detail:
        "推桿預設控制該 GROUP 的音量。按住 FADER 再按 Pad，可改成絲印上的參數（LEVEL/PITCH/LPF/HPF/→FX/ATK/REL…），這一步只是指派。要把推桿動作錄進 Pattern，是按住 RECORD 再推推桿。停止時按住 ERASE + FADER 約 2 秒可清除推桿錄製。",
    },
    {
      id: "c-timing",
      category: "edit",
      keys: "TIMING → X · 按住 TIMING + Pad",
      title: "格值切換 & Note Repeat 連擊",
      detail:
        "TIMING 模式轉 X 選 8 種格值（1/1、1/2、1/4、1/8、1/8T、1/16、1/16T、1/32）；按住 TIMING + Pad 就能打出 Trap 風格的滾奏 hi-hat。",
    },
    {
      id: "c-chop",
      category: "edit",
      keys: "按一下 SAMPLE → 按住空 Pad · SHIFT + SAMPLE 進 Chop",
      title: "錄音取樣與 Chop 切片",
      detail:
        "按一下 SAMPLE 進入取樣模式（不用一直按住），再按住空 Pad 開始錄、放開停止；−/+ 切換輸入來源，X 旋鈕調增益，Y 旋鈕調觸發門檻。按住 SHIFT 再按 SAMPLE 進 Chop：按 Pad 是現場切（第一下開始放樣本）；選 GROUP 再用 −/+ 設片數是自動切，會覆蓋該 GROUP 原本的 Pad 指派。",
    },
    {
      id: "c-erase",
      category: "edit",
      keys: "按住 ERASE + Pad",
      title: "擦除單軌音符",
      detail: "保留其他鼓點，只把這一顆不需要的採樣音符從目前 Pattern 清除。",
    },
    {
      id: "c-fx-delay",
      category: "fx",
      keys: "FX · Delay 延遲迴聲",
      title: "主傳送 FX 1：空間回聲",
      detail: "把選中群組推桿往上推即送入回聲，讓鼓點或人聲產生山谷般的節奏重複。",
      knobHint: "X = 回聲間隔時間（Length） · Y = 重複次數（Feedback）",
    },
    {
      id: "c-fx-reverb",
      category: "fx",
      keys: "FX · Reverb 殘響",
      title: "主傳送 FX 2：空間殘響",
      detail: "從小房間到大教堂，為乾澀的小鼓或旋律鋪一層空氣感尾韻。",
      knobHint: "X = 房間大小與尾音長度 · Y = 明暗濾波音色（Color）",
    },
    {
      id: "c-fx-dist",
      category: "fx",
      keys: "FX · Distortion 破音",
      title: "主傳送 FX 3：過載破音",
      detail: "削波放大讓大鼓或貝斯變得更燥、更有顆粒感和衝擊力。",
      knobHint: "X = 破音驅動量（Drive） · Y = 共振濾波色彩（Color）",
    },
    {
      id: "c-fx-chorus",
      category: "fx",
      keys: "FX · Chorus 合聲",
      title: "主傳送 FX 4：立體聲加厚",
      detail: "複製訊號做輕微調變晃動，特別適合把電鋼琴、Pad 或和弦撐寬變厚。",
      knobHint: "X = 晃動速率（Modulation） · Y = 回授深度（Feedback）",
    },
    {
      id: "c-fx-filter",
      category: "fx",
      keys: "FX · Filter 濾波器",
      title: "主傳送 FX 5：總濾波掃頻",
      detail: "做 DJ 風格的段落過渡神器——把高頻切到底只留水下悶低頻，或切掉低頻準備進副歌。",
      knobHint: "X = 截止頻率（左切高頻 / 右切低頻） · Y = 尖銳共振（Resonance）",
    },
    {
      id: "c-fx-comp",
      category: "fx",
      keys: "FX · Compressor 壓縮器",
      title: "主傳送 FX 6：動態壓實",
      detail: "壓住過大的峰值同時抬高整體響度，讓散亂的鼓點瞬間抱團、拳拳到肉。",
      knobHint: "X = 驅動輸入量（Drive） · Y = 響應速度（Speed）",
    },
    {
      id: "c-fx-punch",
      category: "fx",
      keys: "按住 FX + Pad · FX + Group",
      title: "Punch-in FX 2.0 即興特效 & 群組 solo",
      detail:
        "播放時按住 FX 再按 Pad 觸發 punch-in 效果（會讀按壓力道）：手冊只寫到 FX + 1＝beat repeat 與 tape stop，其他 Pad 的效果待實機核對。播放中按住 FX + A~D 可 solo 某幾組。",
    },
    {
      id: "c-sys-enter",
      category: "system",
      keys: "SHIFT + ERASE (SYSTEM)",
      title: "進入系統設定（直接輸入 3 位數字 + ENTER）",
      detail: "可用 −/+ 翻看，也能直接按數字鍵敲代碼跳入設定頁，按 SHIFT + ENTER 返回上一級。",
    },
    {
      id: "c-sys-100",
      category: "system",
      keys: "100 / 101 / 102",
      title: "系統代碼：MIDI 時鐘同步模式",
      detail:
        "100 關閉（預設）、101 僅接收外部時鐘（Slave）、102 僅對外輸出時鐘（Master）（各代碼內容未逐碼核對手冊，待核對）。",
    },
    {
      id: "c-sys-110",
      category: "system",
      keys: "110 / 111–126",
      title: "系統代碼：MIDI 收發通道",
      detail:
        "110 接收全部通道/Channel 1 傳送；111–126 指定僅收發在 MIDI Channel 1–16（各代碼內容未逐碼核對手冊，待核對）。",
    },
    {
      id: "c-sys-301",
      category: "system",
      keys: "301 + ENTER",
      title: "系統代碼：開啟 Pad 力度感應",
      detail: "出廠 Pad 沒有力度，要在這裡開啟（可選 off／hi／low）：輕拍聲音小、重拍聲音大。",
    },
  ],
};

const EN_GUIDE: Ep133GuideContent = {
  lessons: [
    {
      id: "l1-beat",
      num: "01",
      title: "Your First Four-on-the-Floor Beat in 1 Minute",
      duration: "1 min",
      summary:
        "From EP-133 Get Started (7.2): build the classic house/pop kick + backbeat snare + eighth hats groove.",
      targetView: "beat",
      hardwareRef: "EP-133: MAIN mode + Group A drum pads",
      steps: [
        "Click 'Load lesson demo' below to populate Pattern Grid cleanly (turn on Browser Audio if no hardware is attached).",
        "Press Space (or Play Pattern) and watch the live orange playhead sweep steps 1.1 to 1.4.",
        "Paint extra hits or ghosts on the hat row using the brushes (x, X, o, .) to hear dynamics change live.",
      ],
      tip: "Beats 1.1.1, 1.2.1, 1.3.1, and 1.4.1 form your four-on-the-floor pulse while beats 2 and 4 hold the snare backbeat.",
      demoPattern: {
        name: "lesson01_four_on_floor",
        text: DEMO_L1_TEXT,
      },
    },
    {
      id: "l2-swing",
      num: "02",
      title: "BPM & Swing: Dialing a Bouncy Boom Bap Pocket",
      duration: "2 min",
      summary:
        "Drop tempo to 90 BPM, raise Swing to 62%, and combine accents (X) + ghost notes (o) for instant human pocket.",
      targetView: "beat",
      hardwareRef: "EP-133: TEMPO mode, Knob X (BPM) · TIMING mode, Knob Y (Swing)",
      steps: [
        "Load the Boom Bap demo and listen to the laid-back 62% swing bounce.",
        "Press TIMING on the EP-133 panel to enter TIMING mode, then drag Knob Y up/down to compare 50% (rigid grid) vs 65% (heavy shuffle).",
        "Turn on Keyboard Pads ('Keys') below the unit to trigger 123/QWE/ASD/ZXC live, or arm RECORD to stamp hits into steps!",
      ],
      tip: "Official groove secret: placing soft ghost hits ('o') just before or after main snares brings programmed beats to life.",
      demoPattern: {
        name: "lesson02_boombap_swing",
        text: DEMO_L2_TEXT,
      },
    },
    {
      id: "l3-groups-keys",
      num: "03",
      title: "Groups A–D & KEYS Chromatic Keyboard Mode",
      duration: "2 min",
      summary:
        "Organize instruments the Teenage Engineering way (Drums / Bass / Melody / Loops) and turn 12 pads into a keyboard.",
      targetView: "beat",
      hardwareRef: "EP-133: Group A–D · KEYS mode · hold KEYS + −/+ for octave",
      steps: [
        "Load the Drum & Bass demo and notice the B. track (MIDI 48) below the drums.",
        "Hover the B. row in StepGrid to watch Group B light up on the EP-133 simulator, then click Group B.",
        "Click a pad first (e.g. the Group B bass), then KEYS on the left column: the 12 pads play that sound at 12 pitches (labelled C3–B3, layout assumed) for melodies & basslines. Hold KEYS + −/+ for octave (mouse: long-press KEYS to keep it held, approx.).",
      ],
      tip: "Official TE layout: Group A = Drums, Group B = Bass, Group C = Melodies, Group D = Loops & sampled vocals.",
      demoPattern: {
        name: "lesson03_drum_and_bass",
        text: DEMO_L3_TEXT,
      },
    },
    {
      id: "l4-song-commit",
      num: "04",
      title: "From Loop to Full Song: Commit & Song Timeline",
      duration: "2 min",
      summary:
        "Freeze great ideas into Scenes with Commit (SHIFT + MAIN) and chain variations into intros, verses, and choruses.",
      targetView: "song",
      hardwareRef: "EP-133: SHIFT + MAIN (Commit) · SONG MODE",
      steps: [
        "In Beat view, tap SHIFT then MAIN/COMMIT on the EP-133 panel to save your current pattern as a reusable building block.",
        "Jump to Song view and drag or press + on saved patterns in Song Parts to stack layers inside a vertical Section column.",
        "Chain columns left-to-right for your arrangement, press Song Play, and export standard MIDI or MusicXML.",
      ],
      tip: "Commit acts like an instant musical save point: duplicate your current scene before trying wild breakdowns or drops.",
    },
    {
      id: "l5-sound-fx",
      num: "05",
      title: "Sound Design, Sample Chopping & 6 Master FX",
      duration: "3 min",
      summary:
        "Shape multi-layer synths with Vary ×6, record & auto-chop audio breaks, and master Fader + FX performance controls.",
      targetView: "sounds",
      hardwareRef: "EP-133: SOUND / SAMPLE / CHOP / FADER / Punch-in FX 2.0",
      steps: [
        "Switch to Sounds view and try Design -> Vary ×6 to explore 6 variations of kicks, snares, or synth leads.",
        "Open Sample -> Bounce pattern to capture tight tempo-locked audio and slice drum hits with onsets Chop.",
        "Back in Beat view, hold FADER on the on-screen EP-133 and click a pad to choose the fader's parameter (12 of them; the pad map is assumed; mouse: long-press FADER to keep it held, approx.). Hold RECORD while moving the fader to record it.",
      ],
      tip: "Pro performance move: while playing on hardware, hold FX + any pressure pad to fire Punch-in FX 2.0!",
    },
  ],
  workflowNodes: [
    {
      id: "project",
      title: "1. Project (1–9)",
      badge: "9 independent song banks",
      plainExplain:
        "Each Project holds a complete composition. It is often said units ship with Projects 1–5 preloaded and 6–9 empty (not in the manual, to be checked on the unit)—handy for your own beats or packs.",
      hardwareCombo: "Hold MAIN + Pads 1–9",
      studioView: "sounds",
      studioNote: "Switch Projects 1–9 in Pad Map or install curated Sound Packs into empty slots.",
    },
    {
      id: "group",
      title: "2. Group (A / B / C / D)",
      badge: "4 groups × 12 pads per project",
      plainExplain:
        "A collection of 12 samples per group: TE recommends A = Drums, B = Bass, C = Melodies, and D = Loops & Samples.",
      hardwareCombo: "Tap A, B, C, or D column buttons",
      studioView: "beat",
      studioNote:
        "Switch banks directly on EP-133; hovering Pattern Grid lanes illuminates matching groups & pads.",
    },
    {
      id: "pattern",
      title: "3. Pattern (1–99)",
      badge: "Up to 99 patterns/group · 99 bars max",
      plainExplain:
        "Sequenced grooves per group. New patterns default to 1 bar (4 beats) and extend up to 99 bars.",
      hardwareCombo: "Hold RECORD + + lengthens · hold SHIFT + − to step back to 1.1.1",
      studioView: "beat",
      studioNote: "Edited visually in Pattern Grid with instant SVG Music Score and text notation views.",
    },
    {
      id: "scene",
      title: "4. Scene (1–99)",
      badge: "99 arrangement snapshots/project",
      plainExplain:
        "Combines active patterns across Groups A–D into a musical section (intro, verse, drop) without interrupting playback.",
      hardwareCombo: "SHIFT + MAIN (Commit) freezes & duplicates",
      studioView: "song",
      studioNote: "Each vertical column in Song Timeline layers multiple patterns together like a Scene.",
    },
    {
      id: "song",
      title: "5. Song Position (1–99)",
      badge: "99 ordered timeline slots",
      plainExplain:
        "Chains Scenes in sequence so EP-133 plays through your complete arrangement automatically in Song Mode.",
      hardwareCombo: "SONG MODE · −/+ step song positions",
      studioView: "song",
      studioNote:
        "Arrange sections left-to-right in Song Timeline with repeat counts and export to MIDI / MusicXML.",
    },
  ],
  commitCallout: {
    keys: "SHIFT + MAIN (COMMIT)",
    title: "Why Official EP-133 Guides Emphasize Commit",
    body: "Commit snapshots your active grooves as a Scene and immediately starts a fresh variation built on top of it—letting you build full song sections fearlessly while the beat keeps playing.",
  },
  screenIcons: [
    {
      layerId: "modeMain",
      category: "mode",
      label: "MAIN Mode",
      meaning: "Active in main performance & sequencing view showing BAR.BEAT.STEP.",
      howToTrigger: "Press MAIN dual key",
    },
    {
      layerId: "modeSound",
      category: "mode",
      label: "SOUND Mode",
      meaning: "Browsing sample slots 001–999 or editing trim/amp/pitch in Sound Edit.",
      howToTrigger: "SOUND button · SHIFT + SOUND for Edit",
    },
    {
      layerId: "modeTempo",
      category: "mode",
      label: "TEMPO Mode",
      meaning: "Tempo mode: Knob X sets BPM, Knob Y the metronome level (time signature is MAIN + TEMPO).",
      howToTrigger: "Press TEMPO, then turn Knob X",
    },
    {
      layerId: "modeSystem",
      category: "mode",
      label: "SYSTEM / SHIFT",
      meaning: "System configuration codes (100–511) on hardware, or latched SHIFT state in Studio.",
      howToTrigger: "SHIFT + ERASE (hardware) · Click SHIFT",
    },
    {
      layerId: "barBadge",
      category: "mode",
      label: "BAR Badge",
      meaning: "Indicates bar length or bar readout on the 7-segment digits.",
      howToTrigger: "MAIN view or RECORD + +",
    },
    {
      layerId: "bpmBadge",
      category: "mode",
      label: "BPM Badge",
      meaning:
        "Indicates the digits show Beats Per Minute (knob 60–180; hold TEMPO + numbers to type 40–399, Studio stores 40–240).",
      howToTrigger: "Turn X or press −/+ in TEMPO mode",
    },
    {
      layerId: "groupA",
      highlightLayers: ["groupA", "meterA"],
      category: "group",
      label: "Group A + Meter",
      meaning: "Active Drum bank indicator and real-time voice level meter bar.",
      howToTrigger: "Press Group A button",
    },
    {
      layerId: "groupB",
      highlightLayers: ["groupB", "meterB"],
      category: "group",
      label: "Group B + Meter",
      meaning: "Active Bass bank indicator and real-time voice level meter bar.",
      howToTrigger: "Press Group B button",
    },
    {
      layerId: "groupC",
      highlightLayers: ["groupC", "meterC"],
      category: "group",
      label: "Group C + Meter",
      meaning: "Active Melody bank indicator and real-time voice level meter bar.",
      howToTrigger: "Press Group C button",
    },
    {
      layerId: "groupD",
      highlightLayers: ["groupD", "meterD"],
      category: "group",
      label: "Group D + Meter",
      meaning: "Active Loops & Samples bank indicator and voice meter bar.",
      howToTrigger: "Press Group D button",
    },
    {
      layerId: "playIcon",
      category: "transport",
      label: "PLAY Active",
      meaning: "Sequencer transport is currently running.",
      howToTrigger: "PLAY key or Spacebar",
    },
    {
      layerId: "recIcon",
      category: "transport",
      label: "REC Armed",
      meaning: "Live count-in recording or Studio step-write recording is armed.",
      howToTrigger: "Press orange RECORD key",
    },
    {
      layerId: "loopIcon",
      category: "transport",
      label: "LOOP Active",
      meaning: "Pattern or song repeats continuously at loop end.",
      howToTrigger: "Topbar Loop; on hardware SHIFT + TEMPO (TEMPO exits now, MAIN exits at the next bar)",
    },
    {
      layerId: "metronomeIcon",
      category: "transport",
      label: "Metronome",
      meaning: "Metronome pulse / tempo beat clock active.",
      howToTrigger: "SHIFT + ERASE → system settings → sequencer → met; click volume is Knob Y in TEMPO mode",
    },
    {
      layerId: "swingIcon",
      category: "transport",
      label: "SWING Active",
      meaning: "Swing amount > 50% shifting even steps for human pocket groove.",
      howToTrigger: "Press TIMING, then turn Knob Y (in Studio the StepGrid Swing slider works too)",
    },
    {
      layerId: "keysIcon",
      category: "transport",
      label: "KEYS Mode",
      meaning:
        "The 12 pads play the selected sound at different pitches (chromatic by default; hold KEYS + Y for a scale).",
      howToTrigger: "Press a pad, then KEYS",
    },
    {
      layerId: "faderIcon",
      category: "transport",
      label: "FADER Active",
      meaning: "Vertical slider active or fader automation armed.",
      howToTrigger: "Drag the fader; hold FADER + pad to assign (Studio mouse: long-press FADER, approx.)",
    },
    {
      layerId: "fxIcon",
      category: "io",
      label: "FX Send Active",
      meaning: "Master send FX or live Punch-in FX processing active.",
      howToTrigger: "Click FX key or hold FX + Pad",
    },
    {
      layerId: "dialX",
      highlightLayers: ["dialX", "dialY"],
      category: "io",
      label: "X / Y Encoders",
      meaning: "Shows orange X and black Y context knobs are actively editing.",
      howToTrigger: "Drag X or Y knobs vertically",
    },
    {
      layerId: "midiIcon",
      highlightLayers: ["midiIcon", "syncIcon"],
      category: "io",
      label: "MIDI / SYNC",
      meaning: "USB MIDI or TRS Sync link established between Studio and hardware.",
      howToTrigger: "Connect EP-133 over USB-C",
    },
    {
      layerId: "stereoIcon",
      category: "io",
      label: "STEREO Output",
      meaning: "Stereo monitor / WebAudio output active.",
      howToTrigger: "Enable Audio preview or stereo connection",
    },
    {
      layerId: "batteryIcon",
      highlightLayers: ["batteryIcon", "rightMeterTop", "rightMeterMid", "rightMeterBot"],
      category: "io",
      label: "Power & Master Meters",
      meaning: "Power indicator plus right-side master stereo peak meter segments.",
      howToTrigger: "Unit powered on · peaks react live to hits",
    },
  ],
  cheatsheetItems: [
    {
      id: "c-project",
      category: "record",
      keys: "MAIN + 1–9",
      title: "Select Project 1–9",
      detail:
        "Hold MAIN and press 1–9 to switch projects (the 1–5 demos / 6–9 empty layout is not in the manual, to be checked).",
    },
    {
      id: "c-commit",
      category: "record",
      keys: "SHIFT + MAIN",
      title: "Commit Scene & Create Variation",
      detail: "Saves current arrangement as a Scene and duplicates it so you can iterate non-destructively.",
    },
    {
      id: "c-liverec",
      category: "record",
      keys: "RECORD → PLAY",
      title: "Live Record with 4-Beat Count-In",
      detail:
        "Tap RECORD then PLAY for a 4-beat count-in and record pads live; tap RECORD to stop recording.",
    },
    {
      id: "c-steprec",
      category: "record",
      keys: "Hold RECORD + Pad",
      title: "Step Write to Current Step",
      detail: "In Studio arm RECORD and hit any pad, or hold RECORD + Pad on hardware to stamp a step.",
    },
    {
      id: "c-extend",
      category: "record",
      keys: "Hold RECORD + −/+ · Double: arm RECORD, then hold SHIFT + +",
      title: "Change / Double Pattern Length",
      detail:
        "Patterns start at 1 bar. Hold RECORD and press + or − to add or remove one bar (up to 99). To double the pattern with its notes, tap RECORD to arm, then hold SHIFT + +; the existing notes are copied into the new bars.",
    },
    {
      id: "c-step1",
      category: "record",
      keys: "Hold SHIFT + −",
      title: "One Bar Back, Hold to Reach 1.1.1",
      detail: "SHIFT + −/+ moves one bar; keep holding SHIFT + − until the screen shows 1.1.1.",
    },
    {
      id: "c-sound",
      category: "edit",
      keys: "SHIFT + SOUND",
      title: "6-Page Sound Edit Menu",
      detail:
        "Six pages: sound (Knob X picks oneshot / key / legato, Knob Y sets pan), trim, envelope, time (stretch to BPM or bars, reverse), MIDI, and mute group. Hold SHIFT + SOUND for about 2 seconds to save.",
    },
    {
      id: "c-keys-arp",
      category: "edit",
      keys: "Hold KEYS + −/+ / X / Y / pad · in KEYS mode hold TIMING + several pads",
      title: "KEYS: Octave, Key, Scale, Transpose / Arpeggio",
      detail:
        "Press a pad, then KEYS. Hold KEYS + −/+ for octave, + X for key, + Y for scale, + a pad to transpose. Arpeggio: in KEYS mode hold TIMING and several pads—they play in the order pressed; oneshot / legato sounds only.",
    },
    {
      id: "c-fader",
      category: "edit",
      keys: "Hold FADER + Pad · Record: hold RECORD and move the fader",
      title: "Assign Fader / Record Fader Moves",
      detail:
        "By default the fader sets the group volume. Hold FADER and press a pad to assign a silkscreen parameter (LEVEL/PITCH/LPF/HPF/→FX…); that only assigns it. Recording fader moves is separate: hold RECORD while moving the fader. With playback stopped, hold ERASE + FADER for about 2 seconds to clear the recorded fader moves.",
    },
    {
      id: "c-timing",
      category: "edit",
      keys: "TIMING → X · hold TIMING + Pad",
      title: "Note Interval & Note Repeat",
      detail:
        "In TIMING mode Knob X picks one of 8 intervals (1/1, 1/2, 1/4, 1/8, 1/8T, 1/16, 1/16T, 1/32); hold TIMING + Pad for rolled hi-hats.",
    },
    {
      id: "c-chop",
      category: "edit",
      keys: "Press SAMPLE → hold an empty pad · SHIFT + SAMPLE for Chop",
      title: "Sample Audio & Chop",
      detail:
        "Press SAMPLE once to enter sampling (no need to keep holding it), then hold an empty pad to record and release to stop. −/+ picks the input source, Knob X sets gain, Knob Y sets the threshold. Hold SHIFT and press SAMPLE for Chop: tap pads during playback to slice live, or pick a GROUP and set a slice count with −/+ to auto-slice, which replaces that group's pad assignments.",
    },
    {
      id: "c-erase",
      category: "edit",
      keys: "Hold ERASE + Pad",
      title: "Erase Single Sound Lane",
      detail: "Clears events for that single pad while keeping all other drums intact.",
    },
    {
      id: "c-fx-delay",
      category: "fx",
      keys: "FX · Delay",
      title: "Master Send FX 1: Delay",
      detail: "Tempo-synced echo repetitions fed per group via Fader.",
      knobHint: "X = Delay Length · Y = Feedback repeats",
    },
    {
      id: "c-fx-reverb",
      category: "fx",
      keys: "FX · Reverb",
      title: "Master Send FX 2: Reverb",
      detail: "Adds room ambience from tight studio booth to cathedral tail.",
      knobHint: "X = Room Length · Y = Filter Color (dark/bright)",
    },
    {
      id: "c-fx-dist",
      category: "fx",
      keys: "FX · Distortion",
      title: "Master Send FX 3: Distortion",
      detail: "Warm analog-style clipping & grit for heavy drums or aggressive bass.",
      knobHint: "X = Drive · Y = Resonant Color",
    },
    {
      id: "c-fx-chorus",
      category: "fx",
      keys: "FX · Chorus",
      title: "Master Send FX 4: Chorus",
      detail: "Doubles and modulates signal to thicken chords, keys, and synths.",
      knobHint: "X = Modulation rate · Y = Feedback depth",
    },
    {
      id: "c-fx-filter",
      category: "fx",
      keys: "FX · Filter",
      title: "Master Send FX 5: DJ Filter",
      detail: "Sweeps smoothly between warm lowpass muffled cuts and crisp highpass builds.",
      knobHint: "X = Cutoff (left = lowpass, right = highpass) · Y = Resonance",
    },
    {
      id: "c-fx-comp",
      category: "fx",
      keys: "FX · Compressor",
      title: "Master Send FX 6: Compressor",
      detail: "Punches down transient peaks and raises sustain glue across your mix.",
      knobHint: "X = Drive into compressor · Y = Recovery speed",
    },
    {
      id: "c-fx-punch",
      category: "fx",
      keys: "Hold FX + Pad · FX + Group",
      title: "Punch-in FX 2.0™ & Group Solo",
      detail:
        "Hold FX + a pad during playback for a pressure-sensitive punch-in effect: the manual only names FX + 1 = beat repeat and a tape stop; the other pads are to be checked on the unit. While playing, hold FX + A–D to solo groups.",
    },
    {
      id: "c-sys-enter",
      category: "system",
      keys: "SHIFT + ERASE (SYSTEM)",
      title: "System Settings Menu (Type 3-Digit Code + ENTER)",
      detail: "Browse with −/+ or jump directly by punching a 3-digit system code and ENTER.",
    },
    {
      id: "c-sys-100",
      category: "system",
      keys: "100 / 101 / 102",
      title: "System Code: MIDI Clock Sync",
      detail:
        "100 = Off (default), 101 = Receive clock only, 102 = Send clock out (codes not yet checked one by one against the manual).",
    },
    {
      id: "c-sys-110",
      category: "system",
      keys: "110 / 111–126",
      title: "System Code: MIDI Channel Routing",
      detail:
        "110 = Receive all / send Ch 1; 111–126 = Lock send & receive to MIDI Channel 1–16 (codes not yet checked one by one against the manual).",
    },
    {
      id: "c-sys-301",
      category: "system",
      keys: "301 + ENTER",
      title: "System Code: Pad Velocity On",
      detail: "Pads ship without velocity; enable it here (off / hi / low) so soft hits play quieter.",
    },
  ],
};

export function getGuideContent(locale: LocaleId): Ep133GuideContent {
  if (locale === "zh-CN") return ZH_CN_GUIDE;
  if (locale === "zh-TW") return ZH_TW_GUIDE;
  return EN_GUIDE;
}
