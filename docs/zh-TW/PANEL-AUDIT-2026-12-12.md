# EP-133 K.O. II 面板模擬稽核（Studio vs 官方手冊）

- 稽核日：2026-12-12　分支：`zh-tw-desktop`（唯讀，未改任何程式碼、未接觸實機）
- 官方依據：<https://teenage.engineering/guides/ep-133> 手冊 ver 2.6（首頁標示），已抓取子頁：buttons-and-combos（§4）、workflow（§6）、get-started（§7）、modes（§8）、play-and-record（§9）、functions（§10）、effects（§11）、how-to（§12）、system、whats-new、screen、hardware-overview
- 程式碼代號：
  - **U** = `apps/studio/src/components/beat/Ep133Unit.tsx`
  - **H** = `packages/hardware/src/ep133-unit.tsx`
  - **ES** = `apps/studio/src/stores/editor-store.ts`
  - **KM** = `apps/studio/src/components/beat/pad-keymap.ts`
  - **TW** = `apps/studio/src/i18n/locales/zh-TW.ts`
  - **GD** = `apps/studio/src/domain/ep133-guide-data.ts`（zh-TW 區段 584–1071 行）
- 判定：✅一致／⚠️部分／❌缺／🔀做法不同（Studio 把按鍵挪去做別的事，或用不同手勢達成）

## 先講結構性的三件事（影響下面幾乎每一列）

1. **面板沒有「模式」狀態機。** 實機的 −/+、X/Y 旋鈕、推桿、Pad 在 SOUND／MAIN／TEMPO／TIMING／FX／SAMPLE／KEYS 各模式下意義不同（§4.3、§4.6）。Studio 的 −/+ 永遠是 BPM±1（U:697–704），X 永遠是 BPM（U:575–591），Y 永遠是 Swing（U:592–610）。
2. **面板按鍵只有 `onClick`，沒有「按住」。** H:781–1319 所有功能鍵都只接 `onClick`；唯一的「按住」語意是 SHIFT 綁到電腦鍵盤時（U:364–368、386–388）。手冊裡所有「hold X + Y」組合（FADER+Pad、KEYS+−/+、TIMING+Pad、FX+Pad、ERASE+Pad、RECORD+Pad、MAIN+Pad、GROUP+−/+）目前都做不出來。
3. **音量旋鈕、推桿、FX、KEYS 只改畫面，不改聲音。** `volume`、`fader`、`fxActive`、`keysMode` 都是元件內部 state（U:87–88、91、95），只傳給面板與螢幕顯示（U:500–501、508–509、539–541），沒有接到播放或試聽路徑。

## 一、逐控制項／逐組合對照表

### 1. 基本控制項

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| GROUP A–D 單按 | 切換 4 個群組，各 12 個聲音、99 個 pattern（§4.1） | `setGroup`，切換面板顯示的 12 Pad（U:568；鍵盤 U:380–383） | ✅ | 已做 |
| Pad 單按 | 觸發該 Pad 的聲音（§4.2） | `triggerPad` 試聽＋亮燈（U:323–342；H:996–1003） | ✅ | 已做 |
| Pad 當數字鍵（0–9、`.`、ENTER） | Pad 同時是 number pad，用於輸入聲音編號、BPM、scene、系統代碼（§4.2、§8.1、§8.4、system） | 無任何數字輸入路徑；Pad 只會觸發聲音（U:323–348） | ❌ | 是（需先有模式狀態） |
| Pad 力度 | 預設無力度；到 system 設定開啟 off／hi／low（§12.1） | 固定 100；電腦鍵盤加 Shift（或 Alt）為 127（KM:3–4、162–163）；滑鼠點擊恆為 100（U:323） | 🔀 | 只能近似（滑鼠無壓力；可用點擊位置或修飾鍵代替） |
| −／+ | 依模式：切 scene／pattern、調 pattern 長度、逐格移動、切小節、選效果、nudge、調 tempo、選聲音（§4.3） | 永遠 BPM −1／+1，40–240（U:697–704；ES:337–343） | 🔀 | 是（需模式狀態機） |
| SHIFT | 按住的修飾鍵，幾乎所有鍵都有第二功能（§4.4） | 點一下鎖定（latch），再點解除（U:650–656）；只有 SOUND／MAIN／SAMPLE／FX／ERASE 會消耗鎖定（U:617–618、627–628、658、675–676、688–689）；綁鍵盤時為按住（U:364–368） | 🔀 | 是（滑鼠只能 latch；鍵盤可做真正按住） |
| X 旋鈕 | 依模式控制不同參數；MAIN＝輸入增益、TEMPO＝BPM、SOUND＝振幅、TIMING＝音符間隔、FX＝各效果參數（§4.6、§8.1、§8.3、§8.4、§10.4、§11） | 永遠是 BPM 40–240（U:575–591） | 🔀 | 是 |
| Y 旋鈕 | 依模式；MAIN＝FX send level、TEMPO＝節拍器音量、SOUND＝pitch、TIMING＝swing（§8.1、§8.3、§8.4、§10.4） | 永遠是 Swing 50–75（U:592–610） | 🔀 | 是 |
| SHIFT＋轉 X／Y（微調） | 按住 SHIFT 轉旋鈕會變慢、可精調（§4.6 pro-tip） | 拖曳時按住**電腦鍵盤** Shift 靈敏度降為 1/3（U:442）；面板的 SHIFT 鎖定不影響拖曳 | ⚠️ | 是 |
| 音量旋鈕 | 手冊文字頁未說明（hardware-overview 只列 I/O）→ **未驗證** | 0–100，只改畫面數字（U:571–574、87），不影響聲音 | ⚠️（官方未記載，Studio 無聲音效果） | 是（接到 master gain） |
| 推桿（預設） | 預設控制群組音量 level（§4.5、§8.3） | 0–100，只改畫面（U:611–615、88），不影響聲音；鍵盤上下鍵 ±5（H:1116–1120） | ❌ | 是 |
| PLAY | 播放／停止（§9.1）；song mode 下從目前 song position 播放（§8.3.1） | 播放目前 pattern／停止（U:712–715） | ✅ | 已做 |
| RECORD 單按 | 進入 record arm（§9.1） | 切換 `recordArmed`，螢幕顯示 rEc／oFF（U:705–711） | ⚠️（實機 arm 後接 PLAY 才開始；Studio 是持續鎖定的錄音狀態） | 是 |

### 2. RECORD 組合（§9.1、§9.2、§9.4）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| 停止時 RECORD → PLAY | 4 拍 count-in 後開始錄（§9.1） | PLAY 直接開始播放，沒有 count-in、沒有節拍器（U:712–715）；arm 狀態下敲 Pad 會寫入目前播放格（U:343–345；ES:156–183） | ⚠️ | 是 |
| 錄音中按 PLAY | 停止錄音並暫停（§9.1） | 只停止播放，`recordArmed` 不會解除（U:712–715） | ⚠️ | 是 |
| 錄音中按 RECORD | 停止錄音、節奏繼續（§9.1） | 解除 arm、播放不受影響（U:705–711） | ✅ | 已做 |
| RECORD＋PLAY 同時按 | 不經 count-in 直接錄（§9.1） | 無同時按的處理；實際上 Studio 的 arm→PLAY 就是沒有 count-in | 🔀 | 是 |
| RECORD → SHIFT＋PLAY | 從 pattern 開頭錄（§9.1） | PLAY 不看 SHIFT（U:712–715） | ❌ | 是 |
| RECORD → −／+ | 設定 pattern 長度（預設 1 bar，最長 99 bars）（§9.1） | −／+ 仍是 BPM（U:697–704） | ❌ | 是 |
| RECORD → 按住 SHIFT＋+ | 複製音符並把長度加倍（§9.1） | 無 | ❌ | 是 |
| 播放中按住 RECORD＋−／+ | 即時改 pattern 長度（§9.1） | 無 | ❌ | 是 |
| 播放中按住 RECORD＋Pad（overdub） | 疊錄進現有 pattern（§9.1） | arm 鎖定後敲 Pad 寫入目前格（U:343–345）；一律寫成 `x`／`X`，對齊格線（ES:179–180） | ⚠️（鎖定取代按住；無 free time） | 是 |
| RECORD → ERASE → + | 覆寫式錄音，先刪掉原有內容（§9.1） | 無 | ❌ | 是 |
| 停止時 −／+ 逐格移動 | 在 pattern 的 step 間移動（§9.2、§8.3） | −／+ 是 BPM；沒有 step 游標 | ❌ | 是 |
| 停止時按住 RECORD＋Pad | 把該 Pad 寫到目前 step，Pad 會亮（§9.2） | arm 後敲 Pad：未播放時一律寫到第 0 格（ES:160 `activeStep ?? 0`） | ⚠️ | 是（需 step 游標） |
| 按住 RECORD＋推推桿 | 錄製推桿動作；逐格時錄到目前 step（§9.4） | 無；推桿沒有接到 pattern 資料 | ❌ | 是（需 pattern 格式支援 automation，量體大） |

### 3. ERASE 組合（§9.2、§9.6）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| ERASE 單按 | 手冊沒有「單按」的獨立功能，ERASE 都是按住搭配其他鍵（§9.6） | 把 Pattern Grid 畫筆切成擦除 `.`，螢幕顯示 Ers（U:692–694） | 🔀 | — |
| 播放中按住 ERASE＋Pad | 邊播邊清掉經過的該 Pad 音符；可同時按多個 Pad（§9.6） | 無 | ❌ | 是 |
| 停止時按住 ERASE＋Pad 至 TRK 閃 | 清掉該 Pad 在此 pattern 的全部音符（§9.6） | 無 | ❌ | 是 |
| 按住 ERASE＋GROUP 至 PTN 閃 | 清掉目前 pattern（§9.6） | 無 | ❌ | 是 |
| 按住 ERASE＋MAIN 兩秒 | 清除／刪除 scene，螢幕 CLR 或 DEL（§9.6） | 無（Studio 沒有 scene 概念在面板上） | ❌ | 只能近似 |
| 按住 ERASE＋SOUND 至 SND 閃 | 永久刪除目前選中的 sample（§9.6、§10.1） | 無 | ❌ | 只能近似（模擬器沒有機內 sample 庫；不應對實機執行） |
| 停止時按住 ERASE＋FADER（約 2 秒） | 清除推桿 automation，FDR 閃後 DEL（§9.4、§9.6） | 無 | ❌ | 是（前提是有 automation） |
| 播放中按住 ERASE＋FADER | 即時刪除推桿動作（§9.6） | 無 | ❌ | 同上 |
| ERASE＋FADER＋Pad | 只清某一個推桿參數的 automation（§9.6、whats-new） | 無 | ❌ | 同上 |
| SHIFT＋ERASE | 開啟 system settings；−／+ 與 ENTER 瀏覽，或直接輸入代碼（§9.6、system） | 鎖定 SHIFT 後點 ERASE → 切到 Studio 的 Device 頁（U:688–691） | 🔀 | 只能近似（可做選單樹，但設定對象是實機） |

### 4. SHIFT＋GROUP、複製貼上、undo（§8.3、§9.5、§9.6）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| SHIFT＋A | 找下一個空 pattern（§8.3） | GROUP 鍵只會 `setGroup`，不看 SHIFT，也不消耗鎖定（U:568；H:930） | ❌ | 是 |
| SHIFT＋B | undo；可 undo 時螢幕雨傘圖示亮（§8.3、§9.6） | 同上 | ❌ | 是（ES 是否已有 undo 堆疊**未驗證**） |
| SHIFT＋C | copy：按一次複製 bar、兩次複製 pattern（§9.5） | 同上 | ❌ | 是 |
| SHIFT＋D | paste（§9.5） | 同上 | ❌ | 是 |
| SOUND 模式下 SHIFT＋C／D | 複製／貼上 Pad 的聲音；按兩次複製整組（§9.5） | 無 | ❌ | 是 |
| 按住 Pad＋SHIFT＋C／D | 單一 Pad 的 pattern 複製貼上（§9.4、whats-new） | 無 | ❌ | 是 |
| SHIFT＋−／+（MAIN） | 在小節間移動（§9.5 pro-tip）；get-started 寫「按住 SHIFT＋− 直到顯示 1.1.1」 | −／+ 不看 SHIFT（U:697–704） | ❌ | 是 |
| SHIFT＋Pad＋−／+ | nudge 音符：quantize 模式以格為單位、free time 以 tick 為單位（§9.2、§9.7） | 無 | ❌ | 只能近似（Studio pattern 是格線文字，沒有 tick 級位置） |
| SHIFT＋轉 X（選定 step） | 改該 step 所有音符的 velocity（§9.2） | 無 | ❌ | 只能近似（Studio 只有 `x`／`X`／`o` 三級） |
| SHIFT＋轉 Y（選定 step） | 改該 step 所有音符的長度，1 tick 到 1 bar（§9.2） | 無 | ❌ | 只能近似 |
| SHIFT＋PLAY | song 從頭播放（§8.3.1）；record arm 時為從 pattern 開頭錄（§9.1） | PLAY 不看 SHIFT（U:712–715） | ❌ | 是 |

### 5. SOUND 與 Sound Edit（§8.1、§8.2）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| SOUND 單按 | 進 SOUND 模式：為 Pad 指定 sample（§8.1） | 切到 Studio「Sounds」頁，螢幕閃 Snd（U:621–624） | 🔀 | 是（面板內選音需要 sample 清單） |
| SOUND 模式：選 GROUP → Pad → −／+ | 換該 Pad 的聲音（§8.1） | 無（−／+ 是 BPM） | ❌ | 是 |
| 按住 SOUND＋數字 Pad | 直接輸入聲音編號（§8.1） | 無 | ❌ | 是 |
| SOUND 模式 SHIFT＋−／+ | 以 10 為單位跳號（§8.1） | 無 | ❌ | 是 |
| SOUND 模式按住 Pad | 預覽 sample 名稱（§8.1 pro-tip） | 無 | ❌ | 是 |
| SOUND 模式 X／Y | X＝振幅 AMP、Y＝pitch PTC（§8.1） | X＝BPM、Y＝Swing（U:575–610） | ❌ | 是 |
| SHIFT＋SOUND | 進 sound edit，6 個頁面，−／+ 切頁（§8.2） | 鎖定 SHIFT 後點 SOUND → 開 Studio 合成器「design」分頁並切到 Sounds 頁，螢幕閃 Edt（U:617–624） | 🔀 | 是 |
| Sound edit：sound 頁 | X＝play mode（oneshot／key／legato）、Y＝pan（§8.2.1） | 無 | ❌ | 是 |
| Sound edit：trim 頁 | X＝起點、Y＝長度；在此頁按住 SHIFT＋SOUND 會裁切檔案、不可復原（§8.2.2） | 無（Studio 的裁切在 Sounds 頁 UI，不在面板） | ❌ | 是 |
| Sound edit：envelope 頁 | X＝attack、Y＝release（§8.2.3） | 無 | ❌ | 是 |
| Sound edit：time 頁 | X＝BPM／BAR／reverse 模式、Y＝sample tempo 或長度（§8.2.4） | 無 | ❌ | 只能近似（time-stretch 演算法與實機不會相同） |
| Sound edit：midi 頁 | X＝MIDI channel、Y＝root note（§8.2.5） | 無 | ❌ | 是 |
| Sound edit：mute group 頁 | 按 Pad 加入 mute group，同組只發最後按的聲音（§8.2.6） | 無 | ❌ | 是 |
| 按住 SHIFT＋SOUND 兩秒 | 儲存 sound edit（§8.2） | 無 | ❌ | 是 |

### 6. MAIN、專案、scene、pattern、song（§8.3、§6）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| MAIN 單按 | 回主畫面；也用來離開 sample／system（§8.3、§10.1、§12.1） | 切到 Beat 頁，螢幕閃 1.1（U:631–633） | ⚠️（Studio 沒有要離開的模式） | 是 |
| MAIN 模式 X／Y | X＝輸入增益、Y＝內部 FX send level（§8.3、§11.8） | X＝BPM、Y＝Swing（U:575–610） | 🔀 | 只能近似（輸入增益需音訊輸入） |
| 按住 MAIN＋Pad 1–9 | 切換專案（§8.3） | 無 | ❌ | 只能近似（模擬器無 9 個專案；連實機時不應寫入） |
| 按住 MAIN＋−／+ 或數字 | 選 scene 01–99（§8.3） | 無 | ❌ | 只能近似（需 scene 資料模型） |
| 按住 GROUP＋−／+ 或數字 | 選該組 pattern；可同時按多組（§8.3） | 無（GROUP 只有 click，H:930） | ❌ | 是 |
| 按住 GROUP＋推推桿 | 調該組的 project volume，不可 automation（§9.4） | 無 | ❌ | 是 |
| SHIFT＋MAIN（commit） | 複製目前 scene，作為下一段的基礎（§6.1、§8.3） | 鎖定 SHIFT 後點 MAIN → `savePattern()` 存檔，螢幕閃 Cmt（U:627–630） | 🔀（存檔不等於複製 scene） | 只能近似（需 scene 模型） |
| 按住 MAIN＋ENTER | 進 song list editor（§8.3.1） | 無 | ❌ | 只能近似 |
| Song editor：−／+、SHIFT＋A、SHIFT＋−／+、SHIFT＋C、SHIFT＋D | 移動 song position、新增 scene、換 scene、剪下、插入（§8.3.1） | 無（Studio 另有 Song 頁，不在面板上） | ❌ | 只能近似 |
| MAIN＋TEMPO | 設定目前 scene 的拍號，X／Y 調整（§8.4.1） | 無 | ❌ | 是（Studio pattern 是否支援非 4/4 **未驗證**） |

### 7. TEMPO 與 LOOP（§8.4、§10.5）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| TEMPO 單按 | 進 tempo 模式（§8.4） | 切換 Studio 的 loop 播放開關（U:636） | 🔀 | 是 |
| 連點 TEMPO | tap tempo（§8.4 pro-tip） | 每點一次切換 loop（U:636） | ❌ | 是 |
| TEMPO 模式 X | BPM；旋鈕範圍 60–180，鍵入可到 40–399（§8.4） | X 隨時是 BPM，範圍 40–240（U:581–582；ES:339） | ⚠️（範圍不同、不需先進 TEMPO） | 是 |
| TEMPO 模式 Y | 錄音節拍器音量（§8.4） | Y 是 Swing（U:592–610）；Studio 面板無節拍器 | ❌ | 是 |
| 按住 TEMPO＋數字 Pad | 直接輸入 BPM，可用 `.` 輸入小數（§8.4） | 無 | ❌ | 是 |
| 按住 SAMPLE＋TEMPO | tempo match：偵測輸入音訊的速度並套用（§8.4.2） | 無 | ❌ | 只能近似（需瀏覽器收音＋節拍偵測） |
| SHIFT＋TEMPO | 建立 loop；按住兩鍵的時間決定 loop 長度（§10.5） | TEMPO 不看 SHIFT，鎖定也不消耗（U:636）；Studio 的 loop 是「pattern 循環播放」，不是擷取一段 | 🔀 | 只能近似 |
| LOOP 中 X／Y | X＝滑動 loop 位置、Y＝loop 長度（§10.5） | 無 | ❌ | 只能近似 |
| LOOP 中按 TEMPO／MAIN | TEMPO 立即離開、MAIN 在下一小節離開（§10.5） | TEMPO 再點一次關掉 loop（U:636）；MAIN 不影響 loop（U:626–635） | ⚠️ | 是 |

### 8. TIMING、note repeat、arpeggio、timing correct（§4.7、§10.4）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| TIMING 單按 | 進 timing 模式（§10.4） | 每點一次把 grid 往下一個值循環（U:666–673） | 🔀 | 是 |
| TIMING 模式 X | 設定音符間隔 1/1–1/32 含 8T、16T（§4.7、§10.4） | 八個值與官方相同（U:55 `GRID_CYCLE`），但用點擊循環，X 旋鈕不參與 | 🔀 | 是 |
| TIMING 模式 Y | swing，只對 1/8 與 1/16 有效（§10.4） | Y 隨時是 swing 50–75，不限格值（U:592–610）；官方 swing 的數值範圍手冊未寫 → **未驗證** | ⚠️ | 是 |
| TIMING 模式 −／+ | −＝quantize、+＝free time（§10.4） | 無；Studio 錄音一律對齊格線（ES:179–180） | ❌ | 只能近似（free time 需 tick 級資料） |
| 按住 TIMING＋Pad | note repeat，依目前音符間隔連打（§10.4.1） | 無 | ❌ | 是 |
| TIMING → 按住 SHIFT＋Pad | 鎖住 note repeat；同組合再按一次解除（§10.4.1） | 無 | ❌ | 是 |
| KEYS 模式中按住 TIMING＋多個 Pad | arpeggio，依按下順序；只對 oneshot／legato 聲音（§10.4.1、whats-new） | 無 | ❌ | 是（前提：KEYS、note repeat、play mode 都先做） |
| SHIFT＋TIMING | 開 timing correct（§10.4.2） | TIMING 不看 SHIFT，鎖定也不消耗（U:666–673） | ❌ | 是 |
| Timing correct：停止時按 Pad | 量化該 Pad 的全部音符（§10.4.2） | 無 | ❌ | 只能近似（Studio 資料本來就在格線上） |
| Timing correct：播放中按住 Pad | 量化按住期間播放到的音符（§10.4.2） | 無 | ❌ | 只能近似 |
| Timing correct：按住 Pad＋−／+ | 整軌前後移動（§9.7、§10.4.2；whats-new 寫每次一個 tick） | 無 | ❌ | 只能近似（可做成整軌移一格） |

### 9. KEYS（§9.3、§12.2、whats-new）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| 選一個 Pad 再按 KEYS | 該 Pad 的 sample 變成 12 個 Pad 的鍵盤（§9.3） | 只切換 `keysMode`，螢幕閃 C-b／PAd（U:637–643）；Pad 上的大字換成 MIDI 音名（H:967、1047）；Pad 仍觸發各自原本的聲音（U:323–342 未讀 `keysMode`） | ❌ | 是（試聽引擎需支援變調播放） |
| 按住 KEYS＋−／+ | 換八度；超出最高八度時重複同一八度（§9.3） | −／+ 仍是 BPM（U:697–704） | ❌ | 是 |
| 按住 KEYS＋Pad | 移調（transpose the scale）（§9.3、§12.2） | 無 | ❌ | 是 |
| 按住 KEYS＋轉 X | 選調（key）（§12.2、whats-new） | 無（X 是 BPM） | ❌ | 是 |
| 按住 KEYS＋轉 Y | 選音階；新增 BLU／H.MI／M.MI（§12.2、whats-new） | 無（Y 是 Swing） | ❌ | 是（完整音階清單手冊未列 → 清單內容**未驗證**） |
| KEYS 模式下錄音／擦除 | 按住 RECORD＋Pad 寫入音高；ERASE＋Pad 清除（§9.3） | arm 後敲 Pad 寫進「該 Pad 自己的」音軌，沒有音高資訊（ES:156–183） | ❌ | 只能近似（pattern 文字格式是否能表達單軌多音高**未驗證**） |
| KEYS 模式接 MIDI 鍵盤 | 外接鍵盤可彈同一個 sample（§9.3、§12.8） | 無 | ❌ | 是（Web MIDI） |

### 10. FADER（§4.5、§9.4、§9.6）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| 按住 FADER＋Pad | 選推桿參數，名稱印在 Pad 上方；每組各自設定（§4.5、§9.4） | 每點一次 FADER 依序循環 12 個參數（U:644–649）；`FADER_PARAMS` 已含 Pad 對應（H:18–31）但沒被用來接 Pad 點擊；設定是全域的，不分組（U:92） | 🔀 | 是 |
| 12 個參數名稱與 Pad 位置 | 手冊文字只說「印在 Pad 上方」，名稱出現過 level、pitch、pan（whats-new）；完整對照在圖片裡 → **未驗證** | LEVEL/PITCH/TIME/LPF/HPF/→FX/ATK/REL/PAN/TUNE/VEL/MOD 對 7/8/9/4/5/6/1/2/3/./0/ENTER（H:18–31） | 未驗證 | — |
| 按住 FADER（看 automation） | 有 automation 的參數會閃（§9.4 pro-tip） | 無 | ❌ | 是（前提是有 automation） |
| 推桿改變參數 | 實際改變該組的 level／pitch／濾波等（§9.4） | 只改 0–100 數字（U:611–615） | ❌ | 是（level、pan、pitch、LPF/HPF 可用 Web Audio；其餘只能近似） |
| SHIFT＋FADER | 重設推桿虛擬位置，螢幕 RES；再按一次復原，螢幕 SET；播放中停用（§9.4、whats-new） | FADER 不看 SHIFT（U:644–649） | ❌ | 是 |
| 按住 SHIFT＋推推桿 | 精調（§9.4） | 拖曳時按電腦鍵盤 Shift 降靈敏度（U:442） | ⚠️ | 是 |
| FX 模式下推推桿 | 調該組送進效果的量（§11） | 無 | ❌ | 是 |

### 11. FX、punch-in、solo、output（§11）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| 播放中按 FX | 進 FX 模式（§11） | 切換 `fxActive`，螢幕閃 F-1／oFF，只亮圖示（U:680–684） | ❌ | 是 |
| FX 模式 −／+ | 在 delay／reverb／distortion／chorus／filter／compressor 間切換（§11） | −／+ 是 BPM | ❌ | 是 |
| FX 模式 X／Y | 各效果兩個參數，例如 delay 的 length／feedback（§11.1–11.6） | X＝BPM、Y＝Swing | ❌ | 只能近似（Web Audio 做得出六種效果，音色不會等同實機） |
| 按住 FX＋Pad | punch-in FX，有壓力感應、可疊加（§11.7） | 無 | ❌ | 只能近似（12 個 punch-in 各是什麼效果，手冊文字未列 → **未驗證**；滑鼠無壓力） |
| 播放中按住 FX＋GROUP | solo 該組，可同時多組（§11） | 無 | ❌ | 是 |
| SHIFT＋FX | output 設定＝master compressor，X＝drive、Y＝speed（§11.9） | 鎖定 SHIFT 後點 FX → 開關「瀏覽器試聽聲音」，螢幕閃 oUt（U:675–678） | 🔀 | 只能近似 |
| SHIFT＋FX → + | sidechain 設定：按住 GROUP 選來源、SHIFT＋GROUP 選目的、X 長度、Y 形狀（§11.9.1） | 無 | ❌ | 只能近似 |

### 12. SAMPLE 與 CHOP（§4.8、§10.1、§10.3）

| 操作 | 官方行為（章節） | Studio 目前行為（檔案:行） | 判定 | 可在模擬器實作？ |
|---|---|---|---|---|
| SAMPLE 單按 | 進 sample 模式，燈號閃爍（§10.1） | 開 Studio「Sounds → sample」分頁（U:657–662）；教學模式只閃 SMP（U:663） | 🔀 | 只能近似 |
| Sample 模式按住 Pad | 按住期間錄音，放開停止；再按可試聽（§10.1） | 無（面板上） | ❌ | 只能近似（瀏覽器麥克風；無 line-in／USB 區分） |
| Sample 模式 −／+ | 選來源：mic、line、resample、L/R、usb 共 9 種（§10.1） | 無 | ❌ | 只能近似 |
| Sample 模式 X／Y | X＝輸入音量、Y＝觸發門檻（§10.1） | 無 | ❌ | 只能近似 |
| SHIFT＋Pad（hands-free） | 免按住錄音；再按 SAMPLE 停止（§10.1） | 無 | ❌ | 只能近似 |
| hands-free 後按 PLAY／−／+ | 以 pattern 長度或指定小節數 resample（§10.1） | 無（Studio 的 Bounce 在 Sounds 頁） | ❌ | 只能近似 |
| SHIFT＋SAMPLE（chop） | 進 chop；GROUP 選自動切的目標組、−／+ 選片數、按住 GROUP＋−／+ 切換 equal／attack；播放中按 Pad 為 live chop；X／Y 修切點（§10.3） | 鎖定 SHIFT 後點 SAMPLE 與不鎖定時完全相同，都開 sample 分頁（U:657–662） | ⚠️ | 只能近似 |

## 判定統計（共 119 列，以腳本逐列計數）

| 判定 | 列數 |
|---|---|
| ✅ 一致 | 4 |
| ⚠️ 部分 | 13 |
| ❌ 缺 | 82 |
| 🔀 做法不同 | 19 |
| 未驗證（官方文字頁無資料，無從判定） | 1 |

一致的 4 列：GROUP 切換、Pad 觸發、PLAY 播放停止、錄音中按 RECORD 退出錄音。

## 二、「教學內容 vs 面板行為」矛盾清單

分三類：A＝教學叫使用者在面板上做，但 Studio 面板做不到或做的是別的事；B＝教學文字本身與官方手冊不符；C＝教學驗證機制的問題。
**BC** = `apps/studio/src/domain/learn/builtin-curriculum.ts`（內建教學 markdown，原文為簡體，zh-TW 是否經轉換後顯示**未驗證**，只看到 `control-registry.ts:344` 有 `toZhTW`）；**CO** = `apps/studio/src/domain/learn/chapter-overlays.ts`；**VE** = `apps/studio/src/domain/learn/verify-engine.ts`。

### A. 教學承諾的事，面板做不到

| # | 教學文字（檔案:行） | 面板實際行為（檔案:行） | 官方（章節） |
|---|---|---|---|
| A1 | 「點 KEYS…12 個 Pad 立刻顯示成半音音名（C3–B3），像小鍵盤一樣彈貝斯或旋律」（GD:635）；「開啟 KEYS 後…對應目前選中那一個音色的不同音高」（CO:229）；BC:348、BC:654 | 只換 Pad 上的字（H:967、1047），每顆 Pad 仍發自己原本的聲音（U:323–342） | 選中的 sample 鋪到 12 Pad（§9.3） |
| A2 | 「TEMPO…轉動 X 調 BPM，然後 MAIN 返回」（BC:320、BC:616） | 點 TEMPO 會切換 loop 開關（U:636）；照教學做會順手把循環關掉或打開 | TEMPO 進 tempo 模式（§8.4） |
| A3 | 「點 −／+ 逐格瀏覽 16 步」（BC:340）、「停止時用 −／+ 走格寫點」（BC:650）、BC:240 | −／+ 改 BPM（U:697–704）；照做會改掉速度 | −／+ 逐格（§8.3、§9.2） |
| A4 | 「SOUND…用 −／+ 選 Kick 採樣」（BC:308、324、604） | SOUND 切到 Sounds 頁（U:621–624），−／+ 改 BPM | §8.1 |
| A5 | 「按住 RECORD 並點 + 把 Pattern 擴成多小節（LN.2）」（BC:356）；驗證要求點 RECORD、PLUS（CO:214、596） | RECORD 變成 arm、+ 變成 BPM+1（U:701–711）；長度不變。螢幕顯示 `LN.2` 的說法手冊未載 → **未驗證** | RECORD＋−／+ 改長度（§9.1） |
| A6 | 「按住 TIMING＋4 連發 Note Repeat」（BC:466、474、836；TW:783；GD:967–969）；驗證 TIMING＋PAD_4（CO:1027） | 點 TIMING 會把 grid 換到下一個值（U:666–673），點 Pad 只響一次；照做反而改掉格值 | §10.4.1 |
| A7 | 「TIMING 介面轉 X 切換量化格」（BC:450；驗證 CO:528） | 點 TIMING 已經換了 grid；X 改的是 BPM（U:575–591） | §10.4 |
| A8 | 「TIMING，轉 Y 調 Swing」（BC:454、776；驗證 CO:561） | Y 確實改 Swing，但點 TIMING 會先把 grid 換掉（U:666–673） | §10.4 |
| A9 | 「SHIFT＋TIMING（CORRECT）把音符拉回格線」（BC:458、478、832） | TIMING 不看 SHIFT，只會換 grid，SHIFT 鎖定也不解除（U:666–673） | §10.4.2 |
| A10 | 「按住 ERASE 再按 Pad 擦除」（BC:340、658；TW:795；GD:982–984）；驗證只要點 ERASE（CO:835） | ERASE 把 Grid 畫筆切成擦除（U:692–694），之後點 Pad 仍是觸發聲音，不會擦 | §9.6 |
| A11 | 「按住 FADER 再推 FADER 平衡各鼓件響度」（BC:336）、「按住 FADER 選濾波參數並輕推」（BC:494）、BC:738 | 點 FADER 是循環切參數（U:644–649）；推桿不影響聲音（U:611–615） | §4.5、§9.4 |
| A12 | 「RECORD＋PLAY，推 FADER 會把軌跡寫入 Pattern」（BC:742）；TW:746；GD:959–962 | 推桿沒有接到 pattern 資料 | §9.4 |
| A13 | 「FX，用 −／+ 選 Delay／Reverb…，X／Y 調參數」（BC:730）；驗證只要點 FX（CO:915） | FX 只亮圖示（U:680–684）；−／+ 改 BPM、X／Y 改 BPM／Swing | §11 |
| A14 | 「按住 FX 再點數字 Pad 觸發 Punch-In」（BC:734；CO:690；TW:788–789；GD:672、1037–1040）；驗證 PLAY＋FX（CO:342） | 無 punch-in；點 FX 只切圖示 | §11.7 |
| A15 | 「SHIFT＋SAMPLE（CHOP）把採樣攤到多個 Pad」（BC:696、831）；驗證 SHIFT＋SAMPLE（CO:881） | 與單按 SAMPLE 相同，開 sample 分頁（U:657–662）；教學模式下只閃 SMP（U:663） | §10.3 |
| A16 | 「SHIFT＋TEMPO（LOOP）開關循環」（BC:245、616、834；TW:722） | 不需 SHIFT，單按 TEMPO 就切 loop；按了 SHIFT 再按 TEMPO，SHIFT 鎖定不會解除（U:636） | §10.5 |
| A17 | 「按住 MAIN 再按 6 切到空專案」（BC:211、304、442、612、828；GD:682、901） | MAIN 只切回 Beat 頁（U:631–633），Pad 6 只發聲 | §8.3 |
| A18 | 「SHIFT＋−」回到 1.1.1（TW:758、801；GD:937–939；驗證 CO:435） | −不看 SHIFT，BPM−1，SHIFT 鎖定不解除（U:697–700） | get-started：按住 SHIFT＋− 直到顯示 1.1.1 |
| A19 | 推桿目標「LEVEL／PITCH／LPF／HPF／FX」循環（TW:747；GD:670） | 實際循環 12 個（H:18–31；U:645） | — |
| A20 | TIMING「1/8 → 1/16 → 1/16T → 1/32」循環（TW:784） | 實際循環 8 個值，含 1/1、1/2、1/4、1/8T（U:55） | §4.7 列 8 種 |
| A21 | SHIFT「點一次組合動作後自動釋放」（TW:759） | 只有 SOUND／MAIN／SAMPLE／FX／ERASE 會釋放；搭配 TEMPO、TIMING、−／+、GROUP、PLAY、FADER、KEYS、Pad 都不會（U:636–715） | — |
| A22 | 音量旋鈕「調節整機…總音量」，Studio 欄「預覽調音手感」（TW:703–705） | 只改數字（U:571–574） | 未驗證 |

### B. 教學文字與官方手冊不符（與面板做不做無關）

| # | 教學文字（檔案:行） | 官方（章節） |
|---|---|---|
| B1 | 「KEYS＋TIMING 開啟琶音器」（TW:740；GD:952–954） | 先進 KEYS 模式，再按住 TIMING＋多個 Pad；且只對 oneshot／legato 聲音有效（§10.4.1、whats-new）。前次 REVIEW 第 15 列寫「琶音：官方未載」，這次在 functions §10.4.1 與 whats-new 都查到了 |
| B2 | KEYS 說明只提 −／+ 八度，沒提換調、換音階、移調（TW:737–742） | KEYS＋X 換調、KEYS＋Y 換音階、KEYS＋Pad 移調（§12.2、whats-new） |
| B3 | 「開啟 KEYS 時系統會把音符限制在目前音階內」（CO:811）、「按所選根音與音階排列」（BC:654） | §9.3 寫的是 chromatically transpose；§12.2 寫 transposed across a scale。預設是哪一種、是否有 chromatic 選項，手冊文字不夠明確 → **未驗證**，教學這句應保守 |
| B4 | X 旋鈕「在主頁面直接調 BPM（40–240）」（TW:727）；BPM 單位說明「40–240 BPM」（GD:773） | MAIN 的 X 是輸入增益（§8.3）；BPM 在 TEMPO 模式，旋鈕 60–180，鍵入 40–399（§8.4） |
| B5 | TEMPO「配合 X／Y 修改 BPM 與拍號」（TW:721）；GD:752 | TEMPO 的 Y 是節拍器音量；拍號是 MAIN＋TEMPO（§8.4、§8.4.1）。TW:722 的 combo 欄寫對了，同一張卡 body 與 combo 互相矛盾 |
| B6 | 「先按住 RECORD 不放再按 PLAY 啟動即時錄音」（BC:213、328）、「同時按 RECORD 與 PLAY 進入即時循環疊錄」（BC:646） | 先按放 RECORD 再按 PLAY＝有 count-in；兩鍵一起按＝沒有 count-in（§9.1）。教學沒分這兩種 |
| B7 | 「播放中按住 SHIFT 並檢查各組層次」做靜音／獨奏（BC:360，標題「用獨立組靜音/獨奏聽分軌」） | solo 是播放中按住 FX＋GROUP（§11）。手冊沒有「按住 SHIFT 檢查」這種操作 |
| B8 | SHIFT＋SOUND「分別用 X／Y 調濾波、Attack、Release 與裁剪點」（BC:608）、「進入濾波、ADSR 包絡」（BC:830） | sound edit 6 頁沒有濾波頁；envelope 只有 attack／release 兩項（§8.2） |
| B9 | SOUND combo「進入裁剪/包絡/音高編輯」（TW:710） | 音高是 SOUND 模式的 Y（§8.1），不在 sound edit 頁（§8.2） |
| B10 | `FADER＋FX`「推桿綁定效果」（BC:837） | 手冊無此組合。FX 模式下推桿本來就是該組的效果量（§11）；指派是 FADER＋Pad（§9.4） |
| B11 | SHIFT＋FX「調輸出路由」（TW:789） | output 設定是 master compressor，下一頁是 sidechain（§11.9） |
| B12 | SHIFT＋ERASE「進入系統設定或批量清理操作」（BC:833） | 只寫開啟 system settings（§9.6）；「批量清理」手冊未見 |
| B13 | Punch-in 效果列舉：「stutter 斷奏、高通掃頻、倒放」（BC:734）、「變速／卡帶停止／Repeat」（GD:1040） | 手冊文字只在 whats-new 提到 beat repeat（FX+1）與 tape-stop；其餘效果名稱與 Pad 對應未列 → **未驗證** |
| B14 | 「SHIFT＋−」標題寫「立刻／瞬間跳回 1.1.1」（TW:801；GD:938） | SHIFT＋−／+ 是逐小節移動（§9.5 pro-tip）；get-started 寫的是按住直到顯示 1.1.1 |
| B15 | Pad「12 個帶力度感應」（BC:207）、「支援力度感應」（TW:769） | 力度要先到 system 開啟，選 off／hi／low（§12.1）。GD:1064–1068 有寫 301，但這兩處沒提前提 |
| B16 | 「RECORD＋PLAY 即時錄鼓」「再按一次 RECORD 退回試聽」（TW:813；GD:917） | 與 §9.1 一致；列在這裡只為標明這兩句是對的，不需改 |

### C. 教學驗證機制

- `virtual_control_action` 只檢查「清單上的每顆鍵都被點過一次」（VE:129–133），不看順序、不看是否按住、不看面板有沒有產生對應效果。所以 A5、A6、A9、A10、A14、A15、A18 這些步驟在面板上都能「通過」，但使用者練到的手勢（依序各點一下）跟實機（按住一鍵再按另一鍵）不一樣。
- 教學模式下點面板鍵仍會執行正常行為（H:609–616 `wrapClick` 先跑 `normalFn`）：例如 A5 的驗證會讓 BPM +1，A7／A8 會改掉 grid，A2 會切 loop。

## 三、官方未記載、需實機核對的項目

| # | 項目 | 為什麼需要實機 |
|---|---|---|
| 1 | FADER 12 個參數的名稱與 Pad 對應（H:18–31） | 手冊文字只說印在 Pad 上方；VIDEO-CHECK 從 EP-40 面板影片看到 `LEVEL PITCH TIME／LPF HPF →FX／ATK REL PAN／TUNE VEL MOD`，那是旁證不是 EP-133 實機 |
| 2 | 推桿切換參數時螢幕顯示的三字代碼（H:18–31 的 LVL／PTC／TIM／FXS／TUN…） | 手冊未列各參數的螢幕字樣 |
| 3 | 12 個 punch-in FX 各是什麼、哪顆 Pad 對哪個 | 手冊只說按住 FX＋Pad、有壓力感應；whats-new 只順帶提到 FX+1 是 beat repeat |
| 4 | KEYS 模式預設是半音階還是限制在音階內；可選音階完整清單；KEYS＋Pad「transpose」的確切效果 | §9.3 與 §12.2 用詞不同；get-started 還寫「到 system settings 改 scale」，與 whats-new 的 KEYS＋Y 並存 |
| 5 | KEYS 模式下 Pad 的音高排列方向（Studio 寫「從左下 `.` 到右上 `9`」，TW:739） | 手冊文字未描述排列 |
| 6 | Swing 的數值範圍與顯示方式（Studio 用 50–75，U:598–599） | 手冊只說 Y 控制 swing、只對 1/8 與 1/16 有效 |
| 7 | 音量旋鈕的行為與螢幕顯示 | 已抓的文字頁沒有描述 |
| 8 | 各模式下螢幕七段顯示的實際字樣（Studio 自創 Snd／Edt／Cmt／SHF／C-b／PAd／F-1／oUt／Ers／rEc，U:620–708） | 手冊有記載的字樣只有 RES、SET、FDR、DEL、TRK、PTN、SND、CLR、AMP、PTC 等少數；Studio 這幾個都沒有出處 |
| 9 | Pattern 長度的螢幕顯示（教學寫 `LN.2`，BC:356） | 手冊未載 |
| 10 | −／+「adjust tempo」是在哪個模式（§4.3 只列功能，沒說情境） | 影響 Studio「−／+＝BPM」算不算有依據 |
| 11 | RECORD arm 狀態下直接敲 Pad（不按 PLAY）會發生什麼 | 手冊只寫按住 RECORD＋Pad 與 RECORD→PLAY 兩種 |
| 12 | SHIFT＋− 單按一次是退一小節還是直接回 1.1.1 | §9.5 與 get-started 兩種寫法 |
| 13 | GROUP 的 MIDI 音域「C2–B5」（TW:764）與 Pad 的 MIDI note 對應 | 在 midi chart 頁，本次未抓取 → **未驗證** |
| 14 | 出廠專案 1–5 有示範曲、6–9 為空（GD:681、903；BC:205） | 已抓頁面未見此說法 → **未驗證** |
| 15 | system 代碼 100／101／102、110–126 的意義（GD:1050–1061） | system 頁有這些代碼（已確認存在 100、101、102、110、111、126、301、511），但各代碼對應的設定內容在表格結構裡，本次未逐碼核對 → **未驗證**；301 開力度、SHIFT＋ENTER 回上一層兩項已在 system 頁文字確認 |

## 四、優先順序：初學者在模擬器上練習最吃虧的 10 個缺口

排序依據：初學教學（BC 7.1、7.2、8–12 章）第幾步就會撞到、撞到後會不會把其他狀態弄亂、以及練到的手勢搬到實機能不能用。量體 S＝單一檔案內改 handler；M＝要新增狀態並動到面板元件與 store；L＝要新的資料模型或音訊引擎能力。

| 排名 | 缺口 | 為什麼優先 | 量體 |
|---|---|---|---|
| 1 | **「按住」手勢機制**：面板鍵支援 pointerdown／up，滑鼠可用「按住＝暫時鎖定到下一次點擊」，鍵盤綁鍵為真正按住（現況只有 SHIFT 有，U:364–368） | 後面 2–9 項全都依賴它；現在教學用「各點一次」教的手勢與實機不同 | M |
| 2 | **模式狀態機＋ −／+ 與 X／Y 依模式分派**（至少 MAIN／TEMPO／TIMING 三種） | 教學第 5 步就叫人按 TEMPO 轉 X、第 10 步用 −／+ 走格；現在會誤改 BPM、誤切 loop（A2、A3、A7） | M |
| 3 | **TEMPO 鍵改成進 tempo 模式，loop 移到 SHIFT＋TEMPO** | 單一 handler 的錯位，卻讓 TEMPO 與 LOOP 兩個教學都教錯（A2、A16） | S |
| 4 | **KEYS 真的變音高**：選中 Pad 的聲音鋪到 12 Pad，＋KEYS＋−／+ 八度 | 貝斯與旋律兩課完全依賴它；現在只換標籤（A1） | M（試聽引擎要能變調；錄進 pattern 另算 L） |
| 5 | **RECORD 流程**：RECORD→PLAY 有 4 拍 count-in、PLAY 停止時解除 arm、停止時按住 RECORD＋Pad 寫到目前 step | 錄音是第一課的核心動作 | M |
| 6 | **step 游標**：MAIN 停止時 −／+ 逐格、SHIFT＋−／+ 逐小節、螢幕顯示 BAR.BEAT.STEP | 逐格寫入與第 5 項的 step 錄音都需要它；現在未播放時一律寫到第 0 格（ES:160） | M |
| 7 | **ERASE＋Pad**：播放中擦經過的音符、停止時長按清整軌；ERASE＋GROUP 清 pattern | 初學者錄錯是常態，目前面板上沒有任何擦除手勢（A10） | S–M（依賴第 1 項） |
| 8 | **TIMING 模式與 note repeat**：TIMING 進模式、X 選格值、Y 調 swing；按住 TIMING＋Pad 連打 | 7.2 章有 8 步圍繞它；現在點 TIMING 會偷換 grid（A6–A8） | M |
| 9 | **FADER**：按住 FADER＋Pad 指派（`FADER_PARAMS` 的 Pad 對應已在 H:18–31）、每組各自記憶、LEVEL 至少真的改該組音量 | 推桿是面板上最顯眼的控制，現在推了沒聲音變化（A11） | S（指派）＋M（接音量）；錄 automation 為 L |
| 10 | **SHIFT 鎖定的一致性與 SHIFT＋GROUP（undo／copy／paste／new pattern）** | 現在 SHIFT 搭配 TEMPO／TIMING／−／+／GROUP 不會釋放（A21）；undo 是初學者最需要的安全網 | S（釋放一致）＋M（四個功能） |

未列入前 10、但教學有提到的：FX 模式與 punch-in（A13、A14，音訊引擎工作量 L，且 punch-in 內容需先實機核對）、SOUND 模式面板內選音（A4，M）、CHOP（A15，L）、MAIN＋Pad 切專案（A17，模擬器沒有專案概念）。

不必等程式就能先修的文字（都是 S）：B1（琶音按法）、B4／B5（X 旋鈕與 TEMPO 卡片）、B7（solo 按法）、B8／B9（sound edit 內容）、B10（刪掉 FADER＋FX）、A19／A20／A21（Studio 欄的敘述對不上程式）。

## 五、未能取得或未稽核

- 官方頁面全部抓取成功（HTTP 200）。但 **screen 頁的 66 個圖示對照表、面板印刷（含推桿參數）、punch-in 對照**都在圖片裡，文字抽不出來 → 相關列標為未驗證。
- **midi chart 頁未抓**（不在指定清單內）→ MIDI note 對應未驗證。
- system 頁只核對了代碼是否存在與兩句文字，未逐碼對內容。
- `packages/hardware/src/ep133-screen.tsx` 只看了旗標對應（19–31、257–298 行），**螢幕圖示逐一對官方 icon map 未稽核**。
- 英文與簡體的教學文字（GD:96–583、1073 之後；BC 的 `builtin/en/*`）未稽核，只看了 zh-TW 區段與 `builtin/zh/*`。
- `apps/studio/src/domain/learn/control-registry.ts`、`compiler.ts`、`guide-client.ts` 未逐行讀。
- 所有「可在模擬器實作？」欄是依已讀到的程式結構判斷；試聽引擎是否已支援變調、濾波、效果，**未驗證**（沒有讀音訊引擎的程式）。
