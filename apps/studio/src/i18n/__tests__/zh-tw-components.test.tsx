import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SampleCatalog } from "@/audio/sample-catalog";
import { SampleBankBody } from "@/components/shell/SampleBankDrawer";
import { formatControlGuideText } from "@/domain/learn/control-registry";
import type { GuideCatalogEntry } from "@/domain/learn/types";
import { pick } from "@/i18n";
import { guideDocLangForLocale, guideEntryTitle } from "@/i18n/learn-titles";
import { zhTWMessages } from "@/i18n/locales/zh-TW";
import { toZhTW } from "@/i18n/zh-tw-text";
import { useI18nStore } from "@/stores/i18n-store";
import { useSampleBankStore } from "@/stores/sample-bank-store";

const CATALOG: SampleCatalog = {
  version: 1,
  samples: [],
  kits: [
    {
      id: "ep133-default",
      name: "EP-133 Mixed Studio",
      nameZh: "EP-133 混合工作室",
      description: "Balanced kit",
      descriptionZh: "均衡的真实鼓组",
      roles: {},
      pads: {},
    },
  ],
};

describe("zh-TW inline component text", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      (query: string) =>
        ({
          matches: false,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    useI18nStore.getState().setLocale("en");
  });

  it("renders SampleBankDrawer in Taiwan Traditional Chinese", () => {
    useI18nStore.getState().setLocale("zh-TW");
    useSampleBankStore.setState({ catalog: CATALOG, activeKitId: "ep133-default", loading: false });
    render(<SampleBankBody docked />);
    expect(screen.getAllByText(zhTWMessages.sampleBank.title).length).toBeGreaterThan(0);
    expect(screen.getAllByText("EP-133 綜合工作室").length).toBeGreaterThan(0);
    expect(screen.queryByText("EP-133 混合工作室")).toBeNull();
    expect(screen.queryByText("EP-133 Mixed Studio")).toBeNull();
  });

  it("pick() selects the value for each locale", () => {
    const v = { en: "Play", zhCN: "播放", zhTW: "播放 TW" };
    expect(pick("en", v)).toBe("Play");
    expect(pick("zh-CN", v)).toBe("播放");
    expect(pick("zh-TW", v)).toBe("播放 TW");
  });

  it("formats control guide text with Taiwan verbs", () => {
    const controls = [
      { id: "SHIFT", intent: "hold" },
      { id: "TIMING", intent: "press" },
    ] as Parameters<typeof formatControlGuideText>[0];
    expect(formatControlGuideText(controls, "zh-TW")).toMatch(/^按住 .+ \+ 點選 /);
    expect(formatControlGuideText(controls, "zh-CN")).toMatch(/^按住 .+ \+ 点按 /);
  });

  it("uses the Chinese guide documents but shows Taiwan titles under zh-TW", () => {
    expect(guideDocLangForLocale("zh-TW")).toBe("zh-CN");
    expect(guideDocLangForLocale("zh-CN")).toBe("zh-CN");
    expect(guideDocLangForLocale("en")).toBe("en");
    const entry = {
      id: "7.2",
      title: "Sequencing a beat from scratch",
      zhTitle: "从零开始，用步进音序写节拍",
    } as GuideCatalogEntry;
    expect(guideEntryTitle(entry, "zh-CN", "zh-TW")).toBe("從零開始，用逐格音序寫節拍");
    expect(guideEntryTitle(entry, "zh-CN", "zh-CN")).toBe("从零开始，用步进音序写节拍");
    expect(guideEntryTitle(entry, "en", "zh-TW")).toBe("Sequencing a beat from scratch");
  });

  it("converts Simplified guide titles to Taiwan terms", () => {
    expect(toZhTW("工程结构与快速上手")).toBe("專案結構與快速上手");
    expect(toZhTW("硬件接口与连接方式")).toBe("硬體介面與連接方式");
    expect(toZhTW("录音、步进编程、音阶键与擦除")).toBe("錄音、逐格編寫、音階鍵與擦除");
    expect(toZhTW("按住打击垫")).toBe("按住 Pad");
  });
});
