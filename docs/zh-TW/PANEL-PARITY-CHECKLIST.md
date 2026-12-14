# Panel parity checklist（面板對齊官方手冊進度表）

- 規格來源：`docs/zh-TW/PANEL-AUDIT-2026-12-12.md`（119 列＋第二節 A/B/C）
- 編號：`節.列`，依稽核表各節由上而下數；A/B/C 沿用稽核表編號
- 狀態：`done`＝依手冊實作／`approx`＝近似（UI 標「近似」，備註寫差異）／`impossible`＝不實作（備註寫理由）／`pending`＝未做
- 階段：P1 foundation（模式狀態機、按住手勢、TEMPO／TIMING 模式、−／+ 與 X／Y 分派、SHIFT、Pad 數字輸入）／P2 record／step／erase／SHIFT+GROUP／timing correct／P3 KEYS／note repeat／arp／P4 fader／volume／automation／P5 SOUND／sound edit／MAIN／scene／song／LOOP 細節／P6 FX／punch-in／solo／output／SAMPLE／CHOP／P7 教學文字＋驗證機制
- 「推定」＝手冊未定義、先取合理預設，UI 與本表都標「推定，待實機核對」

## 一、逐控制項／逐組合（119 列）

| # | 操作 | 稽核判定 | 可實作？ | 階段 | 狀態 | 測試 | 備註 |
|---|---|---|---|---|---|---|---|
| 1.1 | GROUP A–D 單按 | ✅ | 已做 | P1 | done |  | 稽核時即一致 |
| 1.2 | Pad 單按 | ✅ | 已做 | P1 | done |  | 稽核時即一致 |
| 1.3 | Pad 當數字鍵（0–9、`.`、ENTER） | ❌ | 是（需先有模式狀態） | P1／P8c | approx | panel-machine.test.ts「hold TEMPO + number pads…」「ENTER commits…」; panel-hold.test.tsx「mouse holds TEMPO and clicks number pads」; p8-system.test.ts（5 則） | 通用數字緩衝（`DIGIT_ENTRY`）：按住擁有者鍵時 Pad＝0–9、`.`，ENTER 或放開擁有者即提交，此時 Pad 不發聲。P1 接 TEMPO；P5 接 SOUND（聲音編號）與 MAIN（專案／scene；MAIN＋ENTER 沒輸入時＝song editor）。P8c 補 SYSTEM（`p8-system.ts`）：SHIFT＋ERASE 進 SYSTEM，Pad 輸入 3 位代碼＋ENTER 設定、−／+ 瀏覽設定、ENTER 打開後 −／+ 選值、SHIFT＋ENTER 返回上一頁（清單頁再按＝離開 SYSTEM）。代碼表取自手冊 system 頁（100–511）。近似：值只記在面板狀態，不套用到 Studio、不送實機、不保存；清單順序與螢幕字樣推定 |
| 1.4 | Pad 力度 | 🔀 | 只能近似（滑鼠無壓力；可用點擊位置或修飾鍵代替） | P2 | approx | panel-p2.test.tsx「pad velocity from the pointer」 | 滑鼠無壓力：電腦 Shift／Alt＋點 Pad＝127（同鍵盤 Pad 的 Shift）；觸控筆／觸控回報壓力時換算 1–127；其他固定 100。實機預設無力度（§12.1），system 301 開力度屬 P5 |
| 1.5 | −／+ | 🔀 | 是（需模式狀態機） | P1 | done | panel-machine.test.ts「−/+ in MAIN…」「TEMPO mode: −/+…」「TIMING −/+…」「unhandled modes…」 | 依模式分派：MAIN＝step 游標佔位（不再改 BPM，逐格寫入屬 P2）；TEMPO＝BPM±1；TIMING＝quantize／free time；其他模式畫面顯示「尚未模擬」，由各階段補 |
| 1.6 | SHIFT | 🔀 | 是（滑鼠只能 latch；鍵盤可做真正按住） | P1 | approx | panel-machine.test.ts「SHIFT and holds」整組; panel-hold.test.tsx「mouse holds SHIFT…」「A21」 | 滑鼠按住 SHIFT＝真正按住；單點一下＝鎖定到下一個按鍵（近似，滑鼠無法一邊按住一邊點別鍵時用）；鍵盤綁定的 SHIFT＝真正按住、不鎖定。所有離散按鍵（含 −/+、TEMPO、TIMING、GROUP、PLAY、FADER、KEYS、Pad、旋鈕）一律消耗鎖定 |
| 1.7 | X 旋鈕 | 🔀 | 是 | P1 | done | panel-machine.test.ts「MAIN X…」「TEMPO mode…」「TIMING X…」 | MAIN＝輸入增益（近似，只顯示數值）；TEMPO＝BPM 60–180；TIMING＝8 種音符間隔；SOUND＝AMP、sound edit 依頁、LOOP＝滑動、拍號＝拍數（P5）；FX＝目前效果的第一個參數、output＝推力、sidechain＝長度、SAMPLE＝輸入音量、CHOP＝切點起點（P6，皆近似） |
| 1.8 | Y 旋鈕 | 🔀 | 是 | P1 | done | panel-machine.test.ts「MAIN X = input gain…」「TEMPO mode…」「TIMING Y…」 | MAIN＝FX send（§11.8 是 live input 的 send，與 group send 不同參數；Studio 沒有 live input 經過 FX，維持只顯示，近似，P8c 狀態列已照實寫）；TEMPO＝節拍器音量（佔位，範圍 0–100 推定）；TIMING＝swing；SOUND＝PTC、sound edit 依頁、LOOP＝長度、拍號＝拍子單位（P5）；FX＝第二個參數、output＝速度、sidechain＝形狀、SAMPLE＝門檻、CHOP＝切點終點（P6，皆近似） |
| 1.9 | SHIFT＋轉 X／Y（微調） | ⚠️ | 是 | P1 | done | panel-machine.test.ts「knob」消耗鎖定; 拖曳邏輯在 Ep133Unit `beginVerticalDrag(fine)` | 面板 SHIFT 按住或已鎖定時開始拖曳＝靈敏度 1/3；電腦鍵盤 Shift 仍可用 |
| 1.10 | 音量旋鈕 | ⚠️（官方未記載，Studio 無聲音效果） | 是（接到 master gain） | P4 | approx | panel-p4.test.tsx「1.10 / A22 …」; browser-synth.test.ts「FADER (P4) …」 | 音量旋鈕＝Studio 瀏覽器音源的總音量（0–100 → 0–0.85，82≈舊固定值 0.7）。手冊沒寫這顆旋鈕的行為→推定，待實機核對；不送實機 |
| 1.11 | 推桿（預設） | ❌ | 是 | P4 | done | p4-rules.test.ts「1.11 …」; panel-p4.test.tsx「1.11 / 10.4 …」 | 推桿預設＝目前群組的 LEVEL，真的改該組在瀏覽器音源的音量（每組一條 gain→HPF→LPF→pan）；每組各自記住參數與數值。預設位置 80＝原音量（推定） |
| 1.12 | PLAY | ✅ | 已做 | P1 | done |  | 稽核時即一致 |
| 1.13 | RECORD 單按 | ⚠️（實機 arm 後接 PLAY 才開始；Studio 是持續鎖定的錄音狀態） | 是 | P2 | done | p2-rules.test.ts「1.13 RECORD click arms…」 | RECORD 改在放開時判定單按：停止時＝arm（螢幕顯示小節數）、再按＝解除；播放中按＝直接開錄（overdub）。arm 狀態移入 panel machine（`record`） |
| 2.1 | 停止時 RECORD → PLAY | ⚠️ | 是 | P2 | done | p2-rules.test.ts「2.1 RECORD → PLAY…」; panel-p2.test.tsx「2.1: RECORD → PLAY does not start playback…」 | 4 拍 count-in（每拍一次 timer），結束才 play＋開錄。節拍器聲音＝瀏覽器音源的 rim（近似；瀏覽器音源關閉時無聲但仍計拍），音量取 TEMPO 模式 Y；不送任何東西到實機 |
| 2.2 | 錄音中按 PLAY | ⚠️ | 是 | P2 | done | p2-rules.test.ts「2.2 PLAY while recording…」「2.2 PLAY during the count-in…」 | 停止並解除錄音；count-in 中按 PLAY＝取消 |
| 2.3 | 錄音中按 RECORD | ✅ | 已做 | P2 | done | p2-rules.test.ts「2.3 RECORD while recording…」「2.3 RECORD while playing…」 | 解除錄音、播放繼續（P2 改寫後重驗） |
| 2.4 | RECORD＋PLAY 同時按 | 🔀 | 是 | P2 | done | p2-rules.test.ts「2.4 RECORD + PLAY together…」 | 按住 RECORD 時按 PLAY＝不經 count-in 直接錄；RECORD 放開不算單按，不會解除 |
| 2.5 | RECORD → SHIFT＋PLAY | ❌ | 是 | P2 | approx | p2-rules.test.ts「2.5 RECORD → SHIFT + PLAY…」 | 從 pattern 開頭錄（restart）。count-in 保留（推定，待實機核對）。近似：Studio 的 PLAY 本來就從 pattern 開頭播，沒有「從目前位置續播」 |
| 2.6 | RECORD → −／+ | ❌ | 是 | P2 | approx | p2-rules.test.ts「2.6 RECORD → −/+…」「2.6 the length stops…」「2.6 after a pad is written…」; panel-p2.test.tsx「2.6: RECORD then +…」; pattern-ops.test.ts「setPatternBars…」 | arm 後 −／+＝長度 ±1 小節，加長補空小節（推定）。上限＝min(99, 1024 格／每小節格數)，1/16 時 64 小節（近似，koii-notation 上限 1024 格），到上限螢幕註明。推定：arm 後一旦點了 Pad 或 PLAY，−／+ 回到走格（否則滑鼠 arm 後無法逐格錄） |
| 2.7 | RECORD → 按住 SHIFT＋+ | ❌ | 是 | P2 | done | p2-rules.test.ts「2.7 RECORD → hold SHIFT + +…」; pattern-ops.test.ts「duplicateDouble…」 | 複製音符並長度加倍；超過上限時拒絕並顯示 |
| 2.8 | 播放中按住 RECORD＋−／+ | ❌ | 是 | P2 | done | p2-rules.test.ts「2.8 holding RECORD + −/+…」 | 按住 RECORD＋−／+ 任何時候改長度（播放中即時），不切換 arm |
| 2.9 | 播放中按住 RECORD＋Pad（overdub） | ⚠️（鎖定取代按住；無 free time） | 是 | P2 | approx | p2-rules.test.ts「2.9 overdub…」 | 播放中按住 RECORD＋Pad 或錄音中敲 Pad＝寫到播放頭所在格。近似：一律對齊格線（無 free time／tick） |
| 2.10 | RECORD → ERASE → + | ❌ | 是 | P2 | approx | p2-rules.test.ts「2.10 RECORD → ERASE → +…」; pattern-ops.test.ts「clearStep…」 | arm／錄音中：點 ERASE 再點 +（或按住 ERASE＋+）＝覆寫錄音開關。覆寫時播放頭經過的格先清空（所有軌），之後敲的才寫入（推定：手冊只說「先刪掉原有內容」）。即時清除由 Ep133Unit 每 25ms 輪詢播放頭，未以實際播放做整合測試 |
| 2.11 | 停止時 −／+ 逐格移動 | ❌ | 是 | P2 | done | p2-rules.test.ts「2.11 …」4 項 | MAIN 停止時 −／+ 移一格，螢幕 BAR.BEAT.STEP（依格值：1/8 每小節 8 格）；按住會連續移動。播放中 −／+ 不走格（顯示尚未模擬；切 pattern 屬 P5）。MAIN 閒置畫面改顯示游標位置（原為 BPM） |
| 2.12 | 停止時按住 RECORD＋Pad | ⚠️ | 是（需 step 游標） | P2 | done | p2-rules.test.ts「2.12 hold RECORD + pad while stopped…」; panel-p2.test.tsx「2.11 + 2.12…」 | 寫到 step 游標所在格（不再是第 0 格）。滑鼠無法同時按住 RECORD 與點 Pad，arm 狀態代替按住（近似）；鍵盤綁定 RECORD 為真正按住 |
| 2.13 | 按住 RECORD＋推推桿 | ❌ | 是（需 pattern 格式支援 automation，量體大） | P4 | approx | p4-rules.test.ts「2.13 …」; panel-p4.test.tsx「2.13 / A12 / 10.3 …」「A12 / 10.4 …」 | 按住 RECORD＋推推桿錄 automation：播放中寫在播放頭那一格、停止時鎖在 step 游標（§9.4）。近似：Studio 的 pattern 文字沒有 automation 欄位，改存在瀏覽器 localStorage、以 pattern 名稱為 key（未存檔的草稿共用一組），不在 pattern 文字裡、不送實機；回放以 step 為單位、保持到下一點 |
| 3.1 | ERASE 單按 | 🔀 | — | P2 | done | p2-rules.test.ts「3.1 a plain ERASE click…」; panel-p2.test.tsx「3.1: plain ERASE…」; beat.test.tsx「activates TIMING, ERASE…」 | 單按不再切 Grid 畫筆（畫筆在 StepGrid 調色盤仍可用），螢幕提示要按住；arm 狀態下單按＝RECORD→ERASE→+ 的中間一步 |
| 3.2 | 播放中按住 ERASE＋Pad | ❌ | 是 | P2 | done | p2-rules.test.ts「3.2 / A10…」; pattern-ops.test.ts「clearStep…」 | 可同時按多個 Pad；放開 Pad 或 ERASE 即停。Pad 不發聲。即時清除同 2.10 由輪詢執行 |
| 3.3 | 停止時按住 ERASE＋Pad 至 TRK 閃 | ❌ | 是 | P2 | done | p2-rules.test.ts「3.3 …」2 項; panel-p2.test.tsx「3.3: hold ERASE + pad…」 | 按住約 1 秒（推定）清該 Pad 在此 pattern 的全部音符，螢幕 TRK。七段字型沒有 T／K，字樣完整寫在狀態列 |
| 3.4 | 按住 ERASE＋GROUP 至 PTN 閃 | ❌ | 是 | P2 | done | p2-rules.test.ts「3.4 …」; panel-p2.test.tsx「3.4: hold ERASE + GROUP…」 | 按住約 1 秒（推定）清整個 pattern（保留軌與長度），螢幕 PTN；不切組 |
| 3.5 | 按住 ERASE＋MAIN 兩秒 | ❌ | 只能近似 | P5 | approx | p5-rules.test.ts「3.5 hold ERASE + MAIN 2 s…」; panel-p5.test.tsx「3.5 sticky ERASE + MAIN…」 | 按住 ERASE＋MAIN 2 秒：有多個 scene 時刪除目前 scene（DEL），只剩一個時清空它（CLR）。近似：scene＝Song 頁段落，只改 Studio 本機的編曲；提前放開取消 |
| 3.6 | 按住 ERASE＋SOUND 至 SND 閃 | ❌ | 只能近似（模擬器沒有機內 sample 庫；不應對實機執行） | P2／P8c | approx | p2-rules.test.ts「3.6 hold ERASE + SOUND until SND…」; panel-redline.test.tsx「3.6 ERASE + SOUND…」 | P8c 改：按住 ERASE＋SOUND，螢幕 Snd，按滿約 1 秒（推定，同 TRK）＝清掉選取 Pad（最後按的 Pad）的本機樣本：面板錄音／chop 的本機 buffer 與 SOUND 模式在本機選的聲音，Pad 回到音色庫聲音。近似：只動這個瀏覽器的 Pad 樣本，不刪實機上任何東西、不刪檔案；Snd 不閃（7 段顯示只常亮） |
| 3.7 | 停止時按住 ERASE＋FADER（約 2 秒） | ❌ | 是（前提是有 automation） | P4 | done | p4-rules.test.ts「3.7 …」; panel-p4.test.tsx「3.7 …」 | 停止時按住 ERASE＋FADER 2 秒（兩鍵順序皆可）清除目前群組在此 pattern 的全部 automation，螢幕 FDR 再 DEL（DEL 出現的時間 0.7 秒為推定） |
| 3.8 | 播放中按住 ERASE＋FADER | ❌ | 同上 | P4 | done | p4-rules.test.ts「3.8 …」; panel-p4.test.tsx「3.8 …」 | 播放中按住 ERASE＋FADER：播放頭經過的推桿動作被刪掉；放開後推桿回到按下組合當時的位置（§9.6） |
| 3.9 | ERASE＋FADER＋Pad | ❌ | 同上 | P4 | done | p4-rules.test.ts「3.9 …」; panel-p4.test.tsx「3.9 …」 | ERASE＋FADER＋Pad 只清該 Pad 對應參數；停止時立即清（不必等 2 秒，推定），播放中改成只即時刪該參數 |
| 3.10 | SHIFT＋ERASE | 🔀 | 只能近似（可做選單樹，但設定對象是實機） | P2 | approx | p2-rules.test.ts「3.10 SHIFT + ERASE…」; p8-system.test.ts | P8c 改：進面板內的本機 SYSTEM 選單（螢幕 SYS），不再切到 Studio 設定頁。代碼輸入、−／+、ENTER、SHIFT＋ENTER 見 1.3。近似：設定對象是實機，值只記在面板，不套用、不送實機 |
| 4.1 | SHIFT＋A | ❌ | 是 | P2 | approx | p2-rules.test.ts「4.1 SHIFT + A…」; panel-p2.test.tsx「4.1 + 4.2…」; pattern-ops.test.ts「…emptyPattern…」 | 近似：Studio 面板只編一個 pattern，SHIFT＋A 把它換成同軌、同速度的空白 1 小節 pattern（可 undo），游標回 1.1.1 |
| 4.2 | SHIFT＋B | ❌ | 是（ES 是否已有 undo 堆疊**未驗證**） | P2 | approx | p2-rules.test.ts「4.2 SHIFT + B…」; panel-p2.test.tsx「4.1 + 4.2…」 | 接編輯器既有 undo 堆疊（history，上限 60）。近似：螢幕沒有雨傘圖示，改在狀態列顯示；沒東西可 undo 時顯示提示 |
| 4.3 | SHIFT＋C | ❌ | 是 | P2 | done | p2-rules.test.ts「4.3 SHIFT + C once…」; panel-p2.test.tsx「4.3 + 4.4…」; pattern-ops.test.ts「copy / paste…」 | 一次＝游標所在小節，1.5 秒內（推定）再按＝整個 pattern |
| 4.4 | SHIFT＋D | ❌ | 是 | P2 | done | p2-rules.test.ts「4.4 …」; panel-p2.test.tsx「4.3 + 4.4…」 | 小節貼到游標所在小節；pattern 貼整個；剪貼簿是面板內的，不跨 session |
| 4.5 | SOUND 模式下 SHIFT＋C／D | ❌ | 是 | P5 | done | p5-rules.test.ts「4.5 …」三則; p2-rules.test.ts「4.5 SOUND mode SHIFT + C copies the pad sound…」 | SOUND／sound edit 模式 SHIFT＋C＝複製目前 Pad 的聲音（編號＋sound edit 值），1.5 秒內再按一次＝整組 12 個 Pad；SHIFT＋D＝貼到目前 Pad／目前組。只改本機聲音，接實機時狀態列註明實機 kit 不變 |
| 4.6 | 按住 Pad＋SHIFT＋C／D | ❌ | 是 | P2 | done | p2-rules.test.ts「4.6 …」2 項 | 按住 Pad＋SHIFT＋C／D＝只複製／貼上該 Pad 的音符。鍵盤可真正按住；滑鼠：點 SHIFT 鎖定→按住 Pad→點 C（鎖定被 Pad 消耗但仍算數） |
| 4.7 | SHIFT＋−／+（MAIN） | ❌ | 是 | P2 | done | p2-rules.test.ts「4.7 SHIFT + −/+…」「A18 …」 | 推定讀法：SHIFT＋−／+ 一次移一小節（保留小節內位置，到頭停在 1.1.1）；按住會連續移動，所以「按住 SHIFT＋− 直到 1.1.1」照字面可用（稽核第三節 #12） |
| 4.8 | SHIFT＋Pad＋−／+ | ❌ | 只能近似（Studio pattern 是格線文字，沒有 tick 級位置） | P2 | approx | p2-rules.test.ts「4.8 …」; pattern-ops.test.ts「nudgeHit…」 | 近似：一次移一整格（Studio 沒有 tick），對象是 step 游標所在格的該 Pad 音符；目標格已有音符時不移動。需按住 Pad 再按 −／+：鍵盤可做，滑鼠一次只能按住一個 |
| 4.9 | SHIFT＋轉 X（選定 step） | ❌ | 只能近似（Studio 只有 `x`／`X`／`o` 三級） | P2 | approx | p2-rules.test.ts「4.9 …」; pattern-ops.test.ts「setStepVelocity…」 | SHIFT＋轉 X（停止、MAIN）＝游標所在格所有音符的力度。近似：Studio 只存 9 級（1–9），不是 0–127 |
| 4.10 | SHIFT＋轉 Y（選定 step） | ❌ | 只能近似 | P2 | approx | p2-rules.test.ts「4.10 …」; pattern-ops.test.ts「setStepVelocity / setStepLength…」 | SHIFT＋轉 Y＝音符長度，以格為單位 1 格–1 小節（近似：不是 tick），遇到下一個音符即停 |
| 4.11 | SHIFT＋PLAY | ❌ | 是 | P2 | approx | p2-rules.test.ts「4.11 SHIFT + PLAY…」 | 從頭播放（播放中＝重新開始）。近似：面板沒有 song mode，作用在目前 pattern |
| 5.1 | SOUND 單按 | 🔀 | 是（面板內選音需要 sample 清單） | P5 | done | p5-rules.test.ts「5.1 …」; panel-p5.test.tsx「5.1 / 5.2 / A4 …」 | SOUND 單按＝面板進 SOUND 模式，螢幕顯示目前 Pad 的聲音編號（不再跳 Sounds 頁；Sounds 頁仍在上方導覽列） |
| 5.2 | SOUND 模式：選 GROUP → Pad → −／+ | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.2 …」兩則; panel-p5.test.tsx「5.1 / 5.2 / A4 …」 | SOUND 模式：選 GROUP→Pad（本機試聽）→−／+ 換該 Pad 的聲音。近似：聲音來自 Studio 樣本庫（222 個 CC0），依手冊分類編號（kick 1–、snare 100–、hat 200–、perc／tom 300–、bass 400–、melodic 500–、FX 600– 推定）；只改瀏覽器音源的 Pad 樣本（`setPadSample`），接實機時不上傳、不指派，狀態列說明實機 kit 不變 |
| 5.3 | 按住 SOUND＋數字 Pad | ❌ | 是 | P5 | done | p5-rules.test.ts「5.3 …」; panel-p5.test.tsx「5.3 sticky SOUND + number pads…」 | 按住 SOUND＋數字 Pad 輸入三位數編號，放開 SOUND（或 ENTER）提交；沒有的編號顯示 Err |
| 5.4 | SOUND 模式 SHIFT＋−／+ | ❌ | 是 | P5 | done | p5-rules.test.ts「5.4 …」; sound-bank 測試「numbers the catalog…」 | SHIFT＋−／+＝跳 10 號，落在該方向最近的既有編號 |
| 5.5 | SOUND 模式按住 Pad | ❌ | 是 | P5 | done | p5-rules.test.ts「5.5 …」 | SOUND 模式按住 Pad 450 ms（推定）＝螢幕顯示名稱前三字、狀態列顯示全名 |
| 5.6 | SOUND 模式 X／Y | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.6 …」 | X＝AMP 0–100、Y＝PTC ±12 半音（範圍推定），作用在本機瀏覽器音源該 Pad 的聲音（試聽與本機播放） |
| 5.7 | SHIFT＋SOUND | 🔀 | 是 | P5 | done | p5-rules.test.ts「5.7 …」; panel-p5.test.tsx「5.7 / 5.14 …」 | SHIFT＋SOUND＝sound edit，−／+ 循環 6 頁（螢幕 Snd／trI／EnV／tIM／MId／MUt 推定）；編輯對象＝最後按的 Pad；頁內按 Pad＝換編輯對象並試聽 |
| 5.8 | Sound edit：sound 頁 | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.8 …」兩則 | X＝play mode（oneshot／key／legato），接到 `PanelContext.playModeOf`（KEYS 琶音照它決定）；本機音源：oneshot／legato 同 Pad 單音（legato 從上一個音的位置續播，近似），key＝複音。Y＝pan ±50（推定） |
| 5.9 | Sound edit：trim 頁 | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.9 …」; browser-synth.test.ts「SOUND / sound edit (P5)…」 | X＝起點 0–99%、Y＝長度 1–100%，只影響本機播放。手冊的「trim 頁按住 SHIFT＋SOUND＝裁切檔案、不可復原」近似為：把 trim 點存在這個瀏覽器（螢幕 CrP），不碰任何樣本檔、不碰實機 |
| 5.10 | Sound edit：envelope 頁 | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.10 …」 | X＝attack 0–100（0–1 秒）、Y＝release 0–100（100＝整段，較小＝提早淡出），範圍推定 |
| 5.11 | Sound edit：time 頁 | ❌ | 只能近似（time-stretch 演算法與實機不會相同） | P5 | approx | p5-rules.test.ts「5.11 …」; browser-synth.test.ts「SOUND / sound edit (P5)…」 | X＝off／BPM／BAR／reverse；Y＝樣本 BPM（40–240）或小節數（1–16）。近似：用播放速度伸縮（音高跟著變，與實機 time-stretch 不同）；reverse＝反轉 buffer |
| 5.12 | Sound edit：midi 頁 | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.12 …」 | X＝MIDI channel 1–16（只記錄：Studio 不送 MIDI，紅線）、Y＝root note（60＝C3 推定）；KEYS 依 root note 調整音高 |
| 5.13 | Sound edit：mute group 頁 | ❌ | 是 | P5 | done | p5-rules.test.ts「5.13 …」; browser-synth.test.ts「SOUND / sound edit (P5)…」 | mute group 頁按 Pad＝加入／移出該組（A–D 各一個 mute group，推定），本機播放時同組只發最後按的聲音；螢幕 In／oUt，狀態列列出成員（Pad 閃爍未做） |
| 5.14 | 按住 SHIFT＋SOUND 兩秒 | ❌ | 是 | P5 | approx | p5-rules.test.ts「5.14 …」; panel-p5.test.tsx「5.7 / 5.14 …」 | 按住 SHIFT＋SOUND 2 秒＝存檔（SAV）。近似：存在這個瀏覽器（localStorage），下次開啟會套回本機音源；不寫入實機 |
| 6.1 | MAIN 單按 | ⚠️（Studio 沒有要離開的模式） | 是 | P5 | done | panel-machine.test.ts「MAIN returns to main mode…」; p5-rules.test.ts「6.9 …」「7.9 …」 | 從 TEMPO／TIMING／SOUND／sound edit／song editor／拍號回 MAIN；LOOP 中按 MAIN＝下一小節離開 loop。P6：MAIN 也離開 FX／output／sidechain／sample／CHOP（hands-free 錄音不因此中斷，按 SAMPLE 停） |
| 6.2 | MAIN 模式 X／Y | 🔀 | 只能近似（輸入增益需音訊輸入） | P5 | approx | panel-machine.test.ts「MAIN X = input gain…」; panel-hold.test.tsx「MAIN −/+ no longer…」 | X＝輸入增益、Y＝FX send，只顯示數值，旋鈕標示「近似」。P8c 查證：手冊 §11.8 這個 send 是 live input 進 FX 的量，跟 FX 模式推桿的 group send 不是同一個參數，所以不接；狀態列改寫成「只顯示，沒有接到聲音（Studio 沒有 live input 經過 FX）」 |
| 6.3 | 按住 MAIN＋Pad 1–9 | ❌ | 只能近似（模擬器無 9 個專案；連實機時不應寫入） | P5 | approx | p5-rules.test.ts「6.3 / A17 …」; panel-p5.test.tsx「6.3 / A17 …」 | 按住 MAIN＋單一 Pad 1–9 再放開 MAIN＝切換「本機專案暫存格」：目前 pattern 草稿存進原格，載入目標格（沒用過＝空 pattern）。近似：Studio 沒有 9 個專案；絕不切換實機專案，接實機時狀態列說明。與「按住 MAIN＋數字＝scene」共用 Pad：一位數＝專案、兩位數＝scene（推定） |
| 6.4 | 按住 MAIN＋−／+ 或數字 | ❌ | 只能近似（需 scene 資料模型） | P5 | approx | p5-rules.test.ts「6.4 …」 | 按住 MAIN＋−／+ 或兩位數（01–99）選 scene。近似：scene＝Song 頁的段落（第 N 段），選到時把該段第一個 pattern 載入編輯器；沒有段落時顯示提示 |
| 6.5 | 按住 GROUP＋−／+ 或數字 | ❌ | 是 | P2 | approx | p2-rules.test.ts「P2 hold GROUP + −/+ / digits」; panel-p2.test.tsx「hold group B and click + twice…」 | （應 orchestrator 要求由 P2 做）近似：Studio 沒有每組各自的 pattern，四組共用 Beat 頁的已存 pattern 清單；按住 GROUP＋−／+ 依序載入、＋數字 Pad 輸入編號（放開 GROUP 或 ENTER 載入），只改編輯器、不碰實機。同時按多組未實作 |
| 6.6 | 按住 GROUP＋推推桿 | ❌ | 是 | P4 | done | p4-rules.test.ts「6.6 …」; panel-p4.test.tsx「6.6 …」 | 按住 GROUP＋推推桿＝該組專案音量（可多組一起），乘在 LEVEL 上；按著 RECORD 也不會錄成 automation。滑鼠：長按 GROUP 鎖住（近似） |
| 6.7 | SHIFT＋MAIN（commit） | 🔀（存檔不等於複製 scene） | 只能近似（需 scene 模型） | P5 | approx | p5-rules.test.ts「6.7 …」; panel-p5.test.tsx「6.7 …」 | SHIFT＋MAIN＝commit：照舊存 pattern，並把目前 scene（Song 段落）複製成下一個；還沒有段落時用目前 pattern 建第一個。教學模式下不存 pattern（P8c，比照舊路徑）。近似：scene 模型＝Song 頁段落 |
| 6.8 | 按住 MAIN＋ENTER | ❌ | 只能近似 | P5 | approx | p5-rules.test.ts「6.8 …」; panel-p5.test.tsx「6.8 / 6.9 …」 | 按住 MAIN＋ENTER（沒輸入數字時）＝song list editor，螢幕顯示位置；MAIN 離開（推定）。近似：song list＝Song 頁段落順序 |
| 6.9 | Song editor：−／+、SHIFT＋A、SHIFT＋−／+、SHIFT＋C、SHIFT＋D | ❌ | 只能近似 | P5 | approx | p5-rules.test.ts「6.9 …」; panel-p5.test.tsx「6.8 / 6.9 …」 | −／+ 移動位置（並載入該段）；SHIFT＋A 在後面新增（用目前 pattern）；SHIFT＋−／+ 換這個位置的 scene（近似：在已存的 pattern 間切換該段的第一層）；SHIFT＋C 剪下到剪貼簿；SHIFT＋D 在位置插入剪貼簿（空則插入目前 pattern）。PLAY 從位置播放未做（Song 頁可播整首） |
| 6.10 | MAIN＋TEMPO | ❌ | 是（Studio pattern 是否支援非 4/4 **未驗證**） | P5 | approx | p5-rules.test.ts「6.10 …」 | MAIN＋TEMPO＝拍號模式（螢幕 4.4），X＝每小節拍數 1–16、Y＝拍子單位 2／4／8／16（範圍推定）。已核對：`@ep133/core/model` 的 BEATS_PER_BAR 固定 4，pattern 不支援非 4/4 → 近似：每個 scene 記錄數值，播放仍是 4/4 |
| 7.1 | TEMPO 單按 | 🔀 | 是 | P1 | done | panel-machine.test.ts「TEMPO press enters tempo mode…」; beat.test.tsx 第一個 it | 不再切 loop；螢幕圖示切到 tempo |
| 7.2 | 連點 TEMPO | ❌ | 是 | P1 | done | panel-machine.test.ts「tapping TEMPO sets BPM…」「taps further apart…」 | 進入 TEMPO 後 2 秒內連點＝tap tempo，取最近 4 個間隔平均；存入時夾到 40–240 整數（Studio pattern 限制）。2 秒窗口為推定，待實機核對 |
| 7.3 | TEMPO 模式 X | ⚠️（範圍不同、不需先進 TEMPO） | 是 | P1 | done | panel-machine.test.ts「TEMPO mode: −/+ = BPM ±1, X = BPM in 60–180…」 | 旋鈕 60–180；目前 BPM 在範圍外時，抓住旋鈕會從範圍端點開始 |
| 7.4 | TEMPO 模式 Y | ❌ | 是 | P1 | approx | panel-machine.test.ts「TEMPO mode…Y = metronome」 | Y＝count-in 節拍器音量（P2 起 count-in 用瀏覽器音源點擊，音量吃這個值）。近似：錄音中沒有節拍器；範圍 0–100 推定。P8c 更新狀態列字樣（原本寫「尚無節拍器」） |
| 7.5 | 按住 TEMPO＋數字 Pad | ❌ | 是 | P1 | approx | panel-machine.test.ts「hold TEMPO + number pads…」「typed BPM accepts a decimal…」; panel-hold.test.tsx「keyboard-held fn key + pads」「mouse holds TEMPO…」 | 接受 40–399、可輸入一個小數點；但 Studio pattern 只存 40–240 整數，所以會四捨五入並夾到範圍內，畫面顯示「近似」與實際存入值；超出 40–399 顯示 Err |
| 7.6 | 按住 SAMPLE＋TEMPO | ❌ | 只能近似（需瀏覽器收音＋節拍偵測） | P6 | approx | p6-rules.test.ts「7.6 …」; panel-sampler.test.ts「7.6 …」; panel-p6.test.tsx「7.6 …」 | 按住 SAMPLE＋TEMPO 期間用瀏覽器麥克風收音，放開任一鍵時以起音包絡自相關估 BPM（60–180）並設成 pattern 速度、螢幕顯示。近似：只有麥克風（無 line-in），估算法與實機不同；收不到明確拍子顯示 `---`；存回 pattern 時限 40–240 |
| 7.7 | SHIFT＋TEMPO | 🔀 | 只能近似 | P5 | approx | panel-machine.test.ts「SHIFT + TEMPO captures a loop…」; p5-rules.test.ts「7.7 …」; panel-p5.test.tsx「7.7 / 7.9 …」; beat.test.tsx 第一個 it | （P1 原為切換循環，P5 改）SHIFT＋TEMPO＝擷取 loop：TEMPO 按住多久＝loop 長度（以 step 計，起點＝播放頭或游標），進 LOOP 模式並開啟 pattern 循環。近似：實機擷取音訊；Studio 仍播整個 pattern，loop 區段只顯示在面板 |
| 7.8 | LOOP 中 X／Y | ❌ | 只能近似 | P5 | approx | p5-rules.test.ts「7.8 …」 | LOOP 中 X＝滑動 loop 起點、Y＝loop 長度（以 step 計，旋鈕標近似）。近似：只改面板上的 loop 區段，不截短 Studio 的播放 |
| 7.9 | LOOP 中按 TEMPO／MAIN | ⚠️ | 是 | P5 | done | p5-rules.test.ts「7.9 …」; panel-p5.test.tsx「7.7 / 7.9 …」 | LOOP 中 TEMPO＝立刻離開；MAIN＝播放中於下一小節離開（依 BPM 與播放頭計時），停止時立刻離開 |
| 8.1 | TIMING 單按 | 🔀 | 是 | P1 | done | panel-machine.test.ts「TIMING press enters timing mode…」; panel-hold.test.tsx「MAIN −/+ no longer…」 | 不再循環 grid；螢幕顯示目前格值（`16`、`16t`…代碼為推定，待實機核對） |
| 8.2 | TIMING 模式 X | 🔀 | 是 | P1 | done | panel-machine.test.ts「TIMING X picks one of the 8…」; beat.test.tsx「activates TIMING…」 | X 旋鈕在 8 個 `GRID_CYCLE` 值間切換 |
| 8.3 | TIMING 模式 Y | ⚠️ | 是 | P1 | approx | panel-machine.test.ts「TIMING Y sets swing…」 | Y＝swing 50–75（範圍推定）。格值不是 1/8、1/16 時畫面註明「只在 1/8 與 1/16 生效」，但值仍寫入 pattern；播放引擎在其他格值是否套用 swing 未驗證 |
| 8.4 | TIMING 模式 −／+ | ❌ | 只能近似（free time 需 tick 級資料） | P1 | approx | panel-machine.test.ts「TIMING −/+ = quantize / free time」 | −＝quantize（螢幕 `LoC`）、+＝free time（`FrE`），只記狀態並顯示；Studio 錄音仍對齊格線（沒有 tick 級資料）。螢幕代碼推定，待實機核對 |
| 8.5 | 按住 TIMING＋Pad | ❌ | 是 | P3 | done | p3-rules.test.ts「8.5 hold TIMING + pad…」「8.5 while recording…」「8.5 a lost release…」; panel-p3.test.tsx「8.5 …」 | 按住 TIMING＋Pad＝依 TIMING 音符間隔（P1 的 X）與目前 BPM 連打；放開 Pad 或 TIMING 就停（放開 TIMING 也停是推定）。錄音中連打會寫到播放頭，只寫目前顯示的 group（whats-new）。間隔由瀏覽器計時，沒有對齊播放頭。P8c：連打一律走本機瀏覽器音源（`auditionPadLocal`），接實機時也不送 `audition`（panel-redline.test.tsx「8.5 …」） |
| 8.6 | TIMING → 按住 SHIFT＋Pad | ❌ | 是 | P3 | done | p3-rules.test.ts「8.6 TIMING → SHIFT + pad latches…」; panel-p3.test.tsx「8.6 …」 | TIMING → 按住 SHIFT（或滑鼠點 SHIFT 鎖定）＋Pad＝鎖住 note repeat；同一組合再按同一個 Pad 解除。P8c 改：離開 TIMING 模式、或換到別的 group 時，下一拍停止（推定，待實機核對：手冊只寫同組合解除）；視窗失焦或面板卸載立刻停止。一律走本機瀏覽器音源，接實機時不送任何 `audition`（panel-redline.test.tsx「8.6 …」×3）。螢幕 `rPt`／`oFF` 為推定 |
| 8.7 | KEYS 模式中按住 TIMING＋多個 Pad | ❌ | 是（前提：KEYS、note repeat、play mode 都先做） | P3 | approx | p3-rules.test.ts「8.7 KEYS mode + hold TIMING…」「8.7 arpeggio only for oneshot / legato…」 | KEYS 模式按住 TIMING＋多個 Pad＝依按下順序琶音，每個間隔一個音。只有 oneshot／legato 的聲音琶音；play mode 取自 sound edit（P5，`PanelContext.playModeOf`），key 模式的聲音改成同時連打。P8c 拿掉狀態列「還沒有 play mode」的過時字樣。螢幕 `ArP` 為推定 |
| 8.8 | SHIFT＋TIMING | ❌ | 是 | P2 | done | p2-rules.test.ts「8.8 SHIFT + TIMING…」 | 進 timing correct 模式（螢幕 COr，推定）；MAIN 或 TIMING 離開 |
| 8.9 | Timing correct：停止時按 Pad | ❌ | 只能近似（Studio 資料本來就在格線上） | P2 | approx | p2-rules.test.ts「8.9 / 8.10 …」 | 近似：Studio 音符本來就在格線上，量化不會移動任何東西，只發聲並在螢幕說明 |
| 8.10 | Timing correct：播放中按住 Pad | ❌ | 只能近似 | P2 | approx | p2-rules.test.ts「8.9 / 8.10 …」 | 同 8.9 |
| 8.11 | Timing correct：按住 Pad＋−／+ | ❌ | 只能近似（可做成整軌移一格） | P2 | approx | p2-rules.test.ts「8.11 …」; pattern-ops.test.ts「shiftTrack…」 | 近似：整軌循環移一格（手冊 whats-new 是一個 tick） |
| 9.1 | 選一個 Pad 再按 KEYS | ❌ | 是（試聽引擎需支援變調播放） | P3 | done | p3-rules.test.ts「9.1 …」兩則; panel-p3.test.tsx「9.1 …」; browser-synth.test.ts「KEYS mode (9.1)…」 | 先按一個 Pad（最後按的那個，可跨 group）再按 KEYS → 12 個 Pad 用該聲音、不同音高發聲（瀏覽器本機音源：sample 改 playbackRate、合成音改頻率；不送實機，接實機時也一樣）；再按 KEYS 離開（推定）。Pad 上的字改成實際音名＋該聲音名稱。推定：排列順序同 `padToNote`（`.` `0` ENTER `1`…`9`），chromatic 時一格一個半音；聲音原音高＝C3（與教學「C3–B3」一致）；還沒按過 Pad 時用目前 group 的 `.` |
| 9.2 | 按住 KEYS＋−／+ | ❌ | 是 | P3 | done | p3-rules.test.ts「9.2 …」; panel-p3.test.tsx「9.2 / 9.3 …」 | 按住 KEYS＋−／+＝八度 1–5（範圍推定，預設 3）；超過 B5 的音往下折一個八度，所以頂端的 Pad 會重複同一個八度（§9.3）。螢幕 `o 4` 為推定 |
| 9.3 | 按住 KEYS＋Pad | ❌ | 是 | P3 | done | p3-rules.test.ts「9.3 …」; panel-p3.test.tsx「9.2 / 9.3 …」 | 按住 KEYS＋Pad＝移調：該 Pad 在排列中的位置（C…B）成為根音，Pad 不發聲。推定：與 KEYS＋X 的「調」共用同一個值 |
| 9.4 | 按住 KEYS＋轉 X | ❌ | 是 | P3 | done | p3-rules.test.ts「9.4 …」 | 按住 KEYS＋X＝12 個調（C…B）。螢幕第一位是音名、點＝升記號，七段字型沒有 G 所以用 `6`（推定）；狀態列寫完整音名。近似：調與音階只在這次 Studio 工作階段保留（Studio 沒有專案層欄位；手冊是每個專案各存） |
| 9.5 | 按住 KEYS＋轉 Y | ❌ | 是（完整音階清單手冊未列 → 清單內容**未驗證**） | P3 | done | p3-rules.test.ts「9.5 …」 | 按住 KEYS＋Y＝13 種音階：CHR、MAJ、MIN、DOR、PHR、LYD、MIX、LOC、P.MA、P.MI、BLU、H.MI、M.MI。手冊只列出 BLU／H.MI／M.MI，其餘清單與順序為推定，待實機核對。預設 CHR（§9.3 寫 chromatically）；選其他音階時 Pad 依序走音階音（§12.2）。螢幕 `S.01`… 為推定，狀態列寫代碼 |
| 9.6 | KEYS 模式下錄音／擦除 | ❌ | 只能近似（pattern 文字格式是否能表達單軌多音高**未驗證**） | P3 | approx | p3-rules.test.ts「9.6 …」; panel-p3.test.tsx「9.6 …」 | 已查證：koii-notation 只允許 `chN` 音軌帶 `notes` 行，Pad 音軌不能逐下記音高。近似：KEYS 模式 RECORD＋Pad（arm、錄音中或按住 RECORD）把節奏寫到該聲音的 Pad 音軌，音高不存；ERASE＋Pad 停止時按住到 TRK、播放中邊播邊擦，清掉該聲音全部音符（不分音高）。畫面註明「近似」 |
| 9.7 | KEYS 模式接 MIDI 鍵盤 | ❌ | 是（Web MIDI） | P3 | approx | midi-keyboard.test.ts「a note-on in KEYS mode…」「listens without SysEx…」 | KEYS 模式開著時用 Web MIDI 監聽外接鍵盤（只收不送、不開 SysEx、跳過 EP-133 自己的埠（P8c 起與 transport 同一條規則，含 `teenage` 字樣）、用 addEventListener 不搶既有監聽），note-on 用 KEYS 聲音本機發聲。推定：鍵盤音 N＝聲音移 N−C3 個半音，不套調與音階。近似：鍵盤彈的音不會錄進 pattern；未接實體鍵盤驗證 |
| 10.1 | 按住 FADER＋Pad | 🔀 | 是 | P4 | done | p4-rules.test.ts「10.1 …」; panel-p4.test.tsx「item 0: sticky FADER + pad …」; beat.test.tsx | 按住 FADER＋Pad 選參數，每組各自記住；Pad 不發聲。單點 FADER 只顯示目前參數，不再循環切換 |
| 10.2 | 12 個參數名稱與 Pad 位置 | 未驗證 | — | P4 | approx | p4-rules.test.ts「10.2 …」 | 名稱／Pad 位置／三字代碼沿用 `FADER_PARAMS`（EP-40 影片旁證），推定，待實機核對；測試確保 machine 與面板圖例同步 |
| 10.3 | 按住 FADER（看 automation） | ❌ | 是（前提是有 automation） | P4 | done | p4-rules.test.ts「10.3 …」; panel-p4.test.tsx「2.13 / A12 / 10.3 …」 | 按住 FADER 時，有 automation 的參數 Pad 會閃（animate-pulse），螢幕狀態列列出名稱 |
| 10.4 | 推桿改變參數 | ❌ | 是（level、pan、pitch、LPF/HPF 可用 Web Audio；其餘只能近似） | P4 | approx | p4-rules.test.ts「10.4 …」; panel-p4.test.tsx「10.4: hold FADER + pad 4 …」; browser-synth.test.ts | Web Audio 真的作用：LEVEL、PITCH（±12 半音）、PAN、LPF、HPF。近似（套在瀏覽器音源，不等於實機）：ATK（起音斜坡）、REL（衰減長度倍率）、TUNE（±1 半音）、VEL（力度倍率）。只記錄與顯示：TIME、MOD。→FX＝該組送進瀏覽器 FX 的量（P6 起有聲音，近似）。數值曲線為推定 |
| 10.5 | SHIFT＋FADER | ❌ | 是 | P4 | done | p4-rules.test.ts「10.5 …」 | SHIFT＋FADER＝把目前參數推回預設位置（RES），再按一次復原（SET）；播放中不作用。各參數預設位置為推定 |
| 10.6 | 按住 SHIFT＋推推桿 | ⚠️ | 是 | P4 | done | p4-rules.test.ts「10.6 …」; panel-p4.test.tsx「10.6 …」 | 按住（或鎖定）面板 SHIFT 再拖推桿＝三分之一速度微調；電腦 Shift 也可 |
| 10.7 | FX 模式下推推桿 | ❌ | 是 | P4 | approx | p4-rules.test.ts「10.7 …」 | FX 模式下推桿＝該組 FX send（與 →FX 參數同一個值，推定）；P6 起真的送進瀏覽器 FX（`BrowserSynth.setFxSend`，含 automation 回放；panel-p6.test.tsx「FX send …」）。P8c 狀態列改成「這組送進瀏覽器 FX 的量（近似）」 |
| 11.1 | 播放中按 FX | ❌ | 是 | P6 | done | p6-rules.test.ts「11.1 …」; panel-p6.test.tsx「11.1 / 11.2 / A13 …」 | 按 FX 進 FX 模式（FX 燈號亮、推桿＝該組 →FX send、MAIN 離開）。不再只切 `fxActive` 圖示。推定：停止時也能進（手冊只寫 while playing） |
| 11.2 | FX 模式 −／+ | ❌ | 是 | P6 | done | p6-rules.test.ts「11.2 …」; fx-engine.test.ts「11.2 …」 | −／+ 在 delay→reverb→distortion→chorus→filter→compressor 間循環，同一時間只有一個主效果（§11「each group can send to one master FX」）；螢幕字樣 dLY／rEV／dST／CHO／FLT／CMP 為推定 |
| 11.3 | FX 模式 X／Y | ❌ | 只能近似（Web Audio 做得出六種效果，音色不會等同實機） | P6 | approx | p6-rules.test.ts「11.3 …」; fx-engine.test.ts「11.3 …」 | X／Y＝手冊 §11.1–11.6 的兩個參數：delay 長度／回授、reverb 長度／音色、distortion 推力／音色、chorus 速率／回授、filter 截止（左切高、右切低）／共振、compressor 推力／速度；每個效果各自記住數值。近似：Web Audio 節點（DelayNode、ConvolverNode 雜訊脈衝、WaveShaper、調變 delay、Biquad、DynamicsCompressor），音色與實機不同；數值曲線推定；效果只作用在 Studio 瀏覽器音源，各組依 →FX send 送入 |
| 11.4 | 按住 FX＋Pad | ❌ | 只能近似（12 個 punch-in 各是什麼效果，手冊文字未列 → **未驗證**；滑鼠無壓力） | P6 | approx | p6-rules.test.ts「11.4 …」; fx-engine.test.ts「11.4 …」; panel-p6.test.tsx「11.4 / A14 …」 | 按住 FX＋Pad＝該 Pad 的 punch-in 效果，放開 Pad（或 FX）即停，可多個疊加（依 Pad 順序串接在總輸出上）。12 個對應：1＝beat repeat 1/2 拍（whats-new 有載 FX+1）；其餘為推定：2／3 beat repeat 1/4、1/8 拍、4 LPF、5 HPF、6 BPF、7 tape stop（whats-new 只說有 tape stop，不知道在哪顆）、8 crush、9 gate、0 echo、. kill、ENTER drive。壓力＝Pad 力度（筆壓、Shift／Alt 加重），滑鼠沒有壓力 |
| 11.5 | 播放中按住 FX＋GROUP | ❌ | 是 | P6 | done | p6-rules.test.ts「11.5 …」; fx-engine.test.ts「BrowserSynth: FX send…」; panel-p6.test.tsx「11.5 …」 | 播放中按住 FX＋GROUP＝solo 該組（可多組累加）並選為目前組（whats-new）；放開 FX 解除。推定：solo 只在按住 FX 期間有效；停止時 FX＋GROUP 只選組 |
| 11.6 | SHIFT＋FX | 🔀 | 只能近似 | P6 | approx | p6-rules.test.ts「11.6 …」; panel-p6.test.tsx「11.6 / 11.7 …」 | SHIFT＋FX 進 output 頁：X＝總輸出壓縮推力、Y＝速度（attack／release），作用在瀏覽器音源的 master compressor。不再切換「瀏覽器試聽」（頂列「試聽」鈕仍可切）。近似：Web Audio compressor |
| 11.7 | SHIFT＋FX → + | ❌ | 只能近似 | P6 | approx | p6-rules.test.ts「11.7 …」; fx-engine.test.ts「BrowserSynth: … sidechain」; panel-p6.test.tsx「11.6 / 11.7 …」 | output 頁按 + 進 sidechain（− 回 output，推定）：按住 GROUP＋Pad＝來源聲音、SHIFT＋GROUP＝目的組、X＝壓低長度（50–800 ms 推定）、Y＝形狀（0＝線性回復、100＝先壓住再快速回復，推定）。照手冊用音符觸發：來源 Pad 一發聲就壓低目的組的音量。近似：只作用在瀏覽器音源 |
| 12.1 | SAMPLE 單按 | 🔀 | 只能近似 | P6 | approx | p6-rules.test.ts「12.1 …」; panel-p6.test.tsx「12.1 / 12.2 …」 | 按 SAMPLE 進 sample 模式、SAMPLE 鍵燈號閃爍、螢幕顯示目前來源；不再切到 Sounds 頁。MAIN 離開。近似：取樣只存在本機瀏覽器 |
| 12.2 | Sample 模式按住 Pad | ❌ | 只能近似（瀏覽器麥克風；無 line-in／USB 區分） | P6 | approx | p6-rules.test.ts「12.2 …」; panel-sampler.test.ts「12.2 …」; panel-p6.test.tsx「12.1 / 12.2 …」「12.2 a refused microphone…」 | 按住 Pad 期間用瀏覽器麥克風（getUserMedia，瀏覽器會詢問權限）錄進該 Pad，放開停止，成為這個 Pad 的本機樣本（只在這個瀏覽器的記憶體、重新整理後消失、絕不上傳實機）。短按（< 250 ms，推定）已有樣本的 Pad＝試聽。麥克風被拒或不支援時螢幕顯示清楚訊息。最長 20 秒單聲道（近似：沒有 line-in／USB 區分） |
| 12.3 | Sample 模式 −／+ | ❌ | 只能近似 | P6 | approx | p6-rules.test.ts「12.3 …」; panel-sampler.test.ts「12.3 …」; panel-p6.test.tsx「12.3 / 12.5 …」 | P8c 改：−／+ 依手冊 §10.1 的順序循環 9 種來源：mic（MIC）、line in mono／stereo（in）、resample mono／stereo（RSP）、line in left mono（L.In）、line in right mono（r.In）、usb mono／stereo（USb）；螢幕代碼取手冊括號內的字樣（7 段顯示器寫法推定）。可用：mic＝瀏覽器麥克風、resample mono＝錄 Studio 自己的瀏覽器音源輸出、resample stereo＝同上但近似（瀏覽器錄成單聲道，狀態列標明）。不可能：line in mono／stereo／left／right、usb mono／stereo — 網頁拿不到實機的 line in／USB 音訊輸入、也分不出 line 與 mic；選到時狀態列寫原因，按 Pad 不錄音 |
| 12.4 | Sample 模式 X／Y | ❌ | 只能近似 | P6 | approx | p6-rules.test.ts「12.4 …」; panel-sampler.test.ts「12.4 …」 | X＝輸入音量（50＝原音量，±4 倍，推定）、Y＝門檻（0＝立刻開始；其餘在錄到夠大聲的那一刻才開始，前面的靜音裁掉）。近似：門檻在錄完後裁切，不是即時觸發 |
| 12.5 | SHIFT＋Pad（hands-free） | ❌ | 只能近似 | P6 | approx | p6-rules.test.ts「12.5 …」; panel-p6.test.tsx「12.3 / 12.5 …」 | SHIFT＋Pad＝hands-free：放開 Pad 繼續錄，按 SAMPLE 停止並存成該 Pad 的本機樣本；期間 Pad 照常發聲、可換組（whats-new） |
| 12.6 | hands-free 後按 PLAY／−／+ | ❌ | 只能近似 | P6 | approx | p6-rules.test.ts「12.6 …」 | hands-free 中 −／+ 選 1–16 小節（減到 0＝回到 pattern 長度，推定），按 PLAY 從 pattern 開頭開始播放並重新開始錄，錄滿 pattern 長度或指定小節數後自動停止。近似：計時用 setTimeout（BPM 換算），不是取樣精準對齊；來源用 RSP 時就是 resample |
| 12.7 | SHIFT＋SAMPLE（chop） | ⚠️ | 只能近似 | P6 | approx | p6-rules.test.ts「12.7 …」×4; panel-sampler.test.ts「12.7 …」; panel-p6.test.tsx「12.7 / A15 …」 | SHIFT＋SAMPLE 進 CHOP，來源＝最後按的 Pad 的樣本（本機錄音或 Studio 音色庫已載入的樣本）。按 GROUP＝切片並鋪到那一組（可跨組，whats-new）、−／+＝片數 2–12（預設 12，推定）並重切、按住 GROUP＋−／+＝切換 equal／attack（attack＝找最大的瞬態，近似）、CHOP 模式按 Pad＝live chop（第一下開始放來源樣本，之後每下記一個切點；P8c 起不需要 pattern 播放中，符合手冊 §10.3）。近似：停止時剛用 GROUP 切完，按 Pad＝試聽／選該片給 X／Y 調整（不重切），播放中或尚未切時一律 live chop、選 Pad 後 X／Y＝該片起點／終點（SHIFT 微調）。切片只成為本機 Pad 樣本，不改實機、不改檔案。鋪 Pad 順序 7 8 9／4 5 6／1 2 3／. 0 ENTER 為推定 |

## 二、教學 vs 面板（A：教學承諾、面板做不到）

行為面由對應階段負責；文字與驗證由 P7 收尾。

| # | 行為面階段 | 文字面階段 | 狀態 | 測試 | 備註 |
|---|---|---|---|---|---|
| A1 | P3 | P7 | done | p3-rules.test.ts「9.1 …」; panel-p3.test.tsx「9.1 …」; tutorial-text.test.ts「A1 / A2」「B2」 | 行為面完成：選 Pad 再按 KEYS，12 個 Pad 用該聲音的不同音高發聲，Pad 顯示 C3–B3（預設，推定）；教學文字 P7；P7 文字：BC 9／GD l3／KEYS 卡改成「先按 Pad 再按 KEYS」，排列標推定 |
| A2 | P1 | P7 | done | panel-machine.test.ts / panel-hold.test.tsx; tutorial-text.test.ts「B5」; verify-combo.test.tsx「C2」 | TEMPO 進 tempo 模式、X 調 BPM、MAIN 返回，不再動 loop（行為面完成；教學文字 P7）；P7 文字：TEMPO 卡與 GD 圖示改成 X＝BPM、Y＝節拍器 |
| A3 | P2 | P7 | done | p2-rules.test.ts「2.11 …」; tutorial-text.test.ts「B14」 | 行為面完成：停止時 −／+ 逐格、SHIFT＋−／+ 逐小節，教學文字 P7；P7 文字：BC 7.2 改成停止時 −／+ 逐格、SHIFT＋−／+ 逐小節 |
| A4 | P5 | P7 | done | panel-p5.test.tsx「5.1 / 5.2 / A4 …」; tutorial-text.test.ts（BC 8 全文改寫） | 行為面完成：SOUND 進 SOUND 模式，選 Pad 後 −／+ 換聲音（Studio 樣本庫，kick 在 1–99）；教學文字 P7；P7 文字：BC 8 改成 SOUND 模式選 Pad→−／+，驗證 SHIFT＋SOUND 用 panel_combo |
| A5 | P2 | P7 | done | p2-rules.test.ts「2.6 …」「2.8 …」; panel-p2.test.tsx「2.6 …」; tutorial-text.test.ts「7.2 builtin no longer teaches the LN.x display」 | 行為面完成：RECORD→+／按住 RECORD＋+ 加一小節；螢幕顯示小節數（不是 `LN.2`，那個字樣手冊未載）；P7 文字：教學與 overlay 不再寫 `LN.2`，改成螢幕顯示小節數 |
| A6 | P3 | P7 | done | p3-rules.test.ts「8.5 …」; panel-p3.test.tsx「8.5 …」; verify-combo.test.tsx「TIMING + pad 4 …」 | 行為面完成：按住 TIMING＋Pad 4 會連打，點 TIMING 也不再換格值（P1）；教學驗證（CO:1027 只看點擊）屬 P7／C1；P7 驗證：7.2 step-11／12 step-3 改 panel_combo（按住 TIMING＋Pad 4），滑鼠長按 TIMING |
| A7 | P1 | P7 | done | panel-machine.test.ts / panel-hold.test.tsx; tutorial-text.test.ts「A20」 | TIMING 不再偷換格值，X 選格值（行為面完成）；P7 文字：7.2 改成 TIMING 模式轉 X 選格值，驗證 panel_sequence TIMING→KNOB_X |
| A8 | P1 | P7 | done | panel-machine.test.ts / panel-hold.test.tsx; tutorial-text.test.ts「A20」 | TIMING 不再先換格值，Y 調 swing（行為面完成）；P7 文字：swing＝TIMING 模式轉 Y，只對 1/8、1/16 有效，範圍 50–75 標推定 |
| A9 | P2 | P7 | done | p2-rules.test.ts「8.8 …」; tutorial-text.test.ts | 行為面完成：SHIFT＋TIMING 進 timing correct（量化為近似）；P7 文字：timing combo 寫 SHIFT＋TIMING＝CORRECT |
| A10 | P2 | P7 | done | p2-rules.test.ts「3.2 / A10…」「3.3 …」; panel-p2.test.tsx「3.3 …」; tutorial-text.test.ts「B12」 | 行為面完成：按住 ERASE＋Pad 擦除；單按 ERASE 不再切畫筆；P7 文字：ERASE 卡與 BC 9 改成「按住」ERASE；驗證 9 step-4 改 panel_combo（ERASE＋Pad 1） |
| A11 | P4 | P7 | done | p4-rules.test.ts「10.1 …」「1.11 …」; tutorial-text.test.ts「A11 / A19」 | 行為面完成：按住 FADER＋Pad 選參數、推桿真的改該組聲音；單點 FADER 不再循環。教學文字 P7；P7 文字：GD l5、FADER 卡、圖示改成按住 FADER＋Pad，滑鼠長按 |
| A12 | P4 | P7 | approx | panel-p4.test.tsx「2.13 / A12 / 10.3 …」「A12 / 10.4 …」; verify-combo.test.tsx（11 step-4 RECORD＋FADER_SLIDER） | 行為面：按住 RECORD＋推推桿會寫入 automation 並在播放時回放（近似：存瀏覽器、不在 pattern 文字裡）。手冊是「按住 RECORD」，教學寫「RECORD＋PLAY 推 FADER」，錄音中沒按住 RECORD 推推桿不會錄；教學文字 P7；P7 文字：BC 11 改成「按住 RECORD 推推桿」，驗證拿掉 PLAY |
| A13 | P6 | P7 | done | p6-rules.test.ts「11.1 …」「11.2 …」「11.3 …」; panel-p6.test.tsx「11.1 / 11.2 / A13 …」; tutorial-text.test.ts「B11」「B13」 | 行為面完成：FX 進 FX 模式、−／+ 選 Delay／Reverb…、X／Y 調參數（音色近似）；教學文字與驗證（CO:915 只看點 FX）屬 P7；P7 驗證：11 step-1 改 panel_sequence FX→PLUS |
| A14 | P6 | P7 | approx | p6-rules.test.ts「11.4 …」; panel-p6.test.tsx「11.4 / A14 …」; verify-combo.test.tsx; tutorial-text.test.ts「B13」 | 行為面：按住 FX（滑鼠長按鎖定）＋數字 Pad＝punch-in（只有 FX+1 有出處，其餘推定）；教學驗證 PLAY＋FX（CO:342）屬 P7；P7 驗證：11 step-2 改 panel_combo（按住 FX＋Pad 1，原本是 Pad 5） |
| A15 | P6 | P7 | approx | p6-rules.test.ts「12.7 …」; panel-p6.test.tsx「12.7 / A15 …」; tutorial-text.test.ts（BC 10 全文改寫） | 行為面：SHIFT＋SAMPLE 進 CHOP，按 GROUP 把樣本切開鋪到多個 Pad（本機樣本，近似）；教學文字屬 P7；P7 文字：BC 10 改成瀏覽器麥克風取樣、SHIFT＋SAMPLE→GROUP 切片（本機，近似） |
| A16 | P1 | P7 | done | panel-machine.test.ts / panel-hold.test.tsx; verify-combo.test.tsx「C2」 | 單按 TEMPO 不再切 loop；SHIFT＋TEMPO 切 loop 並消耗鎖定（近似）；P7 文字：LOOP＝SHIFT＋TEMPO 擷取 |
| A17 | P5 | P7 | approx | p5-rules.test.ts「6.3 / A17 …」; panel-p5.test.tsx「6.3 / A17 …」; tutorial-text.test.ts「project 1–5 demos are marked unverified」 | 行為面：按住 MAIN（滑鼠長按鎖定）＋6 再放開＝切到本機空專案暫存格（近似：不切實機專案）；教學文字 P7；P7 文字：出廠 1–5 示範曲標「手冊未載，待實機核對」，專案切換註明本機近似 |
| A18 | P2 | P7 | done | p2-rules.test.ts「A18 hold SHIFT + − until 1.1.1…」; tutorial-text.test.ts「A18」「B14」 | 行為面完成（推定讀法見 4.7） |
| A19 | P4 | P7 | done | p4-rules.test.ts「10.2 …」; tutorial-text.test.ts「A11 / A19」 | 行為面：12 個參數照 Pad 位置選（推定），不是 5 個循環；GD:670 的「點 FADER 循環」文字屬 P7；P7 文字：GD:670「點 FADER 循環」已刪，Pad 對應標推定 |
| A20 | P1 | P7 | done | tutorial-text.test.ts「A20」 | TIMING 卡（zh-TW／en／zh-CN）與 GD 速查改列 8 種：1/1、1/2、1/4、1/8、1/8T、1/16、1/16T、1/32 |
| A21 | P1 | P7 | done | panel-machine.test.ts / panel-hold.test.tsx; verify-combo.test.tsx「panelGestureOf … SHIFT latch」 | 所有組合一律消耗 SHIFT 鎖定（行為面完成；TW:759 文字由 P7 確認）；P7 確認：SHIFT 卡 studio 欄寫「任何組合都會釋放鎖定」 |
| A22 | P4 | P7 | approx | panel-p4.test.tsx「1.10 / A22 …」; tutorial-text.test.ts | 行為面：音量旋鈕真的改 Studio 瀏覽器音源總音量（推定，手冊未記載）；教學文字 P7；P7 文字：VOLUME 卡 studio 欄已是推定說明 |

## 二、B：教學文字與官方不符

| # | 階段 | 狀態 | 測試 | 備註 |
|---|---|---|---|---|
| B1 | P7 | done | tutorial-text.test.ts「B1」 | 14.1、GD 速查、KEYS 卡：KEYS 模式按住 TIMING＋多個 Pad，依按下順序，只對 oneshot／legato |
| B2 | P7 | done | tutorial-text.test.ts「B2」 | KEYS 卡與 GD：先按 Pad 再按 KEYS；按住 KEYS＋−／+ 八度、＋X 換調、＋Y 換音階、＋Pad 移調 |
| B3 | P7 | done | tutorial-text.test.ts「B3」 | 保守寫法：預設半音階或音階內「手冊不明確」，Studio 預設半音階標推定；overlay 9 的 theory note 同步 |
| B4 | P7 | done | tutorial-text.test.ts「B4」 | X 卡改成「依模式」；BPM 範圍寫旋鈕 60–180、輸入 40–399、Studio 存 40–240（X 卡、GD bpmBadge、terms.bpm） |
| B5 | P7 | done | tutorial-text.test.ts「B5」 | TEMPO 卡 body：X＝BPM、Y＝節拍器音量，拍號在 MAIN＋TEMPO；GD modeTempo 同步 |
| B6 | P7 | done | tutorial-text.test.ts「B6」 | BC 7.1／9：RECORD→PLAY＝4 拍預備；兩鍵同時按＝直接錄 |
| B7 | P7 | done | tutorial-text.test.ts「B7」 | BC 7.1／12／14.1：播放中按住 FX＋GROUP＝solo，拿掉「按住 SHIFT 檢查」 |
| B8 | P7 | done | tutorial-text.test.ts「B8 / B9」 | BC 8：sound edit 6 頁（sound／trim／envelope／time／midi／mute group），envelope 只有 attack／release |
| B9 | P7 | done | tutorial-text.test.ts「B8 / B9」 | SOUND 卡 combo：音高是 SOUND 模式 Y，不在 sound edit 頁 |
| B10 | P7 | done | tutorial-text.test.ts「B10」 | 14.1 的 `FADER＋FX` 列已刪，改成 FADER＋Pad 與 FX 模式推桿＝send |
| B11 | P7 | done | tutorial-text.test.ts「B11」 | FX 卡 combo：SHIFT＋FX＝output（總輸出壓縮），再按 +＝sidechain |
| B12 | P7 | done | tutorial-text.test.ts「B12」 | BC 14.1：SHIFT＋ERASE 只寫「system 設定」，拿掉「批量清理」 |
| B13 | P7 | done | tutorial-text.test.ts「B13」 | BC 11、GD 速查、overlay 11：只有 FX＋1＝beat repeat 與 tape stop 有出處，其餘標推定／待實機核對 |
| B14 | P7 | done | tutorial-text.test.ts「B14」 | GD 速查、SHIFT／− 卡、workflow node：一次退一小節，按住到 1.1.1 |
| B15 | P7 | done | tutorial-text.test.ts「B15」 | Pad 卡 body、BC 12、GD 301：出廠無力度，system 301 開啟（off／hi／low） |
| B16 | P7 | done | tutorial-text.test.ts（無需改） | 確認 GD／TW 的 RECORD＋PLAY 說法與 §9.1 一致，未改 |

## 二、C：教學驗證機制

| # | 項目 | 階段 | 狀態 | 測試 | 備註 |
|---|---|---|---|---|---|
| C1 | `virtual_control_action` 只檢查每顆鍵被點過，不看順序／按住／效果 | P7 | done | verify-combo.test.tsx（C1 整組） | 新增 `panel_combo`（按住集合＋按下）與 `panel_sequence`（依序）兩種規則；面板每次按下回報 `PanelGesture`（含當時按住的鍵，SHIFT 鎖定與滑鼠長按鎖定都算按住）。overlay 所有「按住＋另一鍵」的步驟改用 panel_combo（守門測試：intent hold 且 ≥2 控制項不得用 virtual_control_action） |
| C2 | 教學模式點面板鍵仍執行正常行為（wrapClick 先跑 normalFn） | P7 | done | verify-combo.test.tsx「C2: tutorial clicks …」 | 確認：教學模式點 TEMPO／TIMING／MAIN／RECORD／+ 不會改 loop、格值、BPM（P1–P6 的 panel machine 取代了舊 normalFn） |
| C3 | 教學 overlay 說明（螢幕 caption、theory note、demo 標籤）只有中文，en 介面也顯示中文 | P7b | done | tutorial-locale.test.tsx（C3 整組，7 則） | 101 則 overlay 字串全部補英文（`captionEn`／`titleEn`／`bodyEn`／`labelEn`，型別必填）；`localizeTutorialDocument` 依 UI 語系挑：en＝英文、zh-TW＝簡體原文轉台灣用語、zh-CN＝原文。缺英文時 en 顯示英文佔位字「(English text missing for this step)」，不退回中文。近似 → approx.、推定 → assumed — verify on the unit，按鍵名維持英文（測試逐則檢查）。切換 UI 語系時教材文件語言跟著切（中文／EN 切換仍可手動選另一語言）。en 介面唯一刻意允許的中文：文件語言切換鈕的「中文」字樣，以及讀者自己把文件切成中文時的內文 |

## P1 備註

- 螢幕代碼：TEMPO 模式顯示 BPM、MAIN 的 step 游標顯示 BAR.BEAT.STEP（手冊 §8.3 有 1.1.1）；`LoC`／`FrE`／`LP`／`Err`／`---`（尚未模擬）與 TIMING 的 `16t` 等皆為推定，待實機核對。既有的 Snd／Edt／Cmt／SHF／C-b／PAd／F-1／oUt／Ers／rEc 沿用（稽核第三節 #8），由各負責階段處理。
- 面板 SHIFT：滑鼠按住＝真正按住；單點＝鎖定到下一鍵（近似）；鍵盤綁定＝真正按住。
- 數字輸入是通用機制（`DIGIT_ENTRY`），P5 的 SOUND 編號、scene、system 代碼直接掛上去即可。
- 擴充方式寫在 `apps/studio/src/components/beat/panel/panel-machine.ts` 檔頭：新增 `defineRule({...})` 到 `PANEL_RULES`，以 (事件, 控制項, 模式, 按住集合, SHIFT) 比對、最具體者勝。尚未遷移的按鍵走 `legacyPress` effect，由 `Ep133Unit.runLegacyPress` 執行原行為。

## P2 備註

- 規則在 `apps/studio/src/components/beat/panel/p2-rules.ts`（只 type-import machine，無執行期循環）；樂句編輯是純函式 `panel/pattern-ops.ts`，由 `Ep133Unit` 經編輯器 store 套用（可 undo）。新增機制：rule 的 `when` 謂詞（+15 specificity）、`timer` effect／event（Unit 持有 setTimeout）、release hooks、Pad 按下時記錄是否帶 SHIFT（`HeldEntry.shifted`）。
- 錄音狀態 `record: off | armed | countIn | recording` 移入 machine；RECORD／PLAY／ERASE 不再走 `legacyPress`。
- 所有 P2 效果只動本機編輯器與瀏覽器音源，沒有新增任何送往實機的路徑（count-in 的節拍器只用瀏覽器音源）。
- 推定值（待實機核對）：ERASE 按住 1 秒、SHIFT＋C 連按 1.5 秒、−／+ 連續移動 400／110ms、RECORD→−／+ 改長度的有效期間、覆寫錄音的清除範圍、TRK／PTN／COr／SEt／nEU／Und／CoP／PAS 等螢幕字樣（七段字型缺 K、M、W、X；T、N、D、R 等大寫代碼自 P8a `71d156e` 起改用小寫字形顯示，完整字樣寫在狀態列）。

## P3 備註

- 規則在 `apps/studio/src/components/beat/panel/p3-rules.ts`（只 type-import machine）；外接 MIDI 鍵盤在 `panel/midi-keyboard.ts`（只收、不開 SysEx、不碰 EP-133 埠）。machine 新增：`selectedPad`（進 KEYS 前最後按的 Pad）、`keysSource`／`keysOctave`／`keysRoot`／`keysScale`／`keysEraseLive`、`noteRepeat`／`repeatLatched`／`arpIndex`、`ctx.group`、`ctx.playModeOf`（P5 的 play mode 接這裡）、`auditionKeys` effect，以及 `auditionPad`／`writePad`／`clearPadTrack` 的選填 `group`。按住 KEYS 時 `keysKnobBinding` 蓋過各模式的 X／Y。
- 發聲：`editor-store.auditionPadPitched` 一律走瀏覽器音源（`BrowserSynth.trigger(..., semitones)`），不走 `audition` 指令，所以接實機時 KEYS、連打的變調音也不會送到實機。瀏覽器音源關閉時跳「無法試聽」提示。
- P1 兩則測試原本寫「按住 KEYS＋Pad 會發該 Pad 的聲音」，依 §9.3 改成移調（不發聲），測試已跟著更新；beat.test 的 KEYS 標籤改為 C3（KEYS 鍵盤起點），並在檢查後再按一次 KEYS 離開。
- 滑鼠一次只能按住一個鍵（硬體元件也只接受主要指標）：按住 KEYS（滑鼠）＋鍵盤 Pad 可以移調、按住 TIMING（滑鼠）＋鍵盤 Pad 可以連打；按住 KEYS＋−／+、X、Y 要把 KEYS 綁到鍵盤（Keymap）才做得到。要不要替滑鼠加近似（例如 KEYS 鎖定），留給 orchestrator 決定。
- B1／B2／B3（教學文字）沒動，屬 P7。行為面現況：琶音＝KEYS 模式按住 TIMING＋多個 Pad（B1）；KEYS＋X／Y／Pad 都已實作（B2）；預設 chromatic，選了音階才限制在音階內（B3，推定）。
- 推定值（待實機核對）：Pad→音的排列、C3＝原音高、八度 1–5、音階清單與順序、螢幕字樣 `o 4`／`S.01`／`rPt`／`ArP`／音名第一位加點表示升記號且 G 顯示成 `6`、放開 TIMING 會停掉未鎖定的連打、MIDI 鍵盤音 N＝移 N−C3 半音。

## P4 備註

- **滑鼠長按鎖定（item 0，近似）**：滑鼠只有一個指標，無法按住一鍵再點另一鍵。長按可「按住」的功能鍵（SHIFT、ERASE、RECORD、FADER、KEYS、TIMING、MAIN、SOUND、TEMPO、SAMPLE、FX）或 GROUP 鍵 ≥ 400 ms（推定），中間沒按別的東西 → 放開後仍算按住（虛線外框＋變暗、圖例列「HOLD: …（近似）」徽章、螢幕 `HLd`），之後點其他鍵、Pad、旋鈕、推桿都當作「按住中」的組合；再點一次該鍵或按 Esc 放開。放開時若中間沒有任何組合，不執行該鍵的單按意義（machine 的 `controlUp.cancel`）；有組合就照正常放開（例如 TEMPO＋數字會提交）。短按照舊。−／+、PLAY 不能鎖（−／+ 長按是連續移動）。鍵盤按住與「滑鼠按住＋另一指標／鍵盤」的混合按住不受影響（中間有組合就不會變成鎖定）。測試：panel-p4.test.tsx「item 0 …」七則（KEYS＋−/+、KEYS＋Pad、FADER＋Pad、ERASE＋Pad、TIMING＋Pad、Esc／混合按住、無組合放開），全部用同一個 pointerId 模擬單一滑鼠。
- 規則在 `panel/p4-rules.ts`、參數表與音訊對應在 `panel/fader-params.ts`、automation 側結構在 `panel/fader-automation.ts`（皆只 type-import machine）。machine 新增 `faderGrab`／`faderSet` 事件、`faderValues`／`groupVolume`／`faderReset`／`faderEraseLive` 狀態、`ctx.automatedParams`／`ctx.fxMode`、`faderHints`／`recordAutomation`／`clearAutomation` effect；`faderTarget()` 決定推桿現在動哪個值（參數／專案音量／FX send），推桿位置由它算出。
- 音訊：`BrowserSynth.setGroupMix(group, mix)` 依 Pad 標籤的群組字母把聲音送進該組的 gain→HPF→LPF→StereoPanner，再進原本的 output；`setMasterVolume`＝音量旋鈕。試聽與本機播放（server 的 note 事件）都走這條。接實機時，實機自己發出的聲音不受影響（沒有任何新的送往實機路徑）。
- Automation 的 pattern 模型：`PatternModel`／pattern 文字沒有 automation 欄位（文字會送到 server／實機），所以改存在 localStorage `…faderAutomation`，key＝pattern 名稱（草稿＝`__draft__`）。近似：另存新名稱時 automation 不會跟著搬；載入別的 pattern 會切到它那組。回放時每格套用「此格或之前最後一點」的值（第一點之前取最後一點，因為 pattern 會循環）；停止時回到推桿本身的值。推桿圖示在播放中不跟著 automation 移動（只有聲音跟著），屬近似。
- 推定值（待實機核對）：12 個參數名稱／Pad 位置／三字代碼、各參數預設位置（LEVEL 80、PITCH／TIME／REL／PAN／TUNE 置中、LPF 全開、HPF 全開、VEL 100、→FX／ATK／MOD 0）、數值曲線（LPF／HPF 20 Hz–20 kHz 對數、PITCH ±12 半音、TUNE ±1 半音、ATK 0–0.5 秒、REL ×¼–×4）、專案音量預設 100、`DEL` 出現時間、ERASE＋FADER＋Pad 停止時不必等 2 秒、FX 模式推桿＝→FX 同一個值、長按 400 ms、螢幕 `HLd`。
- 只認「按住 RECORD」時錄推桿（§9.4 原文）；錄音中（RECORD→PLAY 之後）沒按住 RECORD 推推桿不會錄，教學 A12 的「RECORD＋PLAY 推 FADER」寫法交 P7 處理。
- 教學文字（A11／A12／A19／A22 的 BC／TW／GD 段落，含 `ep133-guide-data.ts:670` 的「點 FADER 循環切換」）沒動，屬 P7；面板「網頁內效果」說明（VOLUME、FADER、推桿）已依 P4 行為改寫（zh-TW／en／zh-CN）。

## P5 備註

- 規則在 `apps/studio/src/components/beat/panel/p5-rules.ts`（只 type-import machine）；聲音編號在 `panel/sound-bank.ts`、sound edit 參數與本機音源對應在 `panel/sound-edit.ts`（皆純函式）；執行 effect 在 `panel/p5-effects.ts`（只動本機 store、瀏覽器音源、localStorage）。machine 新增 `SONG`／`TIMESIG`／`LOOP` 模式、`P5State`（`soundParams`、聲音剪貼簿、`scene`／`songPos`、`timeSigs`、`project`、`loop`／`loopCapture`）、`ctx.sounds`／`ctx.deviceConnected`／`ctx.scenes`／`ctx.playheadStep`、`DigitEntrySpec.enter`。SOUND 不再走 `legacyPress`；SHIFT＋MAIN、SHIFT＋TEMPO 的 P1 舊規則已換成 P5 規則。
- 紅線：換 Pad 聲音只呼叫 `BrowserSynth.setPadSample`（本機、localStorage），sound edit 只呼叫 `setPadVoice`；SOUND 模式試聽走 `auditionPadPitched`（只用瀏覽器音源），所以接實機時也不會送 audition／上傳／指派。專案切換只動編輯器與 localStorage，不呼叫 `pads-store.openProject`。scene／song 改的是 Song 頁的 song-store（本機編曲，`arrangement` 指令是本機 WASM 檢查）。沒有新增任何 MIDI／SysEx 輸出。
- 瀏覽器音源新增每個 Pad 的 voice：AMP、PTC、pan、trim（`start(when, offset, duration)`）、attack、release 淡出、reverse（反轉 buffer 快取）、BPM／BAR 伸縮（播放速度）、oneshot／legato 單音、mute group 互斥。沒有設定 voice 的 Pad 行為與之前相同（測試覆蓋）。
- 推定值（待實機核對）：聲音編號分類（toms 併入 300、winds／strings 併入 500、FX 600）、AMP 預設 100、PTC ±12、pan ±50、trim／attack／release 的刻度、time 頁 BPM 40–240／BAR 1–16、root note 預設 60＝C3、mute group 每組一個、按住 Pad 450 ms 顯示名稱、MAIN＋數字「一位數＝專案、兩位數＝scene」、song editor 用 MAIN 離開、拍號範圍、螢幕字樣 Snd／trI／EnV／tIM／MId／MUt／One／HEY／LEG／bPM／bAr／rEV／In／oUt／SAV／CrP／P.6／CUt／InS／LP。
- 未做：song editor 中 PLAY 從選定位置播放；mute group 頁 Pad 閃爍；loop 區段真正截短播放（目前只在面板）。

## P6 備註

- 規則在 `apps/studio/src/components/beat/panel/p6-rules.ts`（只 type-import machine）；音訊在 `apps/studio/src/audio/fx-engine.ts`（六種 send 效果、12 個 punch-in、對照函式皆純函式可測）與 `audio/panel-sampler.ts`（瀏覽器麥克風／resample 錄音、門檻裁切、BPM 估算、equal／attack 切點）；執行 effect 在 `panel/p6-effects.ts`。machine 新增 `OUTPUT`／`SIDECHAIN`／`CHOP` 模式、`P6State`、`ctx.hasLocalSample`／`ctx.chopSlice`。FX 與 SAMPLE 不再走 `legacyPress`（`LEGACY_ON_DOWN` 已清空）；Ep133Unit 的 `fxActive` 改由 machine 的 FX 模式推導。
- 瀏覽器音源路徑：每組 strip 變成 input→HPF→LPF→pan→duck（sidechain）→mute（solo）→輸出，mute 後再分一路 send→FX bus；第一次用到 FX（send > 0、punch-in、output 推力）才把 FX bus 與 punch-in 插進 master（output→punch-in→drive→master compressor）。沒用到 FX 時節點與之前相同（舊測試不變）。
- 紅線：取樣只用 getUserMedia（瀏覽器會問權限）或 Studio 自己的輸出；錄好的樣本只放在 `BrowserSynth.setLocalPadBuffer`（記憶體，重新整理後消失），不寫 localStorage、不上傳、不呼叫任何 device／pads-store 寫入；chop 只切本機 buffer。沒有新增 MIDI／SysEx 輸出。整合測試斷言沒有送出 pad／project／upload／sample 類請求。
- 推定值（待實機核對）：停止時也能進 FX 模式；效果與來源的螢幕字樣（dLY／rEV／dST／CHO／FLT／CMP、MIC／LIN／StE／L／r／RSP／USb、HF、StP、CHP、EqL／Atk、S-AC 等）；FX 參數預設值與曲線；punch-in 除 FX+1 以外的 11 個對應；solo 只在按住 FX 期間；sidechain 頁 − 回 output、壓低長度 50–800 ms、形狀定義；sample 短按 < 250 ms＝試聽；輸入音量 ±4 倍、門檻曲線；hands-free 小節 1–16；chop 片數 2–12、預設 12、鋪 Pad 順序 7 8 9／4 5 6／1 2 3／. 0 ENTER；tempo match 範圍 60–180。
- 不可能：line-in（mono／stereo／L／R）與 USB 取樣來源 — 網頁拿不到實機輸入、也分不出 line 與 mic；選到時顯示原因。Punch-in 壓力感應：滑鼠沒有壓力（筆壓與 Shift／Alt 加重可代用）。
- 未做：hold FX during latched resampling 即時調 FX X／Y（whats-new 的進階用法，稽核表未列）；取樣率／單聲道 40 秒設定（稽核表未列）；樣本跨重新整理保存（刻意不存，避免與實機樣本混淆）。

## P7 備註

- 教學文字：內建教材（`builtin-curriculum.ts`）zh／en 的 2、3、4、7.1、7.2、8、9、10、11、12、14.1 依 P1–P6 面板與手冊改寫。7.1／7.2 原本與 overlay 的步驟對不上（overlay 是照 official-local 鏡像寫的），改成照 overlay 步驟順序重寫；8–12 原本就對齊。
- 「按住」組合一律提醒：滑鼠長按該鍵 ≥ 400 ms 鎖成按住（近似），或把鍵綁到電腦鍵盤做真正按住。
- zh-TW 介面：以前只轉換標題，教材內文與 overlay 說明從沒轉換（zh-TW 使用者看到簡體）。新增 `localizeTutorialDocument`，把內文、theory note、demo 標籤、螢幕說明轉成台灣用語；`toZhTW` 的詞組結果改用佔位保護，避免被逐字表二次轉換（游標→遊標、公里→公裡），並補 着→著、单击→點一下、当前→目前。逐字轉換仍是字級近似，長段落可能有少數不道地的詞。
- zh-CN 介面的按鍵說明（controls）之前各階段寫進了繁體字，已用 OpenCC tw2sp 轉回簡體。
- 驗證機制：新增 `panel/panel-gesture.ts`（純函式）、`domain/learn/panel-gesture-bus.ts`；教學面板（`LearnHardwareUnit`）把每次按下送進 bus，`StepVerifyBar` 訂閱。不影響非教學模式；沒有新增任何送往實機的路徑。
- 已知未處理（交 orchestrator）：overlay 的說明文字（caption、theory note）只有中文，en 介面也看到中文（P7 之前就如此）；official-local 鏡像的 7.x 教材未改，仍可能與 overlay 不一致。→ 兩項皆由 P7b 處理，見下方 P7b 備註與 C3。
- 需實機核對的推定項目整理在 `docs/zh-TW/PANEL-NEEDS-DEVICE-CHECK.md`。
- 稽核第三節 #1–15：每一項都已在面板或教學標「推定」／「待核對」／「未驗證」（#13 MIDI 對照表、#14 出廠專案、#15 system 代碼是 P7 補標的），並全部列進上面那份實機核對清單。

## P7b 備註

- C3：overlay 英文版直接寫在 `chapter-overlays.ts` 每則中文旁（`…En`），翻的是 P7 改寫後的現行中文；型別 `OverlayScreenPreview`／`OverlayTheoryNote`／`OverlayAudioDemoSpec`（`domain/learn/types.ts`）讓英文成為必填，漏翻是型別錯誤。選字在 `i18n/learn-titles.ts` 的 `pickOverlayText`／`localizeTutorialDocument`，結果只留目前語系的文字（`…En` 欄位不往下傳）。
- 內建教材（`builtin-curriculum.ts`）的 en markdown 本來就齊全，測試確認 en 下所有章節的標題、引言、步驟標題與內文都沒有中日韓字元。
- 新增：UI 語系改變時，`learn-store` 把教材文件語言改成該語系的預設（zh-CN／zh-TW → 中文、en → EN）。之前切到 en 後文件仍停在中文（store 只在啟動時讀一次語系）。
- 小地方未改：10 章 step-5 的中文 theory 標題仍寫「瞬態切片（Onsets）和均分切片（Even）」，內文與英文版用的是 P6 的 equal／attack 說法；英文標題照內文翻成 “Slicing by attack vs slicing equally”。要不要改中文標題，交 orchestrator。
- official-local 鏡像的 7.x：鏡像在 `docs/.local/ep133-reference/`，被 `.gitignore` 排除、只在 Vite dev／preview 提供、不進 build，而且**這份 checkout 裡沒有這個目錄**，所以 P7b 看不到也改不了它的內文。它是 TE 官方手冊的唯讀鏡像（架構文件規定不改原文），所以沒動內容、也沒隱藏：overlay 的步驟編號（7.1 共 16 步、7.2 共 19 步）本來就是照鏡像寫的，鏡像存在時 `overlays-verify-store.test.ts` 會檢查錨點對得上；Studio 的近似／推定說明都在 overlay caption 裡，現在三種語系都有。**未驗證**：鏡像內文跟 P7 改寫後的內建 7.1／7.2 有沒有措辭衝突，要有鏡像的機器才查得到。

## P8a 打包 App 實機輸入驗證（2026-12-12）

- 報告：`docs/zh-TW/PANEL-PARITY-VERIFY-2026-12-12.md`（CDP 真實滑鼠／鍵盤事件，64 ✅／0 ❌／1 無法驗證：SAMPLE 實際收音）
- 修正：`bc6b56a` 滑鼠長按鎖定在真瀏覽器會被 `lostpointercapture` 立刻解除；`71d156e` 七段顯示 TUN／SET／FDR／RES 缺字；`4a25ac4`＋`c68bbd4` 組合後半的鍵長按不再變 sticky（sticky 仍可疊）；`6e9ad2e` P7 測試型別錯讓 studio build 失敗；`d20554a` Info.plist 麥克風說明。測試：`panel-p8-browser-events.test.tsx`（5 則）

## P8c 重新稽核修正（2026-12-12）

- 紅線：note repeat／latch／琶音／KEYS／按住 RECORD＋Pad／timing correct／hands-free 取樣中的 Pad／SOUND 預聽／punch-in／count-in 一律走本機瀏覽器音源，接實機也不送 `audition`；只有分支前就有的直接按 Pad（含 RECORD 已 arm 時按 Pad）維持原路徑。測試：panel-redline.test.tsx（14 則，模擬已連線實機）
- zh-CN 的 panel 字串（`ep133.panel.status`／`knob`、`stickyHint` 等）以 OpenCC t2s 轉成簡體；測試 i18n/__tests__/panel-zh-cn.test.ts 抽查繁體專用字
- 寫死的英文字串改走 i18n：旋鈕「上下拖曳」提示、−／+／TEMPO／PLAY 的 tooltip（hardware 套件改吃 app 傳入的字串）、SHIFT+D 剪貼簿是空的
- 教學模式下 SHIFT＋MAIN 不存進本機 library；MIDI 鍵盤埠過濾補上 `teenage`
- 清掉沒人用的 `eraseMainNotYet`、`soundCopyNotYet`；panel 與按鍵說明的「採樣」改「取樣」（App 其他頁面如 sample 庫仍用「採樣」，不在本次範圍）

