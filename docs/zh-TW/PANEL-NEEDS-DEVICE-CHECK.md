# 需要實機核對的項目（Panel parity 推定清單）

Studio 面板與教學裡標「推定」的地方，都是官方手冊沒寫清楚、先取了合理預設值。拿到實機時照這張表逐項按一次，對了就打勾，不對就把實際行為寫在後面，回頭修 `PANEL-PARITY-CHECKLIST.md` 的對應列。

- 來源：`PANEL-AUDIT-2026-12-12.md` 第三節 #1–15，加上 `PANEL-PARITY-CHECKLIST.md` P1–P7 備註裡的推定值
- 括號內是 checklist 列號或稽核第三節編號
- 核對時只看、只按面板，不需要也不應該從 Studio 對實機寫入任何東西

## 稽核第三節（手冊未載）

- [ ] FADER 12 個參數的名稱與 Pad 對應：Studio 用 `LEVEL PITCH TIME／LPF HPF →FX／ATK REL PAN／TUNE VEL MOD`，依 Pad 7 8 9／4 5 6／1 2 3／. 0 ENTER 排列（三 #1，10.2）
- [ ] 推桿切參數時螢幕的三字代碼（三 #2）
- [ ] 12 個 punch-in 效果各是什麼、對哪顆 Pad。手冊只寫到 FX＋1＝beat repeat 與 tape stop（三 #3，11.4，B13）
- [ ] KEYS 預設是半音階還是音階內、音階清單、KEYS＋Pad 移調的確切效果（三 #4，B3）
- [ ] KEYS 模式 Pad 的音高排列方向。Studio：從 `.` 排到 `9`，C3＝原音高（三 #5）
- [ ] Swing 的範圍與顯示。Studio：50–75（三 #6）
- [ ] 音量旋鈕的行為與螢幕顯示（三 #7，1.10）
- [ ] 各模式螢幕字樣：Snd／Edt／Cmt／SHF／C-b／PAd／F-1／oUt／Ers／rEc 等（三 #8）
- [ ] Pattern 長度的螢幕顯示。Studio 顯示小節數，不用 `LN.2`（三 #9）
- [ ] −／+「adjust tempo」在哪個模式有效（三 #10）
- [ ] RECORD arm 後直接敲 Pad（沒按 PLAY）的結果（三 #11，2.6）
- [ ] SHIFT＋− 按一次是退一小節還是直接回 1.1.1。Studio：一次一小節、按住連續退（三 #12，4.7，B14）
- [ ] GROUP 的 MIDI 音域 C2–B5 與 Pad 的 MIDI note 對應（三 #13，14.2 對照表）
- [ ] 出廠專案 1–5 有示範曲、6–9 為空（三 #14）
- [ ] system 代碼 100／101／102、110–126 各自的設定內容（三 #15）

## P1：模式、TEMPO、TIMING

- [ ] 螢幕字樣 `LoC`／`FrE`／`LP`／`Err`／`---`，TIMING 的 `16t` 等
- [ ] tap tempo 的判定窗口。Studio：2 秒內連點，取最近 4 個間隔（7.2）
- [ ] TEMPO 模式 Y（節拍器音量）的範圍。Studio：0–100（7.4）

## P2：錄音、逐格、擦除、SHIFT＋GROUP

- [ ] ERASE＋Pad／ERASE＋GROUP 要按住多久才出現 TRK／PTN。Studio：約 1 秒（3.3、3.4）
- [ ] SHIFT＋C 連按兩次（整個 pattern）的時間窗。Studio：1.5 秒（4.3）
- [ ] −／+ 按住連續移動的速度。Studio：400 ms 後每 110 ms
- [ ] RECORD→−／+ 改長度的有效期間；加長時補空小節（2.6）
- [ ] RECORD→SHIFT＋PLAY 是否也有 count-in（2.5）
- [ ] 覆寫錄音（RECORD→ERASE→+）清掉的範圍（2.10）
- [ ] 螢幕字樣 TRK／PTN／COr／SEt／nEU／Und／CoP／PAS

## P3：KEYS、note repeat、琶音

- [ ] 八度範圍。Studio：1–5
- [ ] 螢幕字樣 `o 4`／`S.01`／`rPt`／`ArP`；升記號顯示方式
- [ ] 放開 TIMING 時，沒鎖住的連打是否停止
- [ ] 外接 MIDI 鍵盤的音如何對到移調。Studio：音 N 移 N−C3 半音

## P4：推桿、音量、automation

- [ ] 各參數的預設位置。Studio：LEVEL 80，PITCH／TIME／REL／PAN／TUNE 置中，LPF、HPF 全開，VEL 100，→FX／ATK／MOD 0
- [ ] 數值曲線。Studio：LPF／HPF 20 Hz–20 kHz 對數，PITCH ±12 半音，TUNE ±1 半音，ATK 0–0.5 秒，REL ×¼–×4
- [ ] 專案音量預設值。Studio：100
- [ ] ERASE＋FADER 時 `DEL` 何時出現；ERASE＋FADER＋Pad 停止時是否要等 2 秒（3.7、3.9）
- [ ] FX 模式時推桿是否就是 →FX 同一個值
- [ ] 推桿 LEVEL 預設 80＝原音量（1.11）

## P5：SOUND、sound edit、MAIN、scene、song

- [ ] 聲音編號分類。Studio：kick 1–、snare 100–、hat 200–、perc／tom 300–、bass 400–、melodic 500–、FX 600–（5.2）
- [ ] SOUND 模式 X／Y 的範圍。Studio：AMP 0–100，PTC ±12（5.6）
- [ ] sound edit 頁名字樣 Snd／trI／EnV／tIM／MId／MUt（5.7）
- [ ] pan ±50；trim、attack、release 的刻度（5.8–5.10）
- [ ] time 頁範圍。Studio：BPM 40–240，BAR 1–16（5.11）
- [ ] midi 頁 root note 預設。Studio：60＝C3（5.12）
- [ ] mute group：每組各一個？（5.13）
- [ ] SOUND 模式按住 Pad 多久顯示名稱。Studio：450 ms（5.5）
- [ ] 按住 MAIN＋數字：一位數＝專案、兩位數＝scene？（6.3、6.4）
- [ ] song editor 用 MAIN 離開（6.8）
- [ ] 拍號範圍。Studio：每小節 1–16 拍，單位 2／4／8／16（6.10）
- [ ] 螢幕字樣 One／HEY／LEG／bPM／bAr／rEV／In／oUt／SAV／CrP／P.6／CUt／InS／LP

## P6：FX、punch-in、solo、output、SAMPLE、CHOP

- [ ] 停止時能不能進 FX 模式
- [ ] 效果與來源的螢幕字樣：dLY／rEV／dST／CHO／FLT／CMP、MIC／LIN／StE／L／r／RSP／USb、HF、StP、CHP、EqL／Atk、S-AC
- [ ] 各 FX 參數的預設值與曲線
- [ ] solo 是否只在按住 FX 期間有效（B7）
- [ ] sidechain 頁：− 回 output、壓低長度 50–800 ms、形狀的定義
- [ ] SAMPLE 短按（< 250 ms）＝試聽
- [ ] 輸入音量（±4 倍）與門檻曲線
- [ ] hands-free 取樣小節數範圍。Studio：1–16
- [ ] CHOP：片數 2–12、預設 12、鋪 Pad 順序 7 8 9／4 5 6／1 2 3／. 0 ENTER
- [ ] tempo match 範圍。Studio：60–180

## 通用

- [ ] 滑鼠長按鎖定是 Studio 自己的近似（≥ 400 ms、螢幕 `HLd`）。實機沒有這個，不必核對，只是提醒教學裡「長按」的說法只適用 Studio
