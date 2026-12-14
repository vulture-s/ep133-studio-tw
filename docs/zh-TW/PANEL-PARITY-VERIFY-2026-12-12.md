# 面板對齊：打包 App 實機輸入驗證（P8a，2026-12-12）

- 對象：`desktop/dist/mac-arm64/EP-133 Studio TW.app`（`npm run studio && npm run pack`，branch `feat/panel-parity`，最後一次重建＝`c68bbd4`）
- 方法：Node 腳本透過 CDP（`--remote-debugging-port=9361`、每段一個全新 `--user-data-dir`）送**真的** `Input.dispatchMouseEvent`／`Input.dispatchKeyEvent`，不是 jsdom 的 `fireEvent`。
  - 聲音：攔截 `AudioBufferSourceNode.start`／`OscillatorNode.start`，記錄每個 source 的 `playbackRate`／`frequency`、時間，以及它往下接的 Gain／Biquad 數值（＝voice gain › 組 input（推桿 LEVEL）› HPF › LPF › pan › mute（solo）› …）。
  - 螢幕：從 LCD SVG 讀回七段字（依段亮滅反查字形）＋狀態列文字＋亮著的圖示層。
  - 音源：localStorage `koii-studio.browserSound=1`（沒接實機，全部是瀏覽器本機音源）；語系 `koii-studio.locale`。
  - 鍵盤綁定：重載前寫入 `koii-studio.keymap`（預設鍵位＋ K=KEYS、G=FADER、B=ERASE、`=`=PLUS、`-`=MINUS、T=TIMING、H=SHIFT、M=RECORD、N=MAIN、J=TEMPO、U=SOUND、Y=FX、P=PLAY）。
- 按法代號：**滑鼠按住**＝滑鼠一直壓著某鍵，同時用鍵盤按另一個；**滑鼠長按鎖定**＝長按 ≥400 ms 放開成 sticky，再點別的鍵；**鍵盤綁定鍵**＝兩個都用鍵盤；**混合**＝鍵盤按住功能鍵＋滑鼠點／按。
- 腳本與原始輸出：scratchpad `p8a/`（`lib.mjs`、`s1-keys.mjs`…`s6-locale.mjs`、`out-*.json`），不進 repo。

## 一、驗證中找到並修好的 bug（之前的 jsdom 測試都抓不到）

| # | 現象（修之前，實際觀察） | 根因 | 修正 | 測試 | 修後觀察 |
|---|---|---|---|---|---|
| F1 | 長按 KEYS／ERASE／FADER 會閃 `HLd`，但鎖定馬上消失：沒有 `data-sticky-hold`、沒有 HOLD 徽章；接著點 − 只走 step 游標（`1.1.1`），再點 KEYS 反而把 KEYS 關掉 | 瀏覽器在 `pointerup` 之後還會對同一指標送 `lostpointercapture`，兩個都被當成「放開」，第二次放開把剛建立的鎖定解除（jsdom 不送 `lostpointercapture`） | `bc6b56a`：同一次按下只算一次放開（`pointerup`／`pointercancel` 已放開時，跟著來的 `lostpointercapture` 略過） | `panel-p8-browser-events.test.tsx` 前 3 則（拿掉修正會紅 2 則） | sticky KEYS＋點 − → `o 3`、Pad `.` rate 1；HOLD 徽章「HOLD: KEYS (approx)」 |
| F2 | 推桿／系統代碼在七段顯示器上缺字：`TUN`→` U `、`RES`→` E5`、`SET`→`5E `、`FDR`→`F  ` | 大寫字母沒有自己的字形時直接變空白（只試了 `toUpperCase`） | `71d156e`：找不到時改試另一個大小寫，另補 G h I J O u Y _ 字形；M W X K 仍畫不出來，保持空白 | 同檔「7-segment …」 | `tUn`、`rE5`、`5Et`、`Fdr`；`TRK` 仍是 `tr `（K 畫不出，狀態列有全名） |
| F3 | 鍵盤按住 ERASE＋滑鼠按住 FADER 2 秒（刪自動化），放開後 FADER 變成 sticky（`HLd`） | 長按鎖定只看「這個鍵按多久」，沒看它是不是別的鍵組合的後半 | `4a25ac4`＋`c68bbd4`：按下時若有別的鍵**實際被按住**（鍵盤或另一指標）就不啟動長按鎖定；只是 sticky 的鍵仍可疊（sticky ERASE→長按 FADER＝兩個都鎖，P4 既有行為） | 同檔「a key long-held as the second half of a combo…」；P4 三則疊鎖定測試維持綠 | `Fdr  FDR: fader automation of group A erased`，沒有 `HLd`、沒有徽章；疊鎖定徽章「HOLD: ERASE+FADER (approx)」 |
| F4 | `npm run studio` 失敗（`tsc -b` 報 P7 測試 fixture 缺 `captionEn`／`titleEn`／`bodyEn`、`sections[0]` 可能 undefined），打包 App 根本建不出新版 | P7 測試檔型別錯（vitest 不做型別檢查所以沒發現） | `6e9ad2e`：補齊 fixture 欄位、`sections[0]?` | — | 建置成功 |
| F5 | Info.plist 的麥克風說明是 electron-builder 預設英文「This app needs access to the microphone」 | `mac.extendInfo` 沒設 | `d20554a`：`NSMicrophoneUsageDescription`＝「EP-133 Studio TW uses the microphone only for SAMPLE mode recording on this computer. EP-133 Studio TW 只在這台電腦的 SAMPLE 模式錄音時使用麥克風。」 | — | `plutil` 讀回新句子 |

## 二、逐項驗證（修正後的最終建置）

rate 列的數字＝每個 source 的 `playbackRate`（1＝原音高，2^(n/12)＝升 n 個半音）。

### KEYS（9.x）

| 操作 | 按法 | 預期 | 實際觀察 | 結果 |
|---|---|---|---|---|
| 選 A5 再按 KEYS | 滑鼠點 | KEYS 亮、螢幕 C3、12 Pad 標音名 | `aria-pressed=true`、LCD `C 3`、狀態「KEYS on · A5 · C CHR · C3–B3 …」；Pad 字變 A3…D3＋「hat」 | ✅ |
| KEYS 模式 12 個 Pad | 滑鼠點 | 12 個 source、同一聲音、不同音高 | 12 個：1.6818,1.7818,1.8877,1.4142,1.4983,1.5874,1.1892,1.2599,1.3348,1,1.0595,1.1225（＝0–11 半音，Pad 順序 7 8 9 4 5 6 1 2 3 . 0 ENTER） | ✅ |
| 同上 | 鍵盤 numpad | 同上 | 完全相同的 12 個 rate | ✅ |
| KEYS＋＋ | 滑鼠按住 KEYS＋鍵盤綁定 + | 八度 4 | LCD `o 4`、狀態「octave 4 … C4–B4」；之後 Pad `.` rate 2；放開後 KEYS 仍開 | ✅ |
| KEYS＋− | 滑鼠長按鎖定 KEYS→點 − | 八度 3 | 修前 ❌（見 F1）；修後 `o 3`、Pad `.` rate 1、KEYS 仍開 | ✅（修後） |
| KEYS＋− | 鍵盤綁定 K＋`-` | 八度 2 | `o 2`、Pad `.` rate 0.5 | ✅ |
| KEYS＋＋×2 | 混合：鍵盤按住 K＋滑鼠點 + 兩次 | 八度 4 | `o 4`、Pad `.` rate 2 | ✅ |
| KEYS＋Pad 2 | 混合 | 根音 E、Pad 不發聲 | 0 個 source；LCD `E  `、狀態「key E · … E4–Eb5」；Pad `.` rate 2.5198（＝2·2^(4/12)） | ✅ |
| KEYS＋轉 X | 鍵盤按住 K＋滑鼠拖旋鈕 X | 換調 | 拖動中 LCD `  7`、狀態「key G · A5 · G CHR · G4–F#5」；Pad `.` 標 G4 | ✅ |
| KEYS＋轉 Y（13 種音階） | 鍵盤按住 K＋滑鼠拖旋鈕 Y，每格 12 px | 依序 13 種，含 BLU、H.MI、M.MI | 狀態列依序 MAJ MIN DOR PHR LYD MIX LOC P.MA P.MI **BLU H.MI M.MI**，往回拖到底＝CHR；Pad 標音依音階走（M.MI：G4 A4 Bb4 C5 D5 E5 F#5…）；LCD 顯示音階序號（`  1`…` 12`），代碼在狀態列，並註明清單除 CHR/MAJ/MIN/BLU/H.MI/M.MI 外為推定 | ✅ |
| KEYS 模式錄音 | 滑鼠：選 A4→KEYS→RECORD arm→Pad 7、+、Pad 8、+、鍵盤 numpad 9 | 寫進該聲音的 Pad 音軌（近似：不存音高） | 3 個 source（rate 5.04、5.34、5.66，G 調八度 4 的高音）；grid 出現 `A4 step 1/2/3: x`；狀態「recorded A4 E5 (approx: … pitch is not stored)」 | ✅（近似，依清單 9.6） |

### 琶音／Note repeat（8.x）

| 操作 | 按法 | 預期 | 實際觀察 | 結果 |
|---|---|---|---|---|
| TIMING＋Pad 4 按住 1 秒 | 鍵盤綁定 T＋numpad 4 按住 | 依 1/16（96 BPM＝156 ms）重複 | 7 個 source，間隔 154–171 ms；放開即停 | ✅ |
| 同上 | 滑鼠按住 TIMING＋鍵盤 numpad 5 | 同上 | 7 個，間隔 153–173 ms | ✅ |
| 同上 | 滑鼠長按鎖定 TIMING＋滑鼠按住 Pad 6 | 同上 | 7 個，間隔 166–180 ms | ✅ |
| TIMING→SHIFT＋Pad（latch） | 滑鼠點 | 放開 Pad 後仍重複；同組合再按＝解除 | 螢幕 `rPt`；1 秒內 10 個、間隔 155–180 ms；再點 SHIFT＋Pad 6 → `oFF`「note repeat released: A6」，之後只剩按下那一聲 | ✅ |
| KEYS 模式琶音：TIMING＋按住 `.` 2 9 | 鍵盤 T＋numpad 依序按住 | 依按下順序輪流 | 10 個，穩定循環 1 → 1.2599 → 1.8877（`.` → 2 → 9），間隔 148–176 ms；狀態「arpeggio … 1/16 (press order; approx …)」 | ✅ |
| 反向按 9 2 `.` | 同上 | 順序反過來 | 循環 1.8877 → 1.2599 → 1（9 → 2 → `.`） | ✅ |
| TIMING＋X／Y | 鍵盤 T＋滑鼠拖旋鈕 | X＝間隔、Y＝swing | X 上拖 → `32`「note interval 1/32」；Y 上拖 → `64`「swing 64 (only applies at 1/8 and 1/16)」 | ✅ |

### FADER（10.x、2.13、3.7–3.9）

| 操作 | 按法 | 預期 | 實際觀察 | 結果 |
|---|---|---|---|---|
| 預設 LEVEL 下拉推桿 | 滑鼠拖 | 目前組的 gain 變小，別組不變 | 推桿 80→48、螢幕「A LEVEL 48」；A1 的組 input gain 1 → 0.6；B 組 Pad 仍是 1 | ✅ |
| FADER＋Pad 4 | 滑鼠按住 FADER＋鍵盤 numpad 4 | 選 LPF | `LPF`「fader → A LPF (… inferred …)」；再拖推桿 → `74`，A1 的 lowpass 20000 Hz → 3319 Hz | ✅ |
| FADER＋Pad 5 | 滑鼠長按鎖定 FADER＋點 Pad 5 | HPF | `HPF` | ✅ |
| FADER＋Pad 6 | 鍵盤綁定 G＋numpad 6 | →FX | `F 5`（`→FX` 箭頭畫不出，狀態列全名） | ✅ |
| FADER＋Pad `.` | 混合 | TUNE | 修前 ` U `；修後 `tUn`（F2） | ✅（修後） |
| SHIFT＋FADER | 滑鼠點 SHIFT（latch）＋點 FADER | RES，再一次＝SET | 修前 ` E5`／`5E `；修後 `rE5`「RES: fader A TUNE 0 …」推桿到 50，1.3 秒後再按 → `5Et`「SET: fader back …」 | ✅（修後） |
| SHIFT＋FADER | 鍵盤 H＋G | RES | `rE5` | ✅ |
| RECORD 按住＋推桿 | 鍵盤 M＋滑鼠拖推桿 | 在游標那格錄推桿動作 | 「automation A LEVEL 8 (approx: kept in this browser …)」 | ✅ |
| RECORD＋推桿（第 5 格） | +×4 後滑鼠長按鎖定 RECORD＋拖推桿 | 同上 | 游標 `1.2.1`，「automation A LEVEL 54」 | ✅ |
| 自動化回放 | 點 PLAY 2.2 秒 | 播到第 1 格時組 gain 跟著錄的值 | A 組 source 的組 input gain 出現 0.1（LEVEL 8）與 0.675（LEVEL 54，latched）；量到的是 source 排程當下的值，有 lookahead 誤差 | ✅ |
| ERASE＋FADER 按住 2 秒（停止中） | 鍵盤 B＋滑鼠按住 FADER 2.3 秒 | 刪該組自動化（FDR） | 修後 `Fdr`「FDR: fader automation of group A erased」，放開不再變 sticky（F3）；再播放 1.2 秒組 gain 全是 0.675，不再出現 0.1 | ✅（修後） |
| sticky ERASE→長按 FADER（疊鎖定） | 滑鼠長按兩次 | 兩個都鎖，Esc 全放 | 徽章「HOLD: ERASE+FADER (approx)」，Esc 後消失 | ✅ |

### ERASE＋Pad（三種按法，3.x）

| 操作 | 按法 | 預期 | 實際觀察 | 結果 |
|---|---|---|---|---|
| ERASE＋Pad `.` 按住 1.3 秒 | 滑鼠按住 ERASE＋鍵盤 numpad `.` 按住 | TRK：清掉 kick 音軌 | `tr `「TRK: cleared .'s notes」；kick 音符 3 → 0 | ✅ |
| ERASE＋Pad 1 | 滑鼠長按鎖定 ERASE＋滑鼠按住 Pad 1 | 清 snare | snare 3 → 0 | ✅ |
| ERASE＋Pad 5 | 鍵盤 B＋numpad 5 | 清 hat | hat 9 → 0 | ✅ |
| ERASE＋Pad 4 | 混合：鍵盤 B＋滑鼠按住 Pad 4 | 清剛錄的 A4 | A4 3 → 0 | ✅ |

### 其他各節抽樣

| 操作 | 按法 | 預期 | 實際觀察 | 結果 |
|---|---|---|---|---|
| RECORD arm＋Pad（停止中） | 滑鼠 | 寫在游標格 | arm 螢幕「RECORD armed · length 1 bars …」；A4 step 1 寫入 | ✅ |
| SHIFT＋B（undo） | 滑鼠點 SHIFT＋GROUP B | 復原上一步 | `Und`「undo (approx …)」；A4 音符 1 → 0 | ✅ |
| SHIFT＋C（copy） | 同上 | 複製小節 | ` .b1`「copied bar 1 (SHIFT + C again copies the pattern)」 | ✅ |
| SHIFT＋D（paste） | 同上 | 貼上 | `PA5`「pasted at bar 1」 | ✅ |
| SHIFT＋A | 同上 | 新的空 pattern | `nEU`「new empty pattern (approx …)」，A4 音符清空 | ✅ |
| TEMPO 模式、−／+ | 滑鼠點 | BPM ±1 | ` 96`→` 97` | ✅ |
| TEMPO 模式轉 X | 滑鼠拖 | BPM | `112` | ✅ |
| TEMPO 模式轉 Y | 滑鼠拖 | 節拍器音量 | ` 65`「metronome volume 65 (placeholder: Studio has no metronome yet …)」 | ✅（佔位，已標示） |
| 按住 TEMPO＋Pad 1 2 0＋ENTER | 混合：鍵盤 J＋滑鼠點 Pad | 輸入 BPM 120 | 輸入中「BPM entry 120」，ENTER 後「BPM 120」；數字 Pad 不發聲（0 個 source） | ✅ |
| Tap tempo | 鍵盤 J 每 ~0.5 秒點 4 下 | ≈ 120 BPM | 「tap tempo 117 BPM」（點擊間隔含腳本延遲 ≈ 0.51 秒） | ✅ |
| SHIFT＋TEMPO | 滑鼠 | 進 loop | `  1`「loop 1.1 · 1 steps — approx …」；Loop 按鈕 `aria-pressed=true` | ✅ |
| SOUND 模式、＋／− | 滑鼠點 | 換這個 Pad 的聲音 | ` 354 Tambourine Hit` →「355 Tambourine Shake」；A1 →「017 Synth Kick」 | ✅ |
| Sound edit（SHIFT＋SOUND） | 滑鼠 | 進編輯頁 | `5nd`「Sound edit A1 · 1/6 · −/+ = page …」；轉 X →「play mode A1 · legato」 | ✅ |
| MAIN＋Pad 2 | 混合：鍵盤 N＋滑鼠 Pad | 專案 2（近似） | ` .P2`「project 2 — approx: a local scratch slot …」 | ✅ |
| MAIN＋ENTER | 混合 | song editor | ` 01`「song list editor · position 1/0 …」 | ✅ |
| FX 模式、＋／− | 滑鼠 | 換效果 | `dLY`「delay」→ `rEU`「reverb」→ 回 delay；FX 圖示亮 | ✅ |
| FX 模式轉 X | 滑鼠拖 | 參數 | ` 55`「FX delay X 55 (approx)」 | ✅ |
| Punch-in：FX＋Pad 1 按住 | 鍵盤 Y＋numpad 1 | 按住期間套效果 | `rP4`「punch-in FX: rP4 — while held …」；放開 `---`「punch-in FX off」 | ✅（近似，已標示） |
| 播放中 FX＋GROUP B（solo） | 鍵盤 Y 按住＋滑鼠點 GROUP B | A 組靜音、放開 FX 解除 | 按住期間 A 組 source 的 mute gain 1 → 0；放開 FX 後回 1 | ✅ |
| 停止中 FX＋GROUP B | 同上 | 只選組（推定） | 只切到 B 組（B1 PRODIGY SUB），不 solo | ✅（依清單 11.5） |
| SAMPLE 模式畫面 | 滑鼠點 | 來源與提示 | ` 1C`「sample mode, source mic — hold a pad to record …」 | ✅ |
| SAMPLE＋按住 Pad 1 | 滑鼠按住 0.6 秒 | 錄音 | 畫面 `rEC`「recording A1 while held」，放開後 `---`「nothing above the threshold was recorded」 | **無法驗證**：headless 沒有真的麥克風訊號（CDP 不能代替 macOS 授權對話框），只驗到 UI 流程，沒驗到錄進聲音 |

### 鍵盤 Pad 回歸、語系、主控台

| 操作 | 按法 | 預期 | 實際觀察 | 結果 |
|---|---|---|---|---|
| numpad 7／0／Enter | 鍵盤 | 各 1 個 source | A7 perc、A0 kick2、AEnter clap，各 1 | ✅ |
| 字母區 1／W／C | 鍵盤 | 同 numpad 對應 | A7、A5、AEnter，各 1 | ✅ |
| `/` `*` `-` `+`、R | 鍵盤 | 切 A／B／C／D、R＝B | 螢幕組圖示依序 groupA／B／C／D／B | ✅ |
| Shift＋numpad 5、Shift＋Q | 鍵盤 | 力度 127 | 「A5 hat · vel 127」、「A4 tambo · vel 127」 | ✅ |
| 長按不重觸發 | 1 次 keyDown＋5 次 `autoRepeat:true`＋keyUp | 只響 1 聲 | 1 個 source | ✅ |
| 點過推桿／VOLUME／`input[type=range]` 後再按鍵 | 滑鼠點後鍵盤 | 照常發聲 | 各 1 個 source（焦點在 range input 上也照響） | ✅ |
| zh-TW 介面 | localStorage 切換 | 台灣用語、按鍵名英文 | `lang=zh-TW`；分頁「節拍／編曲／音色／裝置／教學」；KEYS「KEYS 開 · … 按住 KEYS＋−／+＝八度」；徽章「按住: ERASE (近似)」 | ✅ |
| en 介面 | 同上 | 英文、無中文殘留 | 分頁 Beat／Song／Sounds／Device／Learn；面板工作區 innerText 沒有任何 CJK 字 | ✅ |
| 主控台錯誤 | 全程監聽 `Runtime.exceptionThrown`、`console.error/warning`、`Log.entryAdded(error)` | 0 | 7 支情境腳本（s1–s6、s3b）合計 0 則 | ✅ |

## 三、統計

- ✅ 64 項（其中 4 項是修正後才通過：sticky KEYS＋−、FADER＋Pad `.` 畫面、SHIFT＋FADER RES／SET 畫面、ERASE＋FADER 放開不鎖定；修前這 4 項是 ❌）
- ❌ 0 項（驗證找到的 3 個面板 bug F1–F3 與 2 個建置／打包問題 F4–F5 都已修好、重建、重跑）
- 無法驗證 1 項：SAMPLE 模式實際收音（沒有麥克風訊號、無法授權；Info.plist 說明已補）
- 另外沒碰的：MIDI 鍵盤（9.7，需要實體鍵盤）、實機連線下的行為（紅線：不碰實機）

## 四、注意

- 七段字型畫不出 M、W、X、K，所以 `TRK` 顯示 `tr `、`→FX` 顯示 `F 5`、音階代碼只在狀態列；完整字樣一律在狀態列（清單 203 行的「缺 T、K、N、W」已改成只缺 K、M、W、X）。
- 自動化回放的組 gain 是在 source 排程當下讀的，排程有 lookahead，所以只看「有沒有出現錄進去的值」，不看精確落在哪一格。
