import {
  type Ep133ControlDoc,
  type Ep133ControlId,
  enMessages,
  type HoverTipContent,
  type Messages,
  type TermTipContent,
} from "@/i18n/locales/en";
import { zhCNMessages } from "@/i18n/locales/zh-CN";
import { zhTWMessages } from "@/i18n/locales/zh-TW";

export type LocaleId = "zh-CN" | "zh-TW" | "en";
export type HoverTipId = keyof Messages["hoverTips"];
export type TermId = keyof Messages["terms"];
export type { Ep133ControlDoc, Ep133ControlId, HoverTipContent, Messages, TermTipContent };

export const MESSAGES_BY_LOCALE: Record<LocaleId, Messages> = {
  "zh-CN": zhCNMessages,
  "zh-TW": zhTWMessages,
  en: enMessages,
};

export const LOCALE_OPTIONS: ReadonlyArray<{ id: LocaleId; label: string; shortLabel: string }> = [
  { id: "zh-TW", label: zhTWMessages.meta.label, shortLabel: zhTWMessages.meta.shortLabel },
  { id: "zh-CN", label: zhCNMessages.meta.label, shortLabel: zhCNMessages.meta.shortLabel },
  { id: "en", label: enMessages.meta.label, shortLabel: enMessages.meta.shortLabel },
];

/** One string (or value) per supported locale, for inline UI text that lives outside the message catalogs. */
export interface LocalizedValue<T = string> {
  en: T;
  zhCN: T;
  zhTW: T;
}

export function pick<T>(locale: LocaleId, values: LocalizedValue<T>): T {
  if (locale === "zh-TW") return values.zhTW;
  if (locale === "zh-CN") return values.zhCN;
  return values.en;
}

export function isChineseLocale(locale: LocaleId): boolean {
  return locale === "zh-CN" || locale === "zh-TW";
}

export function isLocaleId(value: string | null | undefined): value is LocaleId {
  return value === "zh-CN" || value === "zh-TW" || value === "en";
}

const TRADITIONAL_CHINESE_PREFIXES = ["zh-tw", "zh-hant", "zh-hk", "zh-mo"] as const;

/** Maps a BCP 47 language tag to a supported locale. */
export function localeFromLanguageTag(tag: string | null | undefined): LocaleId {
  const lang = (tag ?? "").toLowerCase().replace(/_/g, "-");
  if (TRADITIONAL_CHINESE_PREFIXES.some((prefix) => lang.startsWith(prefix))) return "zh-TW";
  if (lang.startsWith("zh")) return "zh-CN";
  return "en";
}

export function detectDefaultLocale(): LocaleId {
  if (typeof navigator !== "undefined") {
    return localeFromLanguageTag(navigator.language);
  }
  return "en";
}
