import type { SampleKitPreset } from "@/audio/sample-catalog";
import { type LocaleId, pick } from "@/i18n";
import { toZhTW } from "@/i18n/zh-tw-text";

/** Taiwan Traditional Chinese names for the built-in CC0 kits (catalog.json only ships Simplified). */
const KIT_TEXT_ZH_TW: Record<string, { name: string; description: string }> = {
  "ep133-default": {
    name: "EP-133 綜合工作室",
    description: "均衡的真實鼓組、原聲與合成貝斯、TX81Z 電鋼琴，以及世界打擊樂",
  },
  "boom-bap": {
    name: "Lo-Fi / Boom-Bap 復古街頭",
    description: "帶顆粒感的 Lo-Fi 鼓組、悶音小鼓、直立式鋼琴、顫音琴與黑膠底噪",
  },
  "acoustic-jazz": {
    name: "原聲爵士三重奏",
    description: "Overhead 收音的原聲爵士鼓、Flat Ride、低音大提琴、史坦威平台鋼琴與薩克斯風",
  },
  "electronic-808": {
    name: "808 / 909 電子合成器",
    description: "46.875 kHz 類比／FM 電子鼓、Acid／Reese 貝斯、合成主奏與電子音效",
  },
  "world-orchestral": {
    name: "世界民族與管弦樂",
    description: "定音鼓、達布卡鼓、卡林巴琴、越南箏、豎琴、管風琴、直笛與鑼",
  },
};

export function kitDisplayName(kit: SampleKitPreset, locale: LocaleId): string {
  return pick(locale, {
    en: kit.name,
    zhCN: kit.nameZh,
    zhTW: KIT_TEXT_ZH_TW[kit.id]?.name ?? toZhTW(kit.nameZh),
  });
}

export function kitDisplayDescription(kit: SampleKitPreset, locale: LocaleId): string {
  return pick(locale, {
    en: kit.description,
    zhCN: kit.descriptionZh,
    zhTW: KIT_TEXT_ZH_TW[kit.id]?.description ?? toZhTW(kit.descriptionZh),
  });
}
