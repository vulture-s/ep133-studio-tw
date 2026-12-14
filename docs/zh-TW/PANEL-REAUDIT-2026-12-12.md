# EP-133 面板模擬複稽（feat/panel-parity）

- 複稽日：2026-12-12　分支：`feat/panel-parity`（唯讀；沒改檔、沒 build、沒跑 App、沒碰實機、沒跑測試）
- 規格：`docs/zh-TW/PANEL-AUDIT-2026-12-12.md`（119 列＋A1–A22、B1–B16、C）
- 做法：逐檔讀完 `panel-machine.ts`、`p2`–`p6-rules.ts`、`Ep133Unit.tsx`、`p5-effects.ts`、`editor-store.ts` 的 diff、zh-TW 的 `panel.status`／`controls` 全段；重抓官方手冊 functions 與 modes 兩頁核對原文。checklist 只當線索，判定以程式為準。
- 檔案代號（路徑皆在 `apps/studio/src/` 下）：
  - **PM** = `components/beat/panel/panel-machine.ts`
  - **P2**…**P6** = `components/beat/panel/p2-rules.ts` … `p6-rules.ts`
  - **U** = `components/beat/Ep133Unit.tsx`
  - **E5** = `components/beat/panel/p5-effects.ts`
  - **ES** = `stores/editor-store.ts`
  - **PS** = `audio/panel-sampler.ts`　**FX** = `audio/fx-engine.ts`
  - **TW** = `i18n/locales/zh-TW.ts`　**VE** = `domain/learn/verify-engine.ts`
- 判定：對齊／近似-合格（UI 或文件有標近似，差異寫得老實）／近似-未標（沒標，或標籤寫的跟程式現況不符）／未對齊／不可能-理由成立／不可能-理由不成立

## 一、119 列

| # | 原判定 | 現況判定 | 依據 | 備註 |
|---|---|---|---|---|
| 1.1 GROUP 單按 | ✅ | 對齊 | PM:1152–1157；U:672–675 | 沒退步。SHIFT 鎖定時按 GROUP 會走 SHIFT＋A–D（見 4.1） |
| 1.2 Pad 單按 | ✅ | 對齊 | PM:1146–1151；U:513–536 | 沒退步 |
| 1.3 Pad 當數字鍵 | ❌ | 近似-未標 | PM:849–882；P5:293–311、618–649；P2:601–620 | BPM／聲音編號／專案／scene／pattern 編號都有。**system 代碼沒做**：SYSTEM 模式只有進入那一條規則（P2:477–485），沒有任何數字輸入。checklist 標 done，備註寫「屬 P6」但 P6 沒做 |
| 1.4 Pad 力度 | 🔀 | 近似-合格 | U:202–214；TW:1034 | |
| 1.5 −／+ | 🔀 | 對齊 | PM:1027–1040、1098–1110；P2:279–309；P5:214–230、316–332；P6:250–267、529–566、685–702 | MAIN 播放中按 −／+ 顯示「尚未模擬」（PM:1113–1119） |
| 1.6 SHIFT | 🔀 | 近似-合格 | PM:1353–1356、1379–1388；TW:775 | |
| 1.7 X 旋鈕 | 🔀 | 近似-合格 | PM:763–822；P5:421–486；P6:805–844 | MAIN X 只顯示（TW:765 有標） |
| 1.8 Y 旋鈕 | 🔀 | 近似-未標 | PM:986–995；TW:766 | MAIN Y 的狀態列寫「佔位：FX 尚未模擬」，但 P6 已經有 FX；這個值仍沒接到任何聲音。標籤跟現況不符 |
| 1.9 SHIFT＋X／Y 微調 | ⚠️ | 對齊 | U:1354–1356、1449、1476 | |
| 1.10 音量旋鈕 | ⚠️ | 近似-合格 | U:1048–1051；TW:857、965–967 | 推定有標 |
| 1.11 推桿預設 LEVEL | ❌ | 對齊 | P4:282–291；U:1010–1020 | 只作用在瀏覽器音源；接實機時 Pad 走實機發聲，推桿聽不出差別 |
| 1.12 PLAY | ✅ | 對齊 | P2:144–153；U:692–701 | 沒退步。song editor 裡 PLAY 從選定位置播放未做（checklist P5 備註有寫） |
| 1.13 RECORD 單按 | ⚠️ | 對齊 | P2:113–143 | |
| 2.1 RECORD → PLAY | ⚠️ | 對齊 | P2:88–97、642–662；U:703–713 | 4 拍 count-in；節拍器聲是瀏覽器 rim |
| 2.2 錄音中 PLAY | ⚠️ | 對齊 | P2:99–110、149 | |
| 2.3 錄音中 RECORD | ✅ | 對齊 | P2:138–140 | 沒退步 |
| 2.4 RECORD＋PLAY | 🔀 | 對齊 | P2:154–171 | |
| 2.5 RECORD → SHIFT＋PLAY | ❌ | 近似-合格 | P2:172–187；TW:817 | count-in 保留為推定 |
| 2.6 RECORD → −／+ | ❌ | 近似-合格 | P2:190–198、241–253；TW:785 | |
| 2.7 RECORD → SHIFT＋+ | ❌ | 對齊 | P2:199–220 | |
| 2.8 按住 RECORD＋−／+ | ❌ | 對齊 | P2:195 | |
| 2.9 overdub | ⚠️ | 近似-合格 | P2:362–374；TW:771 | 一律對齊格線 |
| 2.10 RECORD → ERASE → + | ❌ | 近似-合格 | P2:223–238；U:979–1005；TW:788 | 25 ms 輪詢清除 |
| 2.11 停止時 −／+ 逐格 | ❌ | 對齊 | P2:280–294 | |
| 2.12 停止時 RECORD＋Pad | ⚠️ | 對齊 | P2:375–388 | 滑鼠用 arm 代替按住（TW:778 有標） |
| 2.13 RECORD＋推桿 | ❌ | 近似-合格 | P4:292–319；U:836–845；TW:850 | |
| 3.1 ERASE 單按 | 🔀 | 對齊 | P2:457–473 | |
| 3.2 播放中 ERASE＋Pad | ❌ | 對齊 | P2:389–399；U:979–1005 | |
| 3.3 停止時 ERASE＋Pad 至 TRK | ❌ | 對齊 | P2:400–406、663–669 | 1 秒為推定 |
| 3.4 ERASE＋GROUP 至 PTN | ❌ | 對齊 | P2:496–508、670–676 | |
| 3.5 ERASE＋MAIN 2 秒 | ❌ | 近似-合格 | P5:682–698、942–956；TW:898–900 | TW:798 `eraseMainNotYet` 是沒人用的舊字串 |
| 3.6 ERASE＋SOUND | ❌ | 不可能-理由不成立（部分） | P2:486–494；TW:797 | 「絕不刪實機」成立。但「Studio 沒有機內 sample 庫」在 P5／P6 之後已不成立：Pad 現在有本機指定的聲音（E5:127–131）與本機錄音（P6 `sampleStop`），可以近似成「清掉這個 Pad 的本機樣本」。這是我的判斷，非手冊硬性要求 |
| 3.7 停止時 ERASE＋FADER | ❌ | 對齊 | P4:147–163、360–375 | |
| 3.8 播放中 ERASE＋FADER | ❌ | 對齊 | P4:149–155、387–403；U:1039–1042 | |
| 3.9 ERASE＋FADER＋Pad | ❌ | 對齊 | P4:253–279 | |
| 3.10 SHIFT＋ERASE | 🔀 | 近似-合格 | P2:474–485；U:804–806；TW:799 | 沒有選單樹與代碼輸入，標籤有照實寫「開 Studio 設定頁」 |
| 4.1 SHIFT＋A | ❌ | 近似-合格 | P2:559–563；TW:800 | 實機是「找下一個空 pattern」，這裡是把編輯器目前的 pattern 換成空的（可 undo）。滑鼠 SHIFT 鎖定後誤按 GROUP A 會清掉未存內容 |
| 4.2 SHIFT＋B | ❌ | 近似-合格 | P2:564–571；TW:801 | |
| 4.3 SHIFT＋C | ❌ | 對齊 | P2:513–533 | |
| 4.4 SHIFT＋D | ❌ | 對齊 | P2:535–544；U:764–773 | |
| 4.5 SOUND 模式 SHIFT＋C／D | ❌ | 對齊 | P5:526–594 | 只改本機聲音 |
| 4.6 按住 Pad＋SHIFT＋C／D | ❌ | 對齊 | P2:514–520、536 | |
| 4.7 SHIFT＋−／+ | ❌ | 對齊 | P2:295–309 | 推定讀法 |
| 4.8 SHIFT＋Pad＋−／+ | ❌ | 近似-合格 | P2:310–326；TW:809 | |
| 4.9 SHIFT＋X | ❌ | 近似-合格 | P2:327–341；TW:810 | |
| 4.10 SHIFT＋Y | ❌ | 近似-合格 | P2:342–356；TW:811 | |
| 4.11 SHIFT＋PLAY | ❌ | 近似-合格 | P2:172–187；TW:817 | |
| 5.1 SOUND 單按 | 🔀 | 對齊 | P5:182–194 | |
| 5.2 SOUND：Pad → −／+ | ❌ | 近似-合格 | P5:214–221、282–290；E5:127–131；TW:859、868 | |
| 5.3 SOUND＋數字 | ❌ | 對齊 | P5:293–311 | |
| 5.4 SOUND SHIFT＋−／+ | ❌ | 對齊 | P5:222–230 | |
| 5.5 SOUND 按住 Pad | ❌ | 對齊 | P5:247、926–941 | |
| 5.6 SOUND X／Y | ❌ | 近似-合格 | P5:252–275；TW:862–863 | |
| 5.7 SHIFT＋SOUND | 🔀 | 對齊 | P5:195–213、316–332 | |
| 5.8 sound 頁 | ❌ | 近似-合格 | P5:382–391 | |
| 5.9 trim 頁 | ❌ | 近似-合格 | P5:392–395、913–925；TW:873、883 | |
| 5.10 envelope 頁 | ❌ | 近似-合格 | P5:396–399；TW:875–876 | |
| 5.11 time 頁 | ❌ | 近似-合格 | P5:400–410；TW:877–879 | |
| 5.12 midi 頁 | ❌ | 近似-合格 | P5:411–414；TW:880 | |
| 5.13 mute group 頁 | ❌ | 對齊 | P5:343–352 | |
| 5.14 SHIFT＋SOUND 2 秒 | ❌ | 近似-合格 | P5:209、913–925；TW:882 | 從別的模式第一次按 SHIFT＋SOUND 並按滿 2 秒也會觸發存檔（無害） |
| 6.1 MAIN 單按 | ⚠️ | 對齊 | PM:961–975；P5:860–890 | |
| 6.2 MAIN X／Y | 🔀 | 近似-未標 | PM:976–995；TW:765–766 | X 的標籤正確；Y 同 1.8（標籤說 FX 尚未模擬） |
| 6.3 MAIN＋Pad 1–9 | ❌ | 近似-合格 | P5:618–636；E5:88–94；TW:890–891 | |
| 6.4 MAIN＋−／+／數字 | ❌ | 近似-合格 | P5:601–612、637–639、656–662 | 一位數＝專案、兩位數＝scene 為推定（TW:889 有標） |
| 6.5 GROUP＋−／+／數字 | ❌ | 近似-合格 | P2:589–621；U:807–835；TW:820 | 同時按多組未做 |
| 6.6 GROUP＋推桿 | ❌ | 對齊 | P4:336–352 | |
| 6.7 SHIFT＋MAIN | 🔀 | 近似-合格 | P5:663–681；E5:145–155；TW:897 | |
| 6.8 MAIN＋ENTER | ❌ | 近似-合格 | P5:641–648 | |
| 6.9 Song editor | ❌ | 近似-合格 | P5:733–814；E5:162–189 | |
| 6.10 MAIN＋TEMPO | ❌ | 近似-合格 | P5:699–728；TW:908 | |
| 7.1 TEMPO 單按 | 🔀 | 對齊 | PM:998–1026 | |
| 7.2 連點 TEMPO | ❌ | 對齊 | PM:1003–1023 | 2 秒窗口推定 |
| 7.3 TEMPO X | ⚠️ | 對齊 | PM:789–796、1041–1050 | |
| 7.4 TEMPO Y | ❌ | 近似-未標 | PM:1051–1060；P2:92、649；U:703–713；TW:764 | 狀態列寫「佔位：Studio 尚無節拍器」，但這個值現在決定 count-in 的節拍器音量；錄音進行中沒有節拍器。標籤跟現況不符（按鍵說明 TW:986 寫的「count-in 用」才是對的） |
| 7.5 TEMPO＋數字 | ❌ | 近似-合格 | PM:852–881；TW:761 | |
| 7.6 SAMPLE＋TEMPO | ❌ | 近似-合格 | P6:515–528、905–913；TW:948–949 | |
| 7.7 SHIFT＋TEMPO | 🔀 | 近似-合格 | P5:819–833、974–983；TW:909–911 | |
| 7.8 LOOP X／Y | ❌ | 近似-合格 | P5:444–466、834–847 | 只改面板上的區段 |
| 7.9 LOOP 中 TEMPO／MAIN | ⚠️ | 對齊 | P5:848–890、957–960 | |
| 8.1 TIMING 單按 | 🔀 | 對齊 | PM:1063–1071 | |
| 8.2 TIMING X | 🔀 | 對齊 | PM:1072–1081 | |
| 8.3 TIMING Y | ⚠️ | 近似-合格 | PM:1082–1097；TW:769 | |
| 8.4 TIMING −／+ | ❌ | 近似-合格 | PM:1098–1110；TW:771 | |
| 8.5 TIMING＋Pad | ❌ | 對齊 | P3:486–507、566–579；TW:833 | 紅線相關：見第五節 #1 |
| 8.6 TIMING → SHIFT＋Pad | ❌ | 對齊 | P3:508–534 | 同上 |
| 8.7 KEYS＋TIMING＋多 Pad | ❌ | 近似-未標 | P3:270–275；U:585；TW:836 | 行為對：oneshot／legato 才琶音。但狀態列寫「Studio 還沒有 play mode，所有聲音都當 oneshot」，P5 之後已不是事實 |
| 8.8 SHIFT＋TIMING | ❌ | 對齊 | P2:442–451 | |
| 8.9 correct 停止時 Pad | ❌ | 近似-合格 | P2:409–422；TW:815 | |
| 8.10 correct 播放中 Pad | ❌ | 近似-合格 | 同上 | |
| 8.11 correct Pad＋−／+ | ❌ | 近似-合格 | P2:423–441；TW:816 | |
| 9.1 Pad → KEYS | ❌ | 對齊 | P3:319–342、415–425；ES `auditionPadPitched` | |
| 9.2 KEYS＋−／+ | ❌ | 對齊 | P3:343–361 | 範圍推定 |
| 9.3 KEYS＋Pad | ❌ | 對齊 | P3:362–377 | |
| 9.4 KEYS＋X | ❌ | 對齊 | P3:378–393、542–547 | 只在工作階段保留（TW:828 有標） |
| 9.5 KEYS＋Y | ❌ | 對齊 | P3:65–79、394–414；TW:828 | 清單推定有標 |
| 9.6 KEYS 錄音／擦除 | ❌ | 近似-合格 | P3:426–482；TW:831–832 | |
| 9.7 MIDI 鍵盤 | ❌ | 近似-合格 | `panel/midi-keyboard.ts`；U:922–929 | 埠過濾與 SysEx 見第五節 |
| 10.1 FADER＋Pad | 🔀 | 對齊 | P4:234–252 | |
| 10.2 12 參數與 Pad 位置 | 未驗證 | 近似-合格 | `panel/fader-params.ts`；TW:839–840 | 推定有標 |
| 10.3 按住 FADER 看 automation | ❌ | 對齊 | P4:134–144、167–190；U:874–885 | |
| 10.4 推桿改參數 | ❌ | 近似-合格 | U:1010–1020；TW:842–843、1011 | |
| 10.5 SHIFT＋FADER | ❌ | 對齊 | P4:191–219 | |
| 10.6 SHIFT＋推桿 | ⚠️ | 對齊 | U:1601、1613 | |
| 10.7 FX 模式推桿 | ❌ | 近似-未標 | P4:320–335；U:1018；TW:844 | 狀態列寫「先記錄，等 FX 模擬後才聽得到」，但 P6 已經把它接到瀏覽器 FX。標籤跟現況不符 |
| 11.1 FX | ❌ | 對齊 | P6:239–249 | 停止時也能進為推定 |
| 11.2 FX −／+ | ❌ | 對齊 | P6:250–267 | |
| 11.3 FX X／Y | ❌ | 近似-合格 | P6:268–287；TW:914–916 | |
| 11.4 FX＋Pad | ❌ | 近似-合格 | P6:288–301；FX:143–156；TW:918 | |
| 11.5 FX＋GROUP | ❌ | 對齊 | P6:302–319、877–885 | |
| 11.6 SHIFT＋FX | 🔀 | 近似-合格 | P6:331–343、383–400；TW:922 | |
| 11.7 SHIFT＋FX → + | ❌ | 近似-合格 | P6:344–460；TW:926 | |
| 12.1 SAMPLE | 🔀 | 近似-合格 | P6:490–514；U:940–947 | |
| 12.2 sample 按住 Pad | ❌ | 近似-合格 | P6:581–595、887–904；PS:198–214 | 實際收音沒人驗過（VERIFY 報告也列為無法驗證） |
| 12.3 sample −／+ | ❌ | 近似-未標 | PS:22–30；P6:551–565 | 手冊 §10.1 列 9 種：mic、line in mono、line in stereo、resample mono、resample stereo、line in left、line in right、usb mono、usb stereo。程式只有 7 種（resample 與 usb 沒分 mono／stereo）。checklist 寫「手冊文字只數到 7 種→未驗證」與手冊原文不符。line／USB 標不可能的理由（網頁拿不到實機接口）成立 |
| 12.4 sample X／Y | ❌ | 近似-合格 | P6:567–580；TW:935–936 | |
| 12.5 SHIFT＋Pad | ❌ | 近似-合格 | P6:596–604、490–507 | |
| 12.6 hands-free PLAY／−／+ | ❌ | 近似-合格 | P6:529–550、605–638 | |
| 12.7 SHIFT＋SAMPLE | ⚠️ | 近似-未標 | P6:661–784（live chop 條件在 P6:738） | 自動切片、片數、equal／attack、X／Y 都有且標近似。live chop 要求 **pattern 播放中**才啟動；手冊寫的是「when in CHOP mode, press a pad to CHOP… keep pressing pads as the sample plays」，播放的是樣本不是 sequencer。停止時按 Pad 只會試聽，這個差異沒有標（原稽核表的「播放中」寫法也有歧義） |

## 二、A／B／C

| # | 原判定 | 現況判定 | 依據 | 備註 |
|---|---|---|---|---|
| A1 | 矛盾 | 對齊 | P3:319–342；TW:993–999 | |
| A2 | 矛盾 | 對齊 | PM:998–1026；TW:982–987 | |
| A3 | 矛盾 | 對齊 | P2:280–309 | |
| A4 | 矛盾 | 近似-合格 | P5:182–230；TW:969–975 | 本機樣本庫 |
| A5 | 矛盾 | 對齊 | P2:190–198；`LN.2` 全域 grep 無結果 | |
| A6 | 矛盾 | 對齊 | P3:486–507 | |
| A7 | 矛盾 | 對齊 | PM:1072–1081 | |
| A8 | 矛盾 | 對齊 | PM:1082–1097 | |
| A9 | 矛盾 | 近似-合格 | P2:442–451；TW:813–814 | |
| A10 | 矛盾 | 對齊 | P2:389–408；TW:1054–1058 | |
| A11 | 矛盾 | 對齊 | P4:234–252；TW:1001–1012 | |
| A12 | 矛盾 | 近似-合格 | P4:292–319；TW:1004 | |
| A13 | 矛盾 | 近似-合格 | P6:239–287 | |
| A14 | 矛盾 | 近似-合格 | P6:288–301；TW:1049–1051 | |
| A15 | 矛盾 | 近似-合格 | P6:661–702 | |
| A16 | 矛盾 | 近似-合格 | P5:819–833；TW:984–987 | |
| A17 | 矛盾 | 近似-合格 | P5:618–636；TW:980 | |
| A18 | 矛盾 | 對齊 | P2:295–309、677–685 | |
| A19 | 矛盾 | 對齊 | TW:1001–1007 | |
| A20 | 矛盾 | 對齊 | TW:1040–1042 | |
| A21 | 矛盾 | 對齊 | PM:1289–1293；TW:1019–1021 | |
| A22 | 矛盾 | 近似-合格 | U:1048–1051；TW:965–967 | |
| B1 | 不符 | 對齊 | TW:996–997；`KEYS + TIMING` grep 無結果 | |
| B2 | 不符 | 對齊 | TW:996–999 | |
| B3 | 不符 | 對齊 | TW:995 | 寫法保守，有標推定 |
| B4 | 不符 | 對齊 | TW:595、989–990 | |
| B5 | 不符 | 對齊 | TW:984–985 | |
| B6 | 不符 | 對齊 | 舊句 grep 無結果 | 新句內文沒逐行讀 |
| B7 | 不符 | 對齊 | 舊句 grep 無結果；TW:1049 | 同上 |
| B8 | 不符 | 對齊 | TW:971 | |
| B9 | 不符 | 對齊 | TW:971–973 | |
| B10 | 不符 | 對齊 | `FADER + FX` grep 無結果 | |
| B11 | 不符 | 對齊 | TW:1049 | |
| B12 | 不符 | 對齊 | 教材內「批量清理」grep 無結果 | |
| B13 | 不符 | 對齊 | TW:1051；FX:142–156 | |
| B14 | 不符 | 對齊 | TW:1017 | |
| B15 | 不符 | 對齊 | TW:1031；`builtin-curriculum.ts`:211、787 | |
| B16 | 正確 | 對齊 | — | 原本就對 |
| C1 | 問題 | 對齊 | VE:146–160；overlay 內 panel_combo 16 處、panel_sequence 6 處、virtual_control_action 剩 7 處 | 現在看按住集合與順序；仍不檢查面板有沒有產生效果 |
| C2 | 問題 | 對齊 | U:594–616（legacy 只剩 MAIN 切頁）；PM:998–1110 | 教學模式的操作會真的改到編輯器裡的 pattern（寫格、擦除、改長度），可 undo |
| C3 | 新增 | 對齊（未深驗） | checklist C3；`tutorial-locale.test.tsx` 存在 | 沒有逐則核對 101 則英文 |

## 三、計數

| 判定 | 119 列 | A／B／C（41 項） | 合計 |
|---|---|---|---|
| 對齊 | 56 | 32 | 88 |
| 近似-合格 | 54 | 9 | 63 |
| 近似-未標 | 8 | 0 | 8 |
| 未對齊 | 0 | 0 | 0 |
| 不可能-理由成立 | 0 | 0 | 0 |
| 不可能-理由不成立 | 1 | 0 | 1 |

合格（對齊＋近似-合格＋不可能-理由成立）：**151／160**（119 列中 110／119；A／B／C 41／41）。

近似-未標 8 列：1.3、1.8、6.2、7.4、8.7、10.7、12.3、12.7。

## 四、退步檢查

GROUP 切換、Pad 觸發、PLAY、錄音中 RECORD 退出四項都沒退步（各列依據見上表）。附帶觀察：

- SHIFT 用滑鼠鎖定後按 GROUP A，會把編輯器目前的 pattern 換成空白（P2:559–563）。行為有依據、可 undo，但比以前「GROUP 永遠只是切組」容易誤觸。
- 停止時螢幕在 MAIN 顯示 step 游標、TIMING 顯示格值，其他模式（SOUND、FX、SAMPLE…）閒置時顯示 BPM（U:494–501），不是該模式的值。

## 五、紅線（會不會送資料到實機）

（子任務的完整結果見檔尾「紅線與 i18n 補充」；下面是我自己讀到的。）

1. **note repeat 會對已連線的實機連續送 audition 指令。** 非 KEYS 模式的連打走 `auditionPad` effect（P3:254）→ `triggerPad`（U:648–649、534）→ `ES.auditionPad`，而它在 `connection.connected` 時送 `runCommand("audition", …)`。`audition` 本身是分支之前就有的路徑（點 Pad 試聽），但現在由計時器驅動：按住 TIMING＋Pad 每個音符間隔送一次；TIMING → SHIFT＋Pad 鎖住後離開 TIMING 模式仍持續送，直到手動解除（P3:508–534、566–579）。checklist P3 備註寫「連打的變調音也不會送到實機」只對 KEYS 模式成立。同一條路徑也被錄音寫入（P2:370、383）、timing correct（P2:418）、hands-free 取樣中的 Pad（P6:591）使用，這幾個都是一按一發。
2. 其餘新 effect 我讀到的都只動編輯器 store、song store、localStorage 與瀏覽器音源：`assignSound`／`setSoundParams`／`saveSounds`／`switchProject`（E5:127–141）、automation（U:836–848）、FX／取樣（P6 effects）。
3. `commitScene` 會呼叫 `savePattern()`（E5:147）→ `save_pattern` 指令。這是分支前 SHIFT＋MAIN 就有的行為。
4. PLAY／restart 走 `playWhat("pattern")`／`stopPlayback()`（U:692–701），是分支前就有的播放路徑。

## 六、其他發現

- zh-TW 的 `panel.status` 留有沒人用的舊字串：`eraseMainNotYet`（TW:798）、`soundCopyNotYet`（TW:818）。
- zh-TW 按鍵說明混用「採樣」與「取樣」（TW:969–971、1037–1039）；台灣用語是「取樣」。
- zh-CN 的 `panel.status` 仍有繁體字（`zh-CN.ts`:761「整數」）；`caa35d1` 只修了 controls 段。
- `tempo:press` 在按下時就算一次 tap（PM:998–1026）：已在 TEMPO 模式、2 秒內再按住 TEMPO 輸入數字，會先被 tap tempo 改一次 BPM，放開後才被輸入值蓋掉。

## 七、必須修（由重到輕）

1. **紅線：note repeat 對實機連續送 audition**（8.5／8.6；第五節 #1）。連打與鎖住的連打在接實機時應改走本機音源（像 KEYS 用的 `auditionPadPitched`），或在連線時停用並說明。
2. **12.3 取樣來源清單與手冊不符**：補成 9 種（resample mono／stereo、usb mono／stereo），並改掉 checklist「手冊只數到 7 種」的說法。
3. **1.3 system 代碼輸入沒做卻標 done**：實作 SYSTEM 模式的數字輸入（只顯示、不送實機），或把 1.3 改標 approx 並寫明缺這一項。
4. **標籤與現況不符（四處狀態列字串，en／zh-CN 對應字串一併檢查）**：
   - 7.4 `metronome`（TW:764）：改成「count-in 的節拍器音量；錄音中沒有節拍器（近似）」。
   - 1.8／6.2 `fxSend`（TW:766）：改成「只顯示，沒有接到聲音（Studio 沒有 live input 經過 FX）」。
   - 10.7 `faderFxSend`（TW:844）：改成「這組送進瀏覽器 FX 的量（近似）」。
   - 8.7 `arpeggio`（TW:836）：拿掉「還沒有 play mode」。
5. **12.7 live chop 的啟動條件**（P6:738）：改成 CHOP 模式下按 Pad 就開始（不要求 pattern 播放中），或在 UI 與 checklist 標明這是差異。
6. **3.6 的「不可能」理由過時**：改寫理由（只剩「不刪實機」這一條），或近似成清掉該 Pad 的本機樣本。
7. **zh-CN 的 panel 字串 174 則是繁體**（`zh-CN.ts` 的 `ep133.panel.status`／`knob`／`stickyHint`）：轉成簡體。
8. **註解與事實不符**（U:685–686、704 附近）：改成「連線時 `auditionPad` 與 `transport` 會送音符到實機」。
9. **寫死的英文字串**：U:767；`packages/hardware/src/ep133-unit.tsx`:877、895、915、1308、1327。
10. **教學模式下 SHIFT＋MAIN 會存進本機 library**（E5:147 沒看 `tutorialMode`）：比照舊路徑擋掉。
11. `midi-keyboard.ts`:18 的埠過濾補上 `teenage`，與 transport 一致。
12. 小項：清掉沒人用的 `eraseMainNotYet`、`soundCopyNotYet`；TW:971「採樣」改「取樣」。

## 八、沒有驗證的

- 沒跑任何測試、沒 build、沒開 App；checklist 與 VERIFY 報告裡的測試結果一律沒有重現。
- `builtin-curriculum.ts`、`chapter-overlays.ts`、`ep133-guide-data.ts` 的內文沒有逐行讀；A／B 項的文字面是靠 zh-TW 按鍵說明全段＋舊錯句 grep 不到來判定。
- 音訊引擎（`browser-synth.ts`、`fx-engine.ts`、`panel-sampler.ts`）只看了常數表與取樣入口，沒有核對每個效果的節點接法。
- `pattern-ops.ts`、`fader-automation.ts`、`fader-params.ts`、`sound-bank.ts`、`sound-edit.ts`、`p6-effects.ts` 沒讀本體，只看了呼叫端。
- 手冊只重抓 functions 與 modes 兩頁；play-and-record、effects、how-to、whats-new、system 沿用原稽核的摘錄。
- `PANEL-PARITY-VERIFY-2026-12-12.md` 與 `PANEL-NEEDS-DEVICE-CHECK.md` 沒有逐項對；「推定項目是否全數列入」沒有驗。
- en 與 zh-CN 的 `panel.status` 沒有逐條讀（缺 key 與語系混用交給子任務，結果見下）。

## 紅線與 i18n 補充（子任務結果；標「已核」的座標我自己重看過）

### 紅線

- 分支沒有新增 SysEx、MIDI output、fetch／XHR／WebSocket、USB／serial／HID、upload 或專案寫入指令；`apps/studio/src/api/` 底下沒有檔案被改（子任務 grep，未重跑）。
- 唯一會到實機的是既有的 note-on／off：`ES.auditionPad`（`stores/editor-store.ts`:345–353，已核）→ `audition` 指令 → `api/browser-studio-transport.ts`:1208–1209 `sendMidi([0x90 | ch, note, velocity])`（已核）。新增的觸發點：P2:370、383、418；P3:254（note repeat，已核）；P6:591。
- PLAY 路徑（`play`／`stop` 指令）新增的觸發點：count-in 結束、SHIFT＋PLAY、SAMPLE 模式 resample（P2:151／166／184／658、P6:631–632）。連線時會讓實機播 pattern 的音符，與原本按 PLAY 相同。
- 播放中載入 pattern 會重新排入播放（`editor-store.ts`:240–250 → :213），現在 `switchLocalProject`（E5:92–93）、`loadSceneIntoEditor`（E5:109）、`selectPattern`（U:828）都會走到。只有音符。
- `save_pattern` 只寫本機 library（`browser-studio-transport.ts`:1119–1128，已核），沒有 MIDI。SHIFT＋MAIN 的新路徑不看 `tutorialMode`，教學模式下也會存進本機 library（舊路徑 U:607 有擋）。
- **註解與事實不符**：U:685–686「Local only: none of these reach a device」（已核）。P2 的 `auditionPad` 與 `transport` 在連線時會到實機。
- `midi-keyboard.ts`:18 的埠過濾 regex 沒有 `teenage`（已核），實際使用的 transport（`browser-studio-transport.ts`:49）有。埠名只寫 "Teenage Engineering…" 的裝置不會被略過；影響是實機自己的 note-on 也會觸發本機 KEYS 聲音，不是外送。該檔只讀 `access.inputs`、`sysex: false`。
- 麥克風：`panel-sampler.ts`:207 `getUserMedia`，資料只進記憶體 buffer 與本機 Pad 樣本。`desktop/package.json`:42–45 只加了 macOS 麥克風權限字串。

### i18n

- en／zh-TW／zh-CN 的 key 沒有缺漏（分支新增 235 個 key，三邊都有）。
- **zh-CN 的 panel 字串是繁體**：新增或改動的 276 則 zh-CN 字串中 174 則含繁體字（`ep133.panel.status` 150、`panel.knob` 23、`stickyHint` 1），多數與 zh-TW 逐字相同。例：`zh-CN.ts`:944（已核）。
- zh-TW 分支改動的字串裡有一處「採樣」（TW:971）；另有 26 處是分支前就有的。
- 分支新增的寫死英文字串：U:767 `"SHIFT+D (clipboard empty)"`（已核）；`packages/hardware/src/ep133-unit.tsx`:1308、1327 `(meaning depends on the mode)`；:877 TEMPO 的 fallback title；:895、915 `(drag vertically)`。
- 近似／approx 標記三個語系各 83 則，一致。zh-TW 有 21 則帶「推定」；en 對應用 inferred／estimate／assumed／to verify on hardware，沒有缺標。
