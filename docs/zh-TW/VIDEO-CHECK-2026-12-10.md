# EP-133 教學 × reel-scout 影片畫面核對（2026-12-10）

> 範圍：reel-scout 本機庫裡所有提到 EP-133／K.O. II 的影片（3 支），只用既有關鍵影格，沒有下載或寫入 reel-scout。沒有改任何程式碼。

## 0. 素材盤點（先講結論：可用的畫面素材非常少）

- reel-scout 本機庫共 393 支（`list_videos` 全列，另以唯讀方式查 `reel_scout.db` 的逐字稿與影格描述全文）。
- 標題、逐字稿或影格描述提到 EP-133／EP133／K.O. II／KO／teenage engineering 的只有 **3 支，全是 PunchKit（第三方 iPhone App）的介紹片**，作者 Tapsy（Chris）：

| video_id | 片名 | 長度 | 影格數 |
|---|---|---|---|
| 7a05a18dd4938047 | The Ultimate EP-133 K.O. II Companion? PunchKit v1.6 Full Walktrough | 28:13 | 33（約每 45 秒一張） |
| 05df85194b8dff0f | USB Audio Routing with Live iPhone FX Workflow for TE EP Series (KO+136)?! | 5:42 | 12 |
| 7381d9b994f293ef | Easy to play chords, arps and melodies on the TE EP-40 / K.O.2?! PunchKit v1.8 | 4:23 | 8 |

- **REVIEW 用的主教材 Son Wu KO II 新手 playlist 不在 reel-scout 庫裡**（依指示不自行下載）。
- 關鍵影格是入庫時已抽好的固定點（scene／interval），`keyframes` 只能取這些既有影格，不能指定任意時間點抽圖。

## 1. 逐支結論

### 1.1 7a05a18dd4938047 — PunchKit v1.6 Full Walkthrough

- 逐字稿（YouTube 原生字幕）全片講的是 App 功能：live device view、kit builder、library、backup、recorder、效果頁、tape scratch、loop 轉場。
- **沒有任何一段講到本次要驗的機身操作**（SAMPLE、CHOP、FADER、RECORD + −/+、節拍器、SHIFT + TEMPO、Sound Edit、TIMING + Y、COMMIT、PLAY 停止、琶音、301）。
- 唯一碰到機身的段落是約 12:00 之後接 KO Sidekick、EP-40 現場演奏，口述只有「stop the playback of the KO」「switch the project」「press play」，沒有講按鍵組合。
- 抽看影格 #8（10:24）、#12（13:22）、#17（17:05）、#21（20:03）、#25（23:01）：
  - 畫面右側機身的 pad 是鼓、吉他、鍵盤圖示，App 標頭寫「EP-136 · REC + KITS ONLY」，比對口述（「EP-40's audio output」）判斷是 **EP-40（Riddim Edition）**，不是 EP-133。按鍵配置跟 EP-133 同一家族，但嚴格來說不是同一台機器。
  - 手都在按 iPhone 螢幕，或是遮住機身。**沒有任何一格看得到正在按的組合鍵**；13:22 和 17:05 手掌蓋住 MAIN/COMMIT 一帶，畫面不明。
  - 只有**面板印刷**看得清楚（23:01 最清楚）：`SOUND` 下方印 `EDIT`、`MAIN` 下方橘底印 `COMMIT`、`TEMPO` 下方深綠底印 `LOOP`；左欄 `KEYS`、`FADER`、`SHIFT`；pad 之間印參數名 `LEVEL／PITCH`、`LPF／HPF`、`ATK／REL`、`TUNE／VEL`，`FADER` 鍵右邊亮紅燈。
  - 面板印刷只證明「LOOP、COMMIT、EDIT 是 TEMPO、MAIN、SOUND 的第二功能」，跟 REVIEW 從官方頁查到的 SHIFT + TEMPO／SHIFT + MAIN／SHIFT + SOUND 相符；**看不出是不是按 SHIFT 叫出來**（沒拍到手）。

### 1.2 7381d9b994f293ef — Easy to play chords, arps and melodies on the TE EP-40 / K.O.2（PunchKit v1.8）

- 逐字稿只有「Mhm. [music]」，**沒有口述**，全靠畫面。
- 機身是 **EP-40 Riddim Edition**（面板印「RIDDIM SUPERTONE / ORIGINAL LAYERING MACHINE」），旁邊接 K.O. Sidekick 混音器。
- 片名的「arps」是 **PunchKit App 產生的**：手機畫面上有 `ARP OFF`／`ARP SET` 按鈕和和弦格（Gm、Adim、B♭、Cm…），不是機身的 KEYS 琶音。
- 抽看影格 #1（0:22）、#2（1:05）、#3（1:49）、#4（2:33）、#5（3:39）：
  - **1:05、2:33 是整台機身俯拍、沒有手擋，面板印刷完全可讀**（本次最有用的兩格）：
    - 上排三鍵：`SOUND`／下印 `EDIT`、`MAIN`／下印 `COMMIT`（橘底）、`TEMPO`／下印 `LOOP`（深綠底）；三鍵上方括號印 `LIVE`。
    - 兩顆旋鈕：上方從 TEMPO 拉出一條括號線，**X 旋鈕上方印 `BPM`、Y 旋鈕上方印 `METRONOME`**；X 旋鈕左側直印 `GAIN`，Y 旋鈕右側直印 `SWING`；X 下印 `X`、Y 下印 `Y`。
    - 旋鈕下方：`SAMPLE`／下印 `CHOP`、`TIMING`／下印 `CORRECT`；再下方 `FX`／下印 `OUTPUT`、`ERASE`／下印 `SYSTEM`。
    - 左欄：`KEYS`、`FADER`、`SHIFT`（最下）。
    - pad 間參數印刷：7/8/9 列上方 `LEVEL`、`PITCH`、`TIME`；4/5/6 列上方 `LPF`、`HPF`、`→FX`；1/2/3 列上方 `ATK`、`REL`、`PAN`；最下列上方 `TUNE`、`VEL`、`MOD`。
    - 螢幕圖示列可讀到 `SOUND`、`MAIN`、`TEMPO`、`ERASE`、`SYSTEM` 字樣；1:05 數字顯示類似 `3.1.3`（BAR.BEAT.STEP 格式，播放中）。
  - 1:49：右手在 pad 區按 7／8／9 一帶、左手靠近 RECORD，手擋住，**按哪幾顆畫面不明**。
  - 3:39：手在轉 X（橘色）旋鈕，螢幕顯示被反光遮住，**畫面不明**。
  - 0:22：手持手機遮住整台機器，無法判讀。
- ⚠️ 判讀射程：EP-40 和 EP-133 的面板配置同一套，但**印刷字是 EP-40 的**。拿它證 EP-133 只能算旁證，下表凡引用這兩格都標「EP-40 面板印刷」。

### 1.3 05df85194b8dff0f — USB Audio Routing with Live iPhone FX Workflow（PunchKit 1.3）

- 逐字稿講 PunchKit 錄音器的 source／return 設定、把 App 當效果箱，**沒有講任何機身按鍵操作**。
- 抽看影格 #3（1:45）、#6（3:04）、#9（4:49）：斜角拍 K.O. Sidekick＋手機，EP-40 在畫面上緣被裁切，手在按手機；機身按鍵**畫面不明**。

## 2. 對照表

來源縮寫：**R1**＝7381d9b994f293ef（EP-40 / K.O.2 chords & arps）、**R2**＝7a05a18dd4938047（PunchKit v1.6 walkthrough）、**R3**＝05df85194b8dff0f（USB routing）。「EP-40 面板印刷」是旁證，不是 EP-133 實機畫面。
教學位置：**G**＝`ep133-guide-data.ts` 的 `ZH_TW_GUIDE`（行號是檔案絕對行號），**H**＝`i18n/locales/zh-TW.ts` 按鍵說明卡。

| 操作 | 我們教學寫的 | 影片畫面看到的（片名＋時間） | 判定 | 建議改法 |
|---|---|---|---|---|
| TEMPO 模式 Y 旋鈕 | H:718–719「配合 X/Y 旋鈕修改 BPM 與**拍號**」「TEMPO + X/Y 調速度與拍號」；H:593「按 TEMPO 鍵配合 X/Y 旋鈕」 | R1 1:05、2:33：從 TEMPO 拉出的括號線下，X 旋鈕上方印 `BPM`、**Y 旋鈕上方印 `METRONOME`**（EP-40 面板印刷） | **教學有誤**（面板旁證；且跟 G:835 自己寫的「音量在 TEMPO 模式下轉 Y 旋鈕」互相矛盾） | 改成「TEMPO 模式：X 調 BPM、Y 調節拍器音量」；拍號若要保留，需另查官方出處 |
| 節拍器開啟 | G:835「SHIFT + ERASE 進系統設定 → sequencer → met 選模式；音量在 TEMPO 模式下轉 Y」 | R1 面板只證明 Y 在 TEMPO 那組標 `METRONOME`；**沒拍到開啟節拍器的按法** | 影片不明（音量部分與面板一致） | 不改；開啟方式維持 REVIEW #13 的官方說法 |
| Loop | G:827–828、H:550、H:719「SHIFT + TEMPO」 | R1 1:05、R2 23:01：`TEMPO` 鍵下方深綠底印 `LOOP`，屬第二功能 | 一致（只證到「LOOP 是 TEMPO 的第二功能」，沒拍到手按 SHIFT） | 不改 |
| COMMIT | G:729、H:711–713「SHIFT + MAIN」 | R1 1:05、R2 23:01：`MAIN` 下方橘底印 `COMMIT` | 一致（同上射程） | 不改 |
| Sound Edit 進入 | G:944、H:707「SHIFT + SOUND」 | R1 1:05：`SOUND` 下方印 `EDIT` | 一致（只證到進入鍵；頁數、各頁內容影片未示範） | 不改 |
| 採樣（SAMPLE）＋增益 | G:974–977、H:774「按一下 SAMPLE → 按住空 Pad」「X 旋鈕調增益」 | R1 1:05：X 旋鈕左側直印 `GAIN`；**沒有採樣操作畫面** | 增益一致；按法影片不明 | 不改 |
| Chop | G:974、H:774「SHIFT + SAMPLE」 | R1 1:05：`SAMPLE` 下方印 `CHOP` | 一致（同上射程） | 不改 |
| Swing | G:612、H:598、H:730「按住 TIMING 再轉 Y」 | R1 1:05：Y 旋鈕右側直印 `SWING`，`TIMING` 鍵在 Y 正下方 | 一致（面板旁證；沒拍到手按 TIMING＋轉 Y） | 不改 |
| Time Correct 進入 | H:778–780 標題寫「TIMING / CORRECT」、body 提到「自動對齊量化（Correct）」，**combo 只列 TIMING + X、TIMING + Pad，沒寫怎麼進 Correct** | R1 1:05：`TIMING` 下方印 `CORRECT`（第二功能） | **教學不完整** | combo 補「SHIFT + TIMING 進 Time Correct」（REVIEW #9 官方出處同） |
| FADER 指派參數 | G:962 列「LEVEL/PITCH/LPF/HPF/→FX/ATK/REL…」；H:742「綁定到音量、音高、低通、高通或效果傳送量」 | R1 1:05：pad 間印 12 個參數：`LEVEL PITCH TIME`／`LPF HPF →FX`／`ATK REL PAN`／`TUNE VEL MOD`；R2 23:01 `FADER` 鍵旁亮紅燈 | H:742 **教學不完整**（只列 5 個）；G:962 用「…」帶過可接受 | H:742 改成「可綁定到 pad 間絲印的任一參數（LEVEL、PITCH、TIME、LPF、HPF、→FX、ATK、REL、PAN、TUNE、VEL、MOD）」；EP-133 的印刷需實機確認一次 |
| FADER 錄製 | G:959–962、H:743「按住 RECORD 推推桿」 | 三支都沒拍到 | 影片不明 | — |
| X 旋鈕主頁面調 BPM | H:723–724「在主頁面直接調 BPM」 | R1 1:05：`BPM` 印在從 TEMPO 拉出的括號下，暗示 BPM 屬 TEMPO 模式；3:39 有手在轉 X，但螢幕反光，讀不到顯示 | 影片不明（面板暗示跟卡片寫法不同，但沒有操作證據） | 列入實機待驗：MAIN 模式下轉 X 是否改 BPM |
| SHIFT + FX／SHIFT + ERASE | H:786「SHIFT + FX 調輸出路由」、H:792「SHIFT + ERASE 進 System」 | R1 1:05：`FX` 下印 `OUTPUT`、`ERASE` 下印 `SYSTEM` | 一致 | 不改 |
| Pattern 加長／翻倍 | G:929、H:804「按住 RECORD + −/+」「RECORD 待命後按住 SHIFT + +」 | 三支都沒有 | 影片不明 | — |
| PLAY 停止行為 | H:809「先點 RECORD 再點 PLAY 有 4 拍數拍」 | R1 1:05 螢幕在走 BAR.BEAT.STEP，但沒拍到按 PLAY／停止 | 影片不明 | — |
| KEYS 琶音 | G:953–954、H:737「KEYS + TIMING 開啟琶音器（OS 2.5）」 | R1 片名雖有「arps」，琶音是 **PunchKit App** 產生的（手機上 `ARP OFF`／`ARP SET`），不是機身 KEYS | 影片不明 | 維持待驗；**不要拿 R1 當琶音的佐證** |

## 3. REVIEW 待驗條目的畫面結論

| REVIEW # | 條目 | 畫面結論 |
|---|---|---|
| #8 | 量化開關（− 開量化、+ 進 Free time） | **影片不明**：三支都沒有示範。R1 只證到 `TIMING` 下印 `CORRECT`，跟 −/+ 切換無關 |
| #23 | Punch-in FX 能否錄進 sequence、各 pad 對應效果 | **影片不明**：R2、R3 的「punch in」效果全是 PunchKit App 內的效果（WARP、CRUSH、BURN…），不是機身 FX + pad |
| 琶音 | KEYS + TIMING（OS 2.5） | **影片不明**：R1 的琶音由 App 產生 |
| #24 | 301 + ENTER 力度 | **影片不明**：沒有系統設定畫面。R1 只看到 `ERASE` 下印 `SYSTEM`、pad 間印 `VEL`（後者是推桿參數，跟系統力度設定不同） |
| #13 | 節拍器 | 開啟方式影片不明；**音量歸 TEMPO 模式的 Y 旋鈕**有 EP-40 面板旁證（`METRONOME`），連帶抓出 H:718–719 寫「拍號」有誤 |
| #14 | Loop | 面板旁證一致（`TEMPO`／`LOOP`） |

## 4. 限制與下一步

- 本次能用的畫面是**一台 EP-40 的面板印刷**，不是 EP-133 實機、也沒有任何一格拍到正在按的組合鍵。所有「一致」都只到「第二功能印在那顆鍵下方」這一層。
- 真正要用畫面驗按法，需要把 Son Wu KO II 新手 playlist（REVIEW 的 V 卡來源）入 reel-scout；這次依指示沒有下載。
- 唯一判「教學有誤」的是 H:718–719 的「拍號」。建議修之前先拿 EP-133 實機或官方 `modes` 頁確認 TEMPO 模式的 Y 旋鈕功能。
