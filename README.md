<p align="center">
  <img alt="EP-133 Studio" src="./docs/assets/logo.svg" width="260" />
</p>
<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-231f20?style=flat-square" /></a>
  <a href="https://github.com/vulture-s/ep133-studio-tw/releases"><img alt="下載" src="https://img.shields.io/github/v/release/vulture-s/ep133-studio-tw?style=flat-square&label=%E4%B8%8B%E8%BC%89" /></a>
  <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/docs-English-5394b5?style=flat-square" /></a>
  <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/docs-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-5394b5?style=flat-square" /></a>
</p>

# EP-133 Studio TW

Teenage Engineering EP-133 K.O. II 的繁體中文工作台：1:1 的機器面板與教學模式、瀏覽器裡的聲音設計、讀機器上的 project，以及 Windows／Mac 桌面版。

> 非官方工具，跟 teenage engineering 無關、也未經其背書。EP-133 與 K.O. II 是 teenage engineering 的商標。

這個版本 fork 自 [Loosand/EP133-studio](https://github.com/Loosand/EP133-studio)。上游的功能（譜面記法、46.875 kHz 聲音設計、Remote MCP、USB SysEx）都保留，見 [英文說明](README.en.md)。

## 線上版

不用安裝，用 Chrome 或 Edge 打開：**<https://vulture-s.github.io/ep133-studio-tw/>**
（Web MIDI 只有 Chromium 系瀏覽器支援；接 EP-133 用 USB 線。）

## 下載桌面版

到 [Releases](https://github.com/vulture-s/ep133-studio-tw/releases) 下載：

- **Windows（x64）**：解壓後執行 `EP-133 Studio TW.exe`。出現 SmartScreen 時按「其他資訊」→「仍要執行」。
- **macOS（Apple Silicon）**：這版沒有 Apple 開發者簽章，第一次請在 App 上按右鍵 →「打開」。

執行時請關掉 EP Sample Tool。

## 這個版本加了什麼

**繁體中文**
- 整個介面有台灣用語的繁體中文，系統語言是繁中時自動切換；也能切英文、簡中。
- 教學內容對照 TE 官方手冊修正（取樣、推桿、pattern 長度、節拍器等）。

**1:1 機器面板**
- 面板照實機的按鍵邏輯運作：SHIFT、RECORD、ERASE、FX、KEYS、SOUND、SYSTEM 等模式和組合鍵。
- 教學模式：一步一步亮出下一個要按的鍵，並檢查你的按法對不對。
- 瀏覽器裡的推桿混音、六種送出效果加 12 種 punch-in 效果、取樣（麥克風／resample）、KEYS 音階與琶音、外接 MIDI 鍵盤。
- 面板模擬的部分以「近似」標示，跟實機行為不完全一樣的地方不會假裝一樣。

**讀機器上的 project（唯讀）**
- 解析 EP-133 的 project 與 `.pak`／`.ppak` 備份：看 pad、pattern、scene、設定。
- 每個群組匯出一軌 MIDI，或模擬算出各 pad 的分軌。
- 部分還原的計畫與預演（dry-run），不會寫入機器。

**桌面版與操作**
- Electron 桌面版（Windows／Mac），支援 Web MIDI。
- 電腦鍵盤對應 pad／群組／面板鍵，可自訂；數字鍵盤照實體位置排。
- 淺色／深色主題、90–160% 縮放、可調寬的面板欄、演出模式。

## 開發

```bash
pnpm install --frozen-lockfile
pnpm build:studio          # 編 Rust → wasm 與 Studio
cd desktop && npm run dist # 打包桌面版
cargo test --workspace --locked
pnpm test:studio
```

## 授權

MIT，見 [LICENSE](LICENSE)。原作者與第三方授權見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)：
[benjaminr/mcp-koii](https://github.com/benjaminr/mcp-koii)、[Loosand/EP133-studio](https://github.com/Loosand/EP133-studio)、[kmorrill/ep-series-sysex](https://github.com/kmorrill/ep-series-sysex)、Virtuosity Drums／VCSL／Karoryfer（CC0 取樣）。
