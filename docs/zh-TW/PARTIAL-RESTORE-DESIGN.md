# 部分還原：設計與演練（dry-run）

> **狀態：只有設計＋演練。** 本 repo 沒有任何把備份寫回 EP-133 的程式路徑，介面上也沒有「還原」按鈕；
> 只有一個標明「演練，不會寫入」的報告檢視。要真的寫入，必須另開一支 PR、經過真機驗證流程，本文件只是那支 PR 的規格。

程式：`apps/studio/src/domain/device-projects/restore-plan.ts`
- `planRestore(backup, deviceSnapshot, items)`：純函式，輸出步驟清單、被擋下的項目與原因、會寫入的路徑。
- `dryRunRestore(backup, source, items)`：用只讀的 `DryRunSource`（只有 `listSampleSlots`、`readProject` 兩個讀取方法，**沒有寫入方法**）把計畫套在記憶體副本上，回報每個路徑的前後大小與讀回比對結果；`wroteToDevice` 恆為 `false`。
- 測試：`__tests__/restore-plan.test.ts`（假 transport 只被呼叫讀取方法、裝置端資料不變、組出的 project 除新增 pattern 外其他 member 逐 byte 相同）。

參考：[CrabbTech/ko-bridge](https://github.com/CrabbTech/ko-bridge)（MIT）公開說明的做法——「每次寫 project 前先存 checkpoint，寫後讀回逐 byte 比對，再讓機器重新載入」。本設計沿用這個原則，未取用其程式碼。格式與安全規則依 [kmorrill/ep-series-sysex](https://github.com/kmorrill/ep-series-sysex)（MIT）`docs/project-format.md` 的 Safety invariants。

## 可以還原的東西（v1 範圍）

| 項目 | 來源 | 目標 | 條件 |
|---|---|---|---|
| 一個 pattern | 備份中某 project 的 `patterns/xNN` | 機器上指定 project 的指定 pattern 編號 | 目標 pattern **必須是空的**（不存在或 0 筆記錄） |
| 一個 sample | 備份中某 slot 的 WAV | 機器上指定 slot | 目標 slot **必須是空的** |

不在 v1：pad 指派、scenes、settings、fx_settings、整個 project 覆蓋、覆寫非空 slot。

## 流程（每個項目各自一輪）

1. **確認目標仍為空**：開始前重新讀機器目錄，目標 slot／pattern 若已不是空的就整項停止（使用者可能在計畫產生後動過機器）。
2. **checkpoint-read**：把目標讀出來存檔。
   - pattern：讀整個 `/projects/PNN.tar`，存成 `checkpoints/PNN-<時間>.tar`，並記下 CRC-32。
   - sample：讀 slot 的目錄資訊（應為空），存下這份清單當作「原本是空的」的證據。
3. **compose**（只限 pattern）：以讀出的 TAR 為底，只新增 `patterns/xNN` 一個 member，其餘 member 原樣保留、順序不變；**不動 `scenes`**（避免 scene 指到不存在的 pattern，invariant 4）。正式實作要以原始 512-byte 區塊拼接，連 header 都保持原樣；dry-run 版本會重寫 header，只保證 member 內容相同。
4. **寫入前檢查**：pattern header byte 0 必須為 0（invariant 1，否則會卡死 FILE 子系統）；記錄數 ≤255；fader 自動化值 0…32767（invariant 5）；未知類型的記錄原樣複製並在報告中列出。
5. **write**：pattern 走整個 project archive 寫入（FILE protocol 沒有單一 member 寫入）；sample 上傳到指定的空 slot。
6. **readback-verify**：寫完立刻讀回，與寫入內容逐 byte 比對（sample 另比 CRC-32）。
7. **rollback-on-failure**：比對不符或任何錯誤：
   - pattern：把 checkpoint 寫回，再讀回比對一次；仍不符就停止所有後續項目，提示使用者保留 checkpoint 檔並重新開機。
   - sample：刪除剛寫入的 slot，讀目錄確認它回到空的。
8. **重新載入**：pattern 成功後讓機器重新載入該 project（ko-bridge 的做法）。播放與檔案傳輸之間保持間隔。

## 計畫函式的輸出（演練報告顯示的內容）

- `steps`：依序的 `checkpoint-read → compose → write → readback-verify → rollback-on-failure`，每一步標明碰到的路徑（`/projects/P03.tar`、`/sounds/042`）與說明。
- `blocked`：被擋下的項目與原因（目標非空、備份裡沒有、project 尚未讀取、header byte 0 非 0、編號超出範圍、同一計畫內重複占用同一目標）。
- `warnings`：例如「pattern 只還原音符，播放時用的是**目標** project 該 group 的 pad 音色」、未知記錄會原樣複製。
- `writes`：真的執行時會寫入的所有路徑。演練報告以這份清單讓使用者確認影響範圍。

## 介面

裝置專案模組內的「還原演練」區塊：選來源 pattern、目標 project 與 pattern 編號，或來源 sample 與目標 slot，按「產生演練報告」。演練以**同一份備份**模擬機器現況（不連接機器），標題固定顯示「演練，不會寫入」。

## 尚未解決、正式實作前要先驗證的

- 寫入後機器重新載入 project 的時機與方法（reload 指令、是否需要切換 project）。
- pattern 引用的 pad 若指向機器上不存在的 sample slot，播放會無聲；是否要在計畫中自動加入 sample 項目（v1 只提示，不自動加）。
- 多個項目時是否要「全部成功才算成功」的交易語意；v1 是逐項獨立、失敗即停。
- 27-byte pad 記錄與 2.0.5 時代 `scenes` 不可移植等問題，v1 因為不碰 pad／scenes 而避開，擴大範圍時要處理。
