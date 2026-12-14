/**
 * Tutorial text per UI locale (checklist C3).
 *
 * Every user-visible tutorial string must exist in English and zh-TW. The step text lives in
 * the built-in curriculum (zh / en markdown) and the chapter overlays (screen captions, theory
 * notes, demo labels: Simplified source + required `…En` twin).
 *
 * The only explicitly bilingual places where CJK may appear in the English UI:
 *  - the document-language toggle label「中文」(it names the other language);
 *  - the lesson body when an English-UI reader explicitly switches the document to 中文.
 * Overlay text always follows the UI locale, never the document language.
 */
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TutorialWorkbench } from "@/components/learn/TutorialWorkbench";
import { BUILTIN_GUIDE_CATALOG, getBuiltInTutorialMarkdown } from "@/domain/learn/builtin-curriculum";
import { CHAPTER_OVERLAYS, getChapterOverlay } from "@/domain/learn/chapter-overlays";
import { compileTutorialDocument } from "@/domain/learn/compiler";
import type { TutorialDocument, TutorialSection } from "@/domain/learn/types";
import type { LocaleId } from "@/i18n";
import {
  type GuideDocLang,
  localizeTutorialDocument,
  MISSING_EN_OVERLAY_TEXT,
  pickOverlayText,
} from "@/i18n/learn-titles";
import { useI18nStore } from "@/stores/i18n-store";
import { useLearnStore } from "@/stores/learn-store";

const CJK = /[㐀-鿿豈-﫿]/;
const SIMPLIFIED_ONLY = /鼠标|设置|软件|屏幕|录制|当前|长按|打击垫|锁住/;

function compileBuiltIn(id: string, docLang: GuideDocLang, locale: LocaleId): TutorialDocument {
  const entry = BUILTIN_GUIDE_CATALOG.find((e) => e.id === id);
  if (!entry) throw new Error(`no built-in chapter ${id}`);
  const docPath = docLang === "zh-CN" ? entry.zhPath : entry.path;
  const markdown = getBuiltInTutorialMarkdown(docPath);
  if (markdown === null) throw new Error(`no markdown for ${docPath}`);
  const children = BUILTIN_GUIDE_CATALOG.filter((e) => e.parent === id);
  const doc = compileTutorialDocument(markdown, entry, children, getChapterOverlay(id), docPath);
  return localizeTutorialDocument(doc, docLang, locale);
}

function overlayTexts(sec: TutorialSection): string[] {
  return [
    sec.screenPreview?.caption,
    sec.theoryNote?.title,
    sec.theoryNote?.body,
    ...(sec.demos ?? []).map((d) => d.label),
  ].filter((t): t is string => typeof t === "string");
}

describe("C3: tutorial overlay text has an English twin", () => {
  const steps = Object.values(CHAPTER_OVERLAYS).flatMap((o) =>
    (o.steps ?? []).map((s) => ({ chapter: o.chapterId, step: s })),
  );

  it("every caption / theory note / demo label has non-empty English with no CJK", () => {
    expect(steps.length).toBeGreaterThan(50);
    for (const { chapter, step } of steps) {
      const where = `${chapter} ${step.stepAnchor}`;
      const pairs: Array<[string, string]> = [];
      if (step.screenPreview) pairs.push([step.screenPreview.caption, step.screenPreview.captionEn]);
      if (step.theoryNote) {
        pairs.push([step.theoryNote.title, step.theoryNote.titleEn]);
        pairs.push([step.theoryNote.body, step.theoryNote.bodyEn]);
      }
      for (const demo of step.demos ?? []) pairs.push([demo.label, demo.labelEn]);
      for (const [zh, en] of pairs) {
        expect(en.trim(), where).not.toBe("");
        expect(en, `${where}: ${en}`).not.toMatch(CJK);
        // Markers survive translation: 近似 → approx., 推定 → assumed — verify on the unit.
        if (zh.includes("近似")) expect(en, `${where}: ${en}`).toMatch(/approx\./);
        if (zh.includes("推定") || zh.includes("待实机核对")) {
          expect(en, `${where}: ${en}`).toMatch(/assumed/);
          expect(en, `${where}: ${en}`).toMatch(/verify on the unit/);
        }
        // Button names stay in English in both languages.
        for (const key of [
          "MAIN",
          "SOUND",
          "RECORD",
          "PLAY",
          "KEYS",
          "TIMING",
          "FX",
          "SHIFT",
          "FADER",
          "ERASE",
          "SAMPLE",
          "TEMPO",
        ]) {
          if (new RegExp(`\\b${key}\\b`).test(zh))
            expect(en, `${where}: ${key}`).toMatch(new RegExp(`\\b${key}\\b`));
        }
      }
    }
  });

  it("en: every built-in chapter step (body, heading, caption, theory, demo) has no CJK", () => {
    for (const entry of BUILTIN_GUIDE_CATALOG) {
      const doc = compileBuiltIn(entry.id, "en", "en");
      expect(doc.title, entry.id).not.toMatch(CJK);
      expect(doc.introMarkdown, entry.id).not.toMatch(CJK);
      for (const sec of doc.sections) {
        for (const text of [sec.heading, sec.rawMarkdown, ...overlayTexts(sec)]) {
          expect(text, `${entry.id} ${sec.anchor}: ${text}`).not.toMatch(CJK);
        }
        expect(sec.screenPreview && "captionEn" in sec.screenPreview).toBeFalsy();
      }
    }
  });

  it("en UI with the document explicitly switched to 中文: overlay text is still English", () => {
    const doc = compileBuiltIn("7.1", "zh-CN", "en");
    const texts = doc.sections.flatMap(overlayTexts);
    expect(texts.length).toBeGreaterThan(10);
    for (const text of texts) expect(text).not.toMatch(CJK);
  });

  it("zh-TW: overlay text is Chinese in Taiwan wording; zh-CN keeps Simplified", () => {
    for (const id of Object.keys(CHAPTER_OVERLAYS)) {
      const tw = compileBuiltIn(id, "zh-CN", "zh-TW");
      const cn = compileBuiltIn(id, "zh-CN", "zh-CN");
      const twTexts = tw.sections.flatMap(overlayTexts);
      expect(twTexts.length, id).toBeGreaterThan(0);
      for (const text of twTexts) {
        expect(text, `${id}: ${text}`).toMatch(CJK);
        expect(text, `${id}: ${text}`).not.toMatch(SIMPLIFIED_ONLY);
      }
      expect(cn.sections.flatMap(overlayTexts).join("")).toMatch(CJK);
    }
    const tw71 = compileBuiltIn("7.1", "zh-CN", "zh-TW").sections[0];
    expect(tw71?.screenPreview?.caption).toContain("滑鼠");
    const cn71 = compileBuiltIn("7.1", "zh-CN", "zh-CN").sections[0];
    expect(cn71?.screenPreview?.caption).toContain("鼠标");
  });

  it("a missing English twin shows a visible English placeholder, never the Chinese source", () => {
    expect(pickOverlayText("按住 MAIN", undefined, "en")).toBe(MISSING_EN_OVERLAY_TEXT);
    expect(pickOverlayText("按住 MAIN", "  ", "en")).toBe(MISSING_EN_OVERLAY_TEXT);
    expect(MISSING_EN_OVERLAY_TEXT).not.toMatch(CJK);
    expect(pickOverlayText("鼠标", "mouse", "zh-TW")).toBe("滑鼠");
    expect(pickOverlayText("鼠标", "mouse", "zh-CN")).toBe("鼠标");
  });
});

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("C3: rendered tutorial in the English UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}), text: async () => "" }),
    );
    if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};
    useI18nStore.getState().setLocale("zh-CN");
    useLearnStore.getState().resetLearnState();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useI18nStore.getState().setLocale("zh-CN");
  });

  it("switching the UI to en moves the lesson to English and every overlay chapter renders without CJK", async () => {
    render(<TutorialWorkbench />);
    expect(await screen.findByText("1. 选一个空白工程（P.06–P.09）")).toBeInTheDocument();

    act(() => useI18nStore.getState().setLocale("en"));
    expect(useLearnStore.getState().docLang).toBe("en");
    expect(await screen.findByText("1. Select an Empty Project (P.06–P.09)")).toBeInTheDocument();

    act(() => useLearnStore.getState().setViewMode("full"));
    for (const id of Object.keys(CHAPTER_OVERLAYS)) {
      act(() => useLearnStore.getState().selectChapter(id));
      // The 中文 / EN document toggle is the one deliberate CJK label.
      const text = (document.body.textContent ?? "").replaceAll("中文", "");
      expect(text, `chapter ${id}`).not.toMatch(CJK);
      const caption = useLearnStore.getState().screenPreview?.caption ?? "";
      expect(caption, `chapter ${id} screen caption`).not.toMatch(CJK);
    }
  });

  it("zh-TW UI still shows the Chinese overlay text", async () => {
    act(() => useI18nStore.getState().setLocale("zh-TW"));
    render(<TutorialWorkbench />);
    expect(await screen.findByText(/選一個空白專案|選一個空白工程/)).toBeInTheDocument();
    expect(useLearnStore.getState().screenPreview?.caption).toMatch(/滑鼠/);
    act(() => useLearnStore.getState().setViewMode("full"));
    expect(await screen.findByRole("button", { name: /示範：經典四踩/ })).toBeInTheDocument();
  });
});
