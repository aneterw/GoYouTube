import { t } from "./i18n";
import type { MediaItem } from "./types";

export function sortByPublishedDesc(items: MediaItem[]): MediaItem[] {
  return [...items].sort((a, b) => {
    const at = a.publishedAt ? Date.parse(a.publishedAt) : NaN;
    const bt = b.publishedAt ? Date.parse(b.publishedAt) : NaN;
    const aValid = !Number.isNaN(at);
    const bValid = !Number.isNaN(bt);
    if (aValid && bValid) return bt - at;
    if (aValid) return -1;
    if (bValid) return 1;
    return 0;
  });
}

export function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatRelativeTime(iso: string): string {
  if (!iso) return "";
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (Number.isNaN(diffSec) || diffSec < 60) return t("timeJustNow");
  if (diffSec < 3600) return t("timeMinutes", { n: Math.floor(diffSec / 60) });
  if (diffSec < 86400) return t("timeHours", { n: Math.floor(diffSec / 3600) });
  if (diffSec < 2592000) return t("timeDays", { n: Math.floor(diffSec / 86400) });
  if (diffSec < 31536000) return t("timeMonths", { n: Math.floor(diffSec / 2592000) });
  return t("timeYears", { n: Math.floor(diffSec / 31536000) });
}
