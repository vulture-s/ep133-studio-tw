/**
 * P7 — tutorial / guide text follows the panel (A items) and the official manual (B items).
 * Each assertion names the audit row it guards.
 */
import { describe, expect, it } from "vitest";
import { getGuideContent } from "@/domain/ep133-guide-data";
import { getBuiltInTutorialMarkdown } from "@/domain/learn/builtin-curriculum";
import { CHAPTER_OVERLAYS } from "@/domain/learn/chapter-overlays";
import type { TutorialDocument } from "@/domain/learn/types";
import { localizeTutorialDocument } from "@/i18n/learn-titles";
import { enMessages } from "@/i18n/locales/en";
import { zhCNMessages } from "@/i18n/locales/zh-CN";
import { zhTWMessages } from "@/i18n/locales/zh-TW";
import { toZhTW } from "@/i18n/zh-tw-text";

const md = (lang: "zh" | "en", id: string) => {
  const text = getBuiltInTutorialMarkdown(`builtin/${lang}/${id}.md`);
  if (!text) throw new Error(`missing builtin/${lang}/${id}.md`);
  return text;
};
const allBuiltin = (lang: "zh" | "en") =>
  ["2", "3", "4", "7.1", "7.2", "8", "9", "10", "11", "12", "14.1"].map((id) => md(lang, id)).join("\n");
const guideText = (locale: "zh-CN" | "zh-TW" | "en") => JSON.stringify(getGuideContent(locale));
const controls = {
  en: enMessages.ep133.controls,
  "zh-TW": zhTWMessages.ep133.controls,
  "zh-CN": zhCNMessages.ep133.controls,
};
const overlayText = JSON.stringify(CHAPTER_OVERLAYS);

describe("P7 B items — text matches the manual", () => {
  it("B1 arpeggio = KEYS mode + hold TIMING + several pads, oneshot / legato only", () => {
    expect(md("zh", "14.1")).toMatch(/TIMING/);
    expect(md("zh", "14.1")).toMatch(/oneshot/);
    expect(md("en", "14.1")).toMatch(/legato/);
    for (const loc of ["en", "zh-TW", "zh-CN"] as const) {
      expect(controls[loc].keys.combo).toMatch(/TIMING/);
      expect(controls[loc].keys.combo).toMatch(/oneshot/);
      expect(guideText(loc)).toMatch(/oneshot/);
      expect(guideText(loc)).not.toMatch(/KEYS \+ TIMING"/);
    }
  });

  it("B2 KEYS: press a pad first, then KEYS; X = key, Y = scale", () => {
    expect(controls.en.keys.combo).toMatch(/Press a pad, then KEYS/);
    expect(controls["zh-TW"].keys.combo).toMatch(/先按 Pad 再按 KEYS/);
    expect(guideText("en")).toMatch(/Press a pad, then KEYS/);
    expect(guideText("zh-TW")).toMatch(/先按一個 Pad，再按 KEYS/);
  });

  it("B3 KEYS layout / scale default stays conservative (推定)", () => {
    expect(controls["zh-TW"].keys.body).toMatch(/推定/);
    expect(controls.en.keys.body).toMatch(/assumed/);
  });

  it("B4 BPM ranges: knob 60–180, typed 40–399 (no bare 40–240 knob claim)", () => {
    for (const loc of ["en", "zh-TW", "zh-CN"] as const) {
      expect(controls[loc].knobX.body).toMatch(/60–180/);
      expect(guideText(loc)).toMatch(/40–399/);
    }
    expect(controls.en.knobX.combo).not.toMatch(/40–240/);
  });

  it("B5 TEMPO Y = metronome; time signature is MAIN + TEMPO", () => {
    expect(controls.en.tempo.body).toMatch(/metronome/);
    expect(controls.en.tempo.body).toMatch(/MAIN \+ TEMPO/);
    expect(controls["zh-TW"].tempo.body).toMatch(/節拍器/);
    expect(guideText("zh-TW")).not.toMatch(/BPM 速度、拍號或節奏同步/);
  });

  it("B6 RECORD → PLAY count-in vs together", () => {
    expect(md("en", "9")).toMatch(/count-in/i);
    expect(md("zh", "9")).toMatch(/预备/);
  });

  it("B7 solo = hold FX + GROUP while playing", () => {
    expect(md("zh", "14.1")).toContain("| `FX` + `A`–`D` | Solo | 播放中按住");
    expect(controls.en.fx.combo).toMatch(/FX \+ GROUP = solo/);
  });

  it("B8 / B9 sound edit: 6 pages, envelope attack / release only, pitch is SOUND Y", () => {
    expect(controls.en.sound.body).toMatch(/6 Sound Edit pages/);
    expect(controls.en.sound.body).toMatch(/attack \/ release/);
    expect(controls["zh-TW"].sound.combo).toMatch(/6 頁/);
    expect(controls["zh-TW"].sound.combo).not.toMatch(/包絡\/音高編輯/);
  });

  it("B10 the FADER + FX row is gone", () => {
    expect(md("zh", "14.1")).not.toMatch(/FADER` \+ `FX/);
    expect(md("en", "14.1")).not.toMatch(/FADER` \+ `FX/);
  });

  it("B11 SHIFT + FX = output (master compressor, then sidechain)", () => {
    expect(controls.en.fx.combo).toMatch(/compressor/);
    expect(controls["zh-TW"].fx.combo).toMatch(/sidechain/);
  });

  it("B12 SHIFT + ERASE = system only; ERASE needs holding", () => {
    expect(controls.en.erase.combo).toMatch(/Hold ERASE/);
    expect(controls["zh-TW"].erase.combo).toMatch(/按住 ERASE/);
  });

  it("B13 punch-in: only FX + 1 beat repeat and tape stop are sourced", () => {
    for (const loc of ["en", "zh-TW", "zh-CN"] as const) {
      expect(guideText(loc)).toMatch(/beat repeat/);
    }
    expect(guideText("en")).toMatch(/to be checked on the unit/);
    expect(guideText("zh-TW")).toMatch(/待實機核對/);
    expect(overlayText).toMatch(/推定/);
  });

  it("B14 SHIFT + − moves one bar; hold to reach 1.1.1", () => {
    expect(controls.en.minus.combo).toMatch(/one bar back/);
    expect(guideText("en")).toMatch(/One Bar Back/);
    expect(guideText("zh-TW")).toMatch(/一次退一小節/);
    expect(guideText("zh-TW")).not.toMatch(/一鍵跳回/);
  });

  it("B15 pad velocity needs system 301", () => {
    expect(controls.en.pad.body).toMatch(/301/);
    expect(controls["zh-TW"].pad.body).toMatch(/301/);
    expect(md("en", "12")).toMatch(/301/);
  });
});

describe("P7 A items — text matches the panel", () => {
  it("A1 / A2 KEYS chapter: select a pad, then KEYS (no 'all pads label themselves')", () => {
    expect(guideText("en")).not.toMatch(/label themselves/);
    expect(md("en", "9")).toMatch(/KEYS/);
  });

  it("A11 / A19 FADER: hold FADER + pad, not click-to-cycle", () => {
    for (const loc of ["en", "zh-TW", "zh-CN"] as const) {
      expect(guideText(loc)).not.toMatch(
        /cycle LEVEL|循環切換推桿目標|循环切换推子目标|click FADER in Studio|點 FADER 切目標/,
      );
      expect(controls[loc].fader.body).toMatch(/FADER/);
    }
  });

  it("A18 step-bar: SHIFT + − wording in the workflow node", () => {
    expect(guideText("en")).toMatch(/hold SHIFT \+ − to step back to 1\.1\.1/);
  });

  it("A20 TIMING has 8 note intervals including 1/1 and 1/2", () => {
    for (const loc of ["en", "zh-TW", "zh-CN"] as const) {
      expect(controls[loc].timing.body).toMatch(/1\/1、1\/2|1\/1, 1\/2/);
      expect(guideText(loc)).toMatch(/1\/1(、|, )1\/2/);
    }
    expect(guideText("en")).not.toMatch(/Select 1\/8, 1\/8T, 1\/16, 1\/16T, or 1\/32 grid/);
  });

  it("hold-combos tell mouse users about the long-press hold", () => {
    expect(allBuiltin("en")).toMatch(/long-press/i);
    expect(allBuiltin("zh")).toMatch(/长按/);
    expect(controls.en.keys.studio).toMatch(/long-press KEYS/);
    expect(controls["zh-TW"].timing.studio).toMatch(/長按 TIMING/);
  });

  it("7.2 builtin no longer teaches the LN.x display", () => {
    expect(md("zh", "7.2")).not.toMatch(/LN\.\d/);
    expect(md("en", "7.2")).not.toMatch(/LN\.\d/);
    expect(overlayText).not.toMatch(/LN\.\d/);
  });

  it("project 1–5 demos are marked unverified", () => {
    expect(guideText("en")).toMatch(/not in the manual/);
    expect(guideText("zh-TW")).toMatch(/手冊未載/);
  });
});

describe("P7 zh-TW conversion of the Simplified built-in text", () => {
  it("phrase results are not re-converted by the char table", () => {
    expect(toZhTW("光标")).toBe("游標");
    expect(toZhTW("最后一公里")).toContain("公里");
    expect(toZhTW("跟着")).toBe("跟著");
    expect(toZhTW("当前格子")).toBe("目前格子");
    expect(toZhTW("单击一下")).toBe("點一下");
  });

  it("localizeTutorialDocument converts body, overlay captions and theory notes for zh-TW only", () => {
    const doc = {
      title: "录音",
      introMarkdown: "当前界面",
      sections: [
        {
          id: "x#1",
          heading: "按住 KEYS",
          rawMarkdown: "长按光标",
          theoryNote: { title: "说明", body: "鼠标长按" },
          demos: [{ label: "试听" }],
          screenPreview: { caption: "数码管显示" },
        },
      ],
    } as unknown as TutorialDocument;
    const tw = localizeTutorialDocument(doc, "zh-CN", "zh-TW");
    expect(tw.introMarkdown).toBe("目前畫面");
    expect(tw.sections[0]?.rawMarkdown).toBe("長按游標");
    expect(tw.sections[0]?.theoryNote?.body).toBe("滑鼠長按");
    expect(tw.sections[0]?.screenPreview?.caption).not.toMatch(/数/);
    expect(localizeTutorialDocument(doc, "zh-CN", "zh-CN")).toBe(doc);
  });

  it("the converted built-in zh text uses Taiwan wording", () => {
    const tw = toZhTW(allBuiltin("zh"));
    expect(tw).not.toMatch(/遊標|公裡|單擊|當前|跟着/);
  });
});
