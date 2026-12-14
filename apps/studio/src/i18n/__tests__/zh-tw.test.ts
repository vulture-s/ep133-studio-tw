import { afterEach, describe, expect, it, vi } from "vitest";
import { getGuideContent } from "@/domain/ep133-guide-data";
import { detectDefaultLocale, isLocaleId, localeFromLanguageTag, MESSAGES_BY_LOCALE } from "@/i18n";
import { enMessages } from "@/i18n/locales/en";
import { enNotifications, zhTWNotifications } from "@/i18n/locales/notifications";
import { zhTWMessages } from "@/i18n/locales/zh-TW";

// Same exemption as i18n.test.tsx: these are Partial<Record> label maps whose keys legitimately differ.
const PARTIAL_RECORD_PATHS = new Set([
  "sounds.controlGroups",
  "sounds.controlLabels",
  "sounds.engineLabels",
  "sounds.effectLabels",
]);

/** Recursively collects every key path; arrays are compared by length. */
function collectKeyPaths(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) return [`${prefix}[${obj.length}]`];
  if (obj === null || typeof obj !== "object") return prefix ? [prefix] : [];
  if (PARTIAL_RECORD_PATHS.has(prefix)) return [prefix];
  const entries = Object.entries(obj as Record<string, unknown>);
  if (entries.length === 0) return prefix ? [prefix] : [];
  return entries.flatMap(([key, val]) => collectKeyPaths(val, prefix ? `${prefix}.${key}` : key));
}

function collectStrings(obj: unknown): string[] {
  if (typeof obj === "string") return [obj];
  if (obj === null || typeof obj !== "object") return [];
  return Object.values(obj as Record<string, unknown>).flatMap(collectStrings);
}

describe("zh-TW locale", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("has exactly the same key structure as the en catalog", () => {
    expect(collectKeyPaths(zhTWMessages).sort()).toEqual(collectKeyPaths(enMessages).sort());
    expect(Object.keys(zhTWNotifications).sort()).toEqual(Object.keys(enNotifications).sort());
    expect(MESSAGES_BY_LOCALE["zh-TW"]).toBe(zhTWMessages);
    expect(zhTWMessages.meta).toEqual({ id: "zh-TW", label: "繁體中文", shortLabel: "繁" });
  });

  it("ships a guide with the same shape as en", () => {
    expect(collectKeyPaths(getGuideContent("zh-TW")).sort()).toEqual(
      collectKeyPaths(getGuideContent("en")).sort(),
    );
    expect(getGuideContent("zh-TW")).not.toBe(getGuideContent("zh-CN"));
  });

  it("contains no common mainland-only terms", () => {
    const banned =
      /视频|默认|软件|程序|信息|网络|用户|项目|质量|点击|教程|示例|内存|屏幕|鼠标|默認|軟件|網絡|用戶|項目|點擊|教程|示例|內存|屏幕|鼠標|迴圈|打擊墊|推子/;
    const texts = [
      ...collectStrings(zhTWMessages),
      ...collectStrings(getGuideContent("zh-TW")),
      ...collectStrings(zhTWNotifications),
    ];
    expect(texts.filter((t) => banned.test(t))).toEqual([]);
  });

  it.each([
    ["zh-TW", "zh-TW"],
    ["zh-Hant", "zh-TW"],
    ["zh-Hant-TW", "zh-TW"],
    ["zh-HK", "zh-TW"],
    ["zh-MO", "zh-TW"],
    ["zh-CN", "zh-CN"],
    ["zh-Hans", "zh-CN"],
    ["zh", "zh-CN"],
    ["en-US", "en"],
    ["ja-JP", "en"],
  ] as const)("detectDefaultLocale maps %s to %s", (tag, expected) => {
    vi.stubGlobal("navigator", { language: tag });
    expect(detectDefaultLocale()).toBe(expected);
    expect(localeFromLanguageTag(tag)).toBe(expected);
  });

  it("accepts zh-TW as a stored locale id", () => {
    expect(isLocaleId("zh-TW")).toBe(true);
    expect(isLocaleId("zh-Hant")).toBe(false);
  });
});
