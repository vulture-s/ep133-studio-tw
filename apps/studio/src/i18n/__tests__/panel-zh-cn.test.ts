import { describe, expect, it } from "vitest";
import { zhCNMessages } from "@/i18n/locales/zh-CN";
import { zhTWMessages } from "@/i18n/locales/zh-TW";

/** Characters that exist only in Traditional script (their Simplified forms differ). */
const TRADITIONAL_ONLY =
  "這個實機錄樣與鍵設種開關選擇組換啟還對應聲輸顯檔資邊體點擊時間範圍節變調轉圖層傳數認確請暫無單雙說讀寫";

const panelStrings = (m: typeof zhCNMessages): string[] => [
  ...Object.values(m.ep133.panel.status),
  ...Object.values(m.ep133.panel.knob),
  m.ep133.stickyHint,
  m.ep133.knobDragHint,
  m.ep133.clipboardEmpty,
];

describe("zh-CN panel strings are Simplified Chinese", () => {
  it("no status / knob / hint string has a Traditional-only character", () => {
    const bad = panelStrings(zhCNMessages)
      .map((text) => ({ text, chars: [...text].filter((ch) => TRADITIONAL_ONLY.includes(ch)) }))
      .filter((x) => x.chars.length > 0);
    expect(bad).toEqual([]);
  });

  it("the check itself catches Traditional text (zh-TW has plenty)", () => {
    const hits = panelStrings(zhTWMessages).filter((t) => [...t].some((ch) => TRADITIONAL_ONLY.includes(ch)));
    expect(hits.length).toBeGreaterThan(20);
  });

  it("zh-TW uses 取樣, not 採樣, in panel and key-guide text", () => {
    const all = JSON.stringify(zhTWMessages.ep133);
    expect(all).not.toContain("採樣");
  });
});
