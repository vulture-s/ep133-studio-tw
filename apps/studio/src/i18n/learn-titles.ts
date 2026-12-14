import type { GuideCatalogEntry, TutorialDocument } from "@/domain/learn/types";
import type { LocaleId } from "@/i18n";
import { toZhTW } from "@/i18n/zh-tw-text";

/** Guide documents only exist in Simplified Chinese and English. */
export type GuideDocLang = "zh-CN" | "en";

/** Chinese UI locales (zh-CN and zh-TW) both read the Chinese guide documents. */
export function guideDocLangForLocale(locale: LocaleId): GuideDocLang {
  return locale === "zh-CN" || locale === "zh-TW" ? "zh-CN" : "en";
}

/** Shows Chinese guide text in the UI script: Taiwan Traditional when the UI locale is zh-TW. */
export function localizeGuideText(text: string, docLang: GuideDocLang, locale: LocaleId): string {
  return docLang === "zh-CN" && locale === "zh-TW" ? toZhTW(text) : text;
}

export function guideEntryTitle(entry: GuideCatalogEntry, docLang: GuideDocLang, locale: LocaleId): string {
  if (docLang !== "zh-CN" || !entry.zhTitle) return entry.title;
  return localizeGuideText(entry.zhTitle, docLang, locale);
}

/** Shown in the English UI when an overlay string has no English twin (never the Chinese source). */
export const MISSING_EN_OVERLAY_TEXT = "(English text missing for this step)";

/**
 * Overlay text (screen caption, theory note, demo label) follows the UI locale, whatever the
 * document language: zh-CN = the Simplified source, zh-TW = the source converted to Taiwan
 * wording, en = the hand-written English twin. A missing twin shows a visible placeholder in
 * English instead of silently falling back to Chinese.
 */
export function pickOverlayText(zh: string, en: string | undefined, locale: LocaleId): string {
  if (locale === "en") return en?.trim() ? en : MISSING_EN_OVERLAY_TEXT;
  if (locale === "zh-TW") return toZhTW(zh);
  return zh;
}

/**
 * Resolves a compiled tutorial document for the UI locale.
 *
 * - Body text (title, intro, headings, step markdown) follows the document language the reader
 *   picked (中文 / EN); Chinese documents are converted to Taiwan wording when the UI is zh-TW.
 *   An English-UI reader who explicitly switches the document to 中文 sees Chinese body text by
 *   choice — that is the only place Chinese can appear in the English tutorial.
 * - Overlay text (theory notes, demo labels, screen captions) follows the UI locale via
 *   `pickOverlayText`, and the `…En` twins are dropped from the result.
 *
 * Runs after compiling, so control extraction (which reads the Simplified verbs) is unaffected.
 * zh-CN returns the document unchanged (the plain fields already hold the Simplified source).
 */
export function localizeTutorialDocument(
  doc: TutorialDocument,
  docLang: GuideDocLang,
  locale: LocaleId,
): TutorialDocument {
  if (locale === "zh-CN") return doc;
  const body = (text: string) => localizeGuideText(text, docLang, locale);
  const overlay = (zh: string, en: string | undefined) => pickOverlayText(zh, en, locale);
  return {
    ...doc,
    title: body(doc.title),
    introMarkdown: body(doc.introMarkdown),
    sections: doc.sections.map((sec) => {
      const note = sec.theoryNote;
      const preview = sec.screenPreview;
      return {
        ...sec,
        heading: body(sec.heading),
        rawMarkdown: body(sec.rawMarkdown),
        theoryNote: note
          ? { title: overlay(note.title, note.titleEn), body: overlay(note.body, note.bodyEn) }
          : undefined,
        demos: sec.demos?.map(({ labelEn, ...demo }) => ({ ...demo, label: overlay(demo.label, labelEn) })),
        screenPreview: preview
          ? {
              digits: preview.digits,
              activeMode: preview.activeMode,
              caption: overlay(preview.caption, preview.captionEn),
            }
          : undefined,
      };
    }),
  };
}
