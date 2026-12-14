# 裝置專案檢視：看 pattern、匯出 MIDI、模擬分軌

在「裝置」分頁的 **Device Projects／裝置專案** 模組，可以離線打開備份檔，看裡面 project 1–9 的 pattern，匯出 MIDI，或用備份內的 sample 模擬出每個 pad 一軌的 WAV。

**全程唯讀、離線**：不連接、不偵測、不寫入任何 EP-133。畫面上沒有任何送回機器的按鈕。

格式依據：[kmorrill/ep-series-sysex](https://github.com/kmorrill/ep-series-sysex)（MIT）的 `docs/project-format.md`、`docs/pak-container.md`、`docs/midi-reference.md`，韌體基準 OS 2.5.1。程式碼在 `apps/studio/src/domain/device-projects/`。

## 可以打開的檔案

| 檔案 | 來源 | 內容 |
|---|---|---|
| `.zip` | 本程式「備份」功能 | `manifest.json`、`projects/*.tar`、`sounds/NNN.wav` |
| `.pak`／`.ppak` | TE 官方 Sample Tool | `/meta.json`、`/projects/PNN.tar`、`/sounds/NNN 名稱.wav` |
| `.tar` | 單一 project | 只有 pattern，沒有 sample（不能模擬分軌） |

## 看 pattern：解得出與解不出的欄位

解得出（依格式文件標為 verified 的欄位）：

- **pad**：sample slot、MIDI channel、trim 起點／長度、sample BPM、amplitude、pitch（含 27-byte 形式的小數音分）、pan、attack、release、time-stretch 模式、choke、play mode、root note。
- **pattern**：小節數、每個音符的 tick（96 PPQN）、pad、note、velocity、長度、flag；fader 自動化記錄另外列出（參數＋數值）。
- **scenes**：每個 scene 的 A–D pattern 編號、拍號；song 清單。
- **settings**：只解 BPM。

畫面上標「無法解析／Unparsed」的部分：

- pattern 中類型不明的 8-byte 記錄（原始 byte 照列）、header byte 3 非 0、記錄數與實際長度不符、velocity 0 或 ≥128。
- `settings` 除 BPM 以外的位元組（fader 基準值、fader 指派、未知欄位）。
- `fx_settings` 整個 member（master FX、輸出壓縮、sidechain 都沒解）。
- `scenes` 的 header 與 song trailer 中 song 清單以外的位元組。
- 不認得的 member、長度不是 26／27 byte 的 pad 記錄。

格式文件本身標為 *observed*／*unknown* 的欄位（pad byte 25、事件 flag 的意義、settings byte 220–223 等），本程式只顯示原值，不解讀。

## 匯出 MIDI

- Standard MIDI File format 1，PPQ 96（與機器相同，tick 不需換算），含 tempo 與拍號。
- **一個 group 一軌**（Group A–D，channel 1–4）。scene 匯出時，較短的 pattern 會依機器行為在 scene 長度內循環。
- 音符有兩種模式：
  - **Pad 音符**（預設）：每個 pad 用它的 MIDI 音符（A 36–47、B 48–59、C 60–71、D 72–83），等同手按 pad 送出的音符，適合 DAW 的鼓組。
  - **音高音符**：用事件的 note byte，等同機器播放 sequencer 時送出的音符（60＝pad 原音高）。
- **沒有匯出**：fader 自動化（不是 MIDI CC，機器本身也不用 CC 表示）、FX、swing。

## 模擬分軌（每 pad 一軌 WAV＋一軌混音）

所有檔名都帶 `simulated`，例如 `P01_scene-01_pad-A07_simulated.wav`、`P01_scene-01_mix_simulated.wav`；輸出 48 kHz、16-bit、立體聲，長度剛好等於 pattern／scene 的長度（可直接在 DAW 循環）。

**有模擬的部分**（依格式文件的量測曲線，屬近似值）：

- 取樣的 trim 起點與長度、root note 與事件 note 造成的變調（含 pad pitch 與小數音分）、time-stretch 模式 1（依 BPM 比例改變播放速度）與模式 3（反向）。
- amplitude（100 以下每單位約 0.5 dB、100 以上最多 +6 dB）、velocity（以平方根曲線近似「比線性平緩」）、pan（等功率定律）。
- release：255＝播完；小於 255 時，one-shot 從 note-on 起淡出、key／legato 從 note-off 起淡出，時間約 (release/70)² 秒（線性淡出，非實測曲線）。
- 同一個 pad 是單音：下一次觸發會切掉前一聲；設了 choke 的 pad 在同一 group 內互相切斷（「同一 group 內」是本程式的假設，格式文件只說是單一共用 choke group）。

**模擬不到的部分**（所以聽起來會和機器不同）：

- **所有效果**：master FX（Delay、Reverb、Distortion、Chorus、Filter、Compressor）、group 的 FX send、punch-in FX。
- **輸出壓縮（master compressor）與 sidechain ducking**。
- **fader**：settings 裡的 fader 基準值（LVL、PTC、TIM、LPF、HPF、PAN、TUNE、VEL、MOD…）與 pattern 內的 fader 自動化都沒有套用；group 音量一律當作原值。
- **attack**（byte 19）：沒有套用淡入。
- **time-stretch 模式 2（bar）**：格式文件標為未定論，當作關閉。
- **Supertone／EP-40 Riddim 專屬功能**、loop play mode：不支援。
- **系統層設定**：swing／timing、scale & key、velocity 曲線等存在機器全域、不在 project 備份內，無從模擬。
- **機器的取樣率轉換、內部 DSP、聲道處理**：本程式用線性內插重取樣；立體聲 sample 會先混成單聲道再套 pan。
- **聲音尾巴**：輸出剛好一個循環長，超過結尾的殘響或長 sample 會被切掉。
- 拍號非 4/4 時的小節長度依 `docs/midi-reference.md`（3/4 一小節＝288 tick）計算，但 pattern 在非 4/4 scene 的實際行為未在真機驗證。

## 部分還原

只有設計與演練（dry-run），**沒有任何寫入機器的程式路徑**。見 [PARTIAL-RESTORE-DESIGN.md](PARTIAL-RESTORE-DESIGN.md)。
