import { api } from "./api";
import "./style.css";
import { HistoryEntry, MediaItem, ViewMode } from "./types";
import { escapeHtml, formatRelativeTime, sortByPublishedDesc } from "./utils";
import { getLanguage, languages, Lang, localizeError, setLanguage, t } from "./i18n";
import { Quit } from "../wailsjs/runtime/runtime";

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        opts: {
          videoId: string;
          host?: string;
          playerVars?: Record<string, number>;
          events?: { onStateChange?: (e: { data: number }) => void };
        }
      ) => { destroy?: () => void };
      PlayerState?: { ENDED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const state = {
  view: "search" as ViewMode,
  searchQuery: "",
  searchItems: [] as MediaItem[],
  searchNextToken: "",
  isLoadingSearch: false,
  channelId: "",
  channelName: "",
  channelItems: [] as MediaItem[],
  channelNextToken: "",
  isLoadingChannel: false,
  history: [] as HistoryEntry[],
  playSource: "search" as ViewMode,
  currentVideoId: "",
  sortNewestFirst: false,
  sessionRestored: false,
  gridError: "" as string,
  updateInfo: null as { latestVersion: string } | null,
};

let ytPlayer: { destroy?: () => void } | null = null;

const appRoot = document.getElementById("app")!;
appRoot.innerHTML = `
  <header class="topbar">
    <div class="topbar-left">
      <span class="brand">GoYouTube</span>
    </div>
    <div class="topbar-center">
      <div class="search-box" id="searchBox">
        <input id="searchInput" class="search-input" type="text" data-i18n-placeholder="searchPlaceholder" autocomplete="off" />
        <button id="clearInputBtn" class="search-clear-btn" type="button" data-i18n-title="clearSearch" hidden>×</button>
        <div id="historyDropdown" class="history-dropdown" hidden></div>
      </div>
      <button id="searchBtn" class="btn btn-primary" type="button" data-i18n="search"></button>
      <button id="sortBtn" class="btn sort-btn" type="button" aria-pressed="false" data-i18n="sortNewest" data-i18n-title="sortNewestTitle"></button>
    </div>
    <div class="topbar-right">
      <div class="lang-wrap">
        <button id="langBtn" class="btn lang-btn" type="button"></button>
        <div id="langDropdown" class="lang-dropdown" hidden></div>
      </div>
      <button id="updateBadgeBtn" class="update-badge" type="button" hidden></button>
      <button id="settingsBtn" class="btn" type="button" data-i18n="settings"></button>
    </div>
  </header>

  <section id="channelBar" class="channel-bar" hidden>
    <button id="globalBackBtn" class="btn" type="button" data-i18n="backToSearch"></button>
    <h2 id="channelTitle"></h2>
  </section>

  <main id="grid" class="grid"></main>
  <div id="scrollSentinel" style="height: 24px;"></div>

  <div id="playerModal" class="player-modal" hidden>
    <div class="player-toolbar">
      <button id="mpvBtn" class="btn" type="button" data-i18n="playWithMpv"></button>
      <button id="closePlayerBtn" class="btn btn-primary" type="button" data-i18n="closePlayer"></button>
    </div>
    <div class="player-stage">
      <div id="ytPlayerHost"></div>
    </div>
  </div>

  <div id="settingsModal" class="settings-modal" hidden>
    <div class="settings-card">
      <h3 style="margin-top:0;" data-i18n="settingsTitle"></h3>
      <div class="settings-version-row">
        <span id="versionLabel" data-i18n="versionLabel"></span>
        <span id="versionValue" class="settings-version-value">—</span>
      </div>
      <input id="apiKeyInput" class="search-input" type="password" data-i18n-placeholder="apiKeyPlaceholder" style="margin-top:14px;" />
      <div class="settings-language-row">
        <label id="languageLabel" for="languageSelect" data-i18n="languageLabel"></label>
        <select id="languageSelect" class="lang-select"></select>
      </div>
      <div id="settingsStatus" class="card-meta" style="margin-top:8px;min-height:18px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
        <button id="cancelSettingsBtn" class="btn" type="button" data-i18n="cancel"></button>
        <button id="saveSettingsBtn" class="btn btn-primary" type="button" data-i18n="save"></button>
      </div>
    </div>
  </div>

  <div id="updateModal" class="settings-modal" hidden>
    <div class="settings-card">
      <h3 style="margin-top:0;" data-i18n="updateTitle"></h3>
      <div id="updateModalInfo" class="card-meta"></div>
      <div id="updateStatus" class="card-meta" style="margin-top:8px;min-height:18px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
        <button id="cancelUpdateBtn" class="btn" type="button" data-i18n="cancel"></button>
        <button id="confirmUpdateBtn" class="btn btn-primary" type="button" data-i18n="confirmUpgrade"></button>
      </div>
    </div>
  </div>
`;

const searchInput = document.getElementById("searchInput") as HTMLInputElement;
const clearInputBtn = document.getElementById("clearInputBtn") as HTMLButtonElement;
const historyDropdown = document.getElementById("historyDropdown") as HTMLDivElement;
const searchBtn = document.getElementById("searchBtn") as HTMLButtonElement;
const sortBtn = document.getElementById("sortBtn") as HTMLButtonElement;
const langBtn = document.getElementById("langBtn") as HTMLButtonElement;
const langDropdown = document.getElementById("langDropdown") as HTMLDivElement;
const updateBadgeBtn = document.getElementById("updateBadgeBtn") as HTMLButtonElement;
const settingsBtn = document.getElementById("settingsBtn") as HTMLButtonElement;
const channelBar = document.getElementById("channelBar") as HTMLElement;
const channelTitle = document.getElementById("channelTitle") as HTMLElement;
const globalBackBtn = document.getElementById("globalBackBtn") as HTMLButtonElement;
const grid = document.getElementById("grid") as HTMLElement;
const scrollSentinel = document.getElementById("scrollSentinel") as HTMLElement;
const playerModal = document.getElementById("playerModal") as HTMLDivElement;
const mpvBtn = document.getElementById("mpvBtn") as HTMLButtonElement;
const closePlayerBtn = document.getElementById("closePlayerBtn") as HTMLButtonElement;
const settingsModal = document.getElementById("settingsModal") as HTMLDivElement;
const versionValue = document.getElementById("versionValue") as HTMLSpanElement;
const apiKeyInput = document.getElementById("apiKeyInput") as HTMLInputElement;
const languageSelect = document.getElementById("languageSelect") as HTMLSelectElement;
const settingsStatus = document.getElementById("settingsStatus") as HTMLDivElement;
const cancelSettingsBtn = document.getElementById("cancelSettingsBtn") as HTMLButtonElement;
const saveSettingsBtn = document.getElementById("saveSettingsBtn") as HTMLButtonElement;
const updateModal = document.getElementById("updateModal") as HTMLDivElement;
const updateModalInfo = document.getElementById("updateModalInfo") as HTMLDivElement;
const updateStatus = document.getElementById("updateStatus") as HTMLDivElement;
const cancelUpdateBtn = document.getElementById("cancelUpdateBtn") as HTMLButtonElement;
const confirmUpdateBtn = document.getElementById("confirmUpdateBtn") as HTMLButtonElement;

function decodeHtmlEntities(str: string): string {
  const textarea = document.createElement("textarea");
  textarea.innerHTML = str;
  return textarea.value;
}

function mergeUniqueItems(existing: MediaItem[], incoming: MediaItem[]): MediaItem[] {
  const seen = new Set(existing.map((it) => `${it.kind}:${it.id}`));
  const merged = [...existing];
  for (const it of incoming) {
    const key = `${it.kind}:${it.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(it);
    }
  }
  return merged;
}

function currentItems(): MediaItem[] {
  return state.view === "channel" ? state.channelItems : state.searchItems;
}

function displayedItems(): MediaItem[] {
  const items = currentItems();
  return state.sortNewestFirst ? sortByPublishedDesc(items) : items;
}

function syncClearButton() {
  clearInputBtn.hidden = searchInput.value.length === 0;
}

function applyTranslations() {
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n!);
  });
  document.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle!);
  });
  document.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder!);
  });
  const active = languages.find((l) => l.code === getLanguage());
  langBtn.textContent = active?.short ?? "繁";
  langBtn.title = active?.label ?? "繁體中文";
  langDropdown.innerHTML = languages
    .map(
      (l) =>
        `<button type="button" class="lang-option" data-lang="${l.code}">${escapeHtml(l.label)}${l.code === getLanguage() ? " ✓" : ""}</button>`
    )
    .join("");
  languageSelect.innerHTML = languages
    .map((l) => `<option value="${l.code}">${escapeHtml(l.label)}</option>`)
    .join("");
  languageSelect.value = getLanguage();
  if (state.updateInfo) {
    updateBadgeBtn.title = t("updateBadgeTitle", { version: state.updateInfo.latestVersion });
  }
  renderHistoryDropdown();
  if (state.gridError) {
    showGridError(state.gridError);
  } else {
    renderGrid(displayedItems());
  }
}

async function changeLanguage(code: Lang) {
  if (!languages.some((l) => l.code === code)) return;
  try {
    await api.saveLanguage(code);
  } catch {
    // Keep the UI responsive even if persistence fails.
  }
  setLanguage(code);
  applyTranslations();
  langDropdown.hidden = true;
}

async function initVersion() {
  try {
    const ver = await api.getVersion();
    versionValue.textContent = ver ? (ver.startsWith("v") ? ver : `v${ver}`) : "—";
  } catch {
    versionValue.textContent = "—";
  }
}

async function initLanguage() {
  let lang: Lang = "zh-TW";
  try {
    const saved = await api.getLanguage();
    if (languages.some((l) => l.code === saved)) {
      lang = saved as Lang;
    }
  } catch {
    // Fall back to Traditional Chinese.
  }
  setLanguage(lang);
  applyTranslations();
}

function persistSession() {
  if (!state.searchQuery) return;
  void api
    .saveSearchSession({
      query: state.searchQuery,
      items: state.searchItems,
      nextPageToken: state.searchNextToken,
      sortNewestFirst: state.sortNewestFirst,
    })
    .catch(() => {});
}

async function restoreSession() {
  try {
    const session = await api.loadSearchSession();
    if (!session?.query || !session.items?.length) return;
    state.view = "search";
    state.searchQuery = session.query;
    state.searchItems = session.items;
    state.searchNextToken = session.nextPageToken || "";
    state.sortNewestFirst = !!session.sortNewestFirst;
    state.sessionRestored = true;
    state.gridError = "";
    searchInput.value = session.query;
    syncClearButton();
    sortBtn.classList.toggle("sort-active", state.sortNewestFirst);
    sortBtn.setAttribute("aria-pressed", String(state.sortNewestFirst));
    renderGrid(displayedItems());
  } catch {
    // Ignore unavailable saved session.
  }
}

async function refreshHistory() {
  state.history = await api.listHistory();
  renderHistoryDropdown();
}

function renderHistoryDropdown() {
  const q = searchInput.value.trim().toLowerCase();
  const list = q
    ? state.history.filter((h) => h.query.toLowerCase().includes(q))
    : state.history;

  if (list.length === 0) {
    historyDropdown.innerHTML = `<div class="history-row"><span style="color:#9aa1b2;">${escapeHtml(t("noHistory"))}</span></div>`;
    return;
  }

  historyDropdown.innerHTML = `
    ${list
      .map(
        (h) => `
      <div class="history-row" data-id="${h.id}">
        <button class="history-query-btn" type="button" data-query="${encodeURIComponent(h.query)}">${escapeHtml(h.query)}</button>
        <button class="history-delete-btn" type="button" data-del-id="${h.id}" title="${escapeHtml(t("deleteHistoryEntry"))}">×</button>
      </div>`
      )
      .join("")}
    <button id="clearAllHistoryBtn" class="history-clear-all-btn" type="button">${escapeHtml(t("clearAllHistory"))}</button>
  `;

  historyDropdown.querySelectorAll<HTMLButtonElement>(".history-query-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kw = decodeURIComponent(btn.dataset.query || "");
      searchInput.value = kw;
      syncClearButton();
      historyDropdown.hidden = true;
      runSearch(kw);
    });
  });

  historyDropdown.querySelectorAll<HTMLButtonElement>(".history-delete-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const id = Number(btn.dataset.delId);
      await api.deleteHistory(id);
      await refreshHistory();
      historyDropdown.hidden = false;
    });
  });

  historyDropdown.querySelector("#clearAllHistoryBtn")?.addEventListener("click", async (e) => {
    e.stopPropagation();
    await api.clearHistory();
    await refreshHistory();
  });
}

function showGridError(err: unknown) {
  state.gridError = String(err);
  grid.innerHTML = `<div class="empty-state">${escapeHtml(localizeError(state.gridError))}</div>`;
}

async function runSearch(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return;
  state.view = "search";
  state.searchQuery = trimmed;
  state.searchItems = [];
  state.searchNextToken = "";
  state.sessionRestored = false;
  state.gridError = "";
  channelBar.hidden = true;
  historyDropdown.hidden = true;
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

  try {
    const res = await api.search(trimmed, "");
    state.searchItems = mergeUniqueItems([], res.items || []);
    state.searchNextToken = res.nextPageToken || "";
    renderGrid(displayedItems());
    persistSession();
    await refreshHistory();
  } catch (err) {
    showGridError(err);
  }
}

async function loadMoreSearchResults() {
  if (state.sessionRestored) return;
  if (state.view !== "search" || state.isLoadingSearch || !state.searchQuery) return;
  if (state.searchItems.length > 0 && !state.searchNextToken) return;

  state.isLoadingSearch = true;
  try {
    const res = await api.search(state.searchQuery, state.searchNextToken);
    state.searchItems = mergeUniqueItems(state.searchItems, res.items || []);
    state.searchNextToken = res.nextPageToken || "";
    state.gridError = "";
    renderGrid(displayedItems());
    persistSession();
  } catch (err) {
    if (state.searchItems.length === 0) {
      showGridError(err);
    }
  } finally {
    state.isLoadingSearch = false;
  }
}

async function openChannel(channelId: string, name: string) {
  if (!channelId) return;
  state.view = "channel";
  state.channelId = channelId;
  state.channelName = name || channelId;
  state.channelItems = [];
  state.channelNextToken = "";
  state.gridError = "";

  channelTitle.textContent = state.channelName;
  channelBar.hidden = false;
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  await loadMoreChannelVideos();
}

async function loadMoreChannelVideos() {
  if (state.view !== "channel" || state.isLoadingChannel) return;
  if (state.channelItems.length > 0 && !state.channelNextToken) return;

  state.isLoadingChannel = true;
  try {
    const res = await api.getChannelVideos(state.channelId, state.channelNextToken);
    state.channelItems = mergeUniqueItems(state.channelItems, res.items || []);
    state.channelNextToken = res.nextPageToken || "";
    state.gridError = "";
    renderGrid(displayedItems());
  } catch (err) {
    if (state.channelItems.length === 0) {
      showGridError(err);
    }
  } finally {
    state.isLoadingChannel = false;
  }
}

function renderGrid(items: MediaItem[]) {
  if (!items || items.length === 0) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(t("emptyResults"))}</div>`;
    return;
  }

  grid.innerHTML = items
    .map((it) => {
      const chId = it.channelId || (it.kind === "channel" ? it.id : "");
      const title = escapeHtml(decodeHtmlEntities(it.title || ""));
      const channelName = escapeHtml(decodeHtmlEntities(it.channelName || ""));
      const thumb = it.thumbnail ? escapeHtml(it.thumbnail) : "";

      return `
    <article class="card">
      <div class="thumb-wrap" data-play-id="${escapeHtml(it.id)}" data-kind="${escapeHtml(it.kind)}" data-channel-id="${escapeHtml(chId)}" data-channel-name="${channelName}">
        ${thumb ? `<img src="${thumb}" alt="${title}" loading="lazy" />` : ""}
        ${it.duration ? `<span class="badge-duration">${escapeHtml(it.duration)}</span>` : ""}
      </div>
      <div class="card-body">
        <div class="card-title" data-play-id="${escapeHtml(it.id)}" data-kind="${escapeHtml(it.kind)}" data-channel-id="${escapeHtml(chId)}" data-channel-name="${channelName}">${title}</div>
        <div class="card-footer">
          <button class="card-channel-btn" type="button" data-open-channel="${escapeHtml(chId)}" data-channel-name="${channelName}">
            ${channelName}
          </button>
          <div class="card-meta">${escapeHtml(formatRelativeTime(it.publishedAt))}</div>
        </div>
      </div>
    </article>`;
    })
    .join("");
}

grid.addEventListener("click", (e) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;

  const channelBtn = target.closest<HTMLButtonElement>(".card-channel-btn");
  if (channelBtn) {
    openChannel(channelBtn.dataset.openChannel || "", channelBtn.dataset.channelName || "");
    return;
  }

  const playable = target.closest<HTMLElement>("[data-play-id]");
  if (playable) {
    const kind = playable.dataset.kind;
    if (kind === "channel") {
      openChannel(playable.dataset.channelId || "", playable.dataset.channelName || "");
    } else {
      playVideo(playable.dataset.playId || "", state.view);
    }
  }
});

function ensureYouTubeIframeAPI(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    if (!document.getElementById("yt-iframe-api")) {
      const s = document.createElement("script");
      s.id = "yt-iframe-api";
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    }
  });
}

async function playVideo(videoId: string, source: ViewMode) {
  if (!videoId) return;
  state.currentVideoId = videoId;
  state.playSource = source;
  playerModal.hidden = false;
  await ensureYouTubeIframeAPI();

  ytPlayer?.destroy?.();
  ytPlayer = new window.YT!.Player("ytPlayerHost", {
    videoId,
    host: "https://www.youtube-nocookie.com",
    playerVars: { autoplay: 1 },
    events: {
      onStateChange: (e) => {
        if (e.data === (window.YT?.PlayerState?.ENDED ?? 0)) {
          closePlayerAndReturn();
        }
      },
    },
  });
}

function closePlayerAndReturn() {
  ytPlayer?.destroy?.();
  ytPlayer = null;
  playerModal.hidden = true;
  if (state.playSource === "channel") {
    state.view = "channel";
    channelBar.hidden = false;
    renderGrid(displayedItems());
  }
}

searchInput.addEventListener("input", () => {
  syncClearButton();
  renderHistoryDropdown();
  historyDropdown.hidden = false;
});
searchInput.addEventListener("focus", async () => {
  await refreshHistory();
  historyDropdown.hidden = false;
});
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") runSearch(searchInput.value);
});
clearInputBtn.addEventListener("click", () => {
  searchInput.value = "";
  syncClearButton();
  searchInput.focus();
  renderHistoryDropdown();
  historyDropdown.hidden = false;
});
searchBtn.addEventListener("click", () => runSearch(searchInput.value));
globalBackBtn.addEventListener("click", () => {
  state.view = "search";
  channelBar.hidden = true;
  renderGrid(displayedItems());
});
closePlayerBtn.addEventListener("click", closePlayerAndReturn);
mpvBtn.addEventListener("click", async () => {
  if (!state.currentVideoId) return;
  try {
    await api.playExternalMPV(state.currentVideoId);
    closePlayerAndReturn();
  } catch (err) {
    settingsStatus.textContent = localizeError(err);
  }
});

sortBtn.addEventListener("click", () => {
  state.sortNewestFirst = !state.sortNewestFirst;
  sortBtn.classList.toggle("sort-active", state.sortNewestFirst);
  sortBtn.setAttribute("aria-pressed", String(state.sortNewestFirst));
  renderGrid(displayedItems());
  persistSession();
});

langBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  langDropdown.hidden = !langDropdown.hidden;
});
langDropdown.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>(".lang-option");
  if (btn) {
    void changeLanguage(btn.dataset.lang as Lang);
  }
});
languageSelect.addEventListener("change", () => {
  void changeLanguage(languageSelect.value as Lang);
});

async function checkForUpdate() {
  try {
    const info = await api.checkUpdate();
    if (!info?.hasUpdate || !info.latestVersion) return;
    state.updateInfo = { latestVersion: info.latestVersion };
    updateBadgeBtn.innerHTML = `<span class="update-dot"></span>${escapeHtml(info.latestVersion)}`;
    updateBadgeBtn.title = t("updateBadgeTitle", { version: info.latestVersion });
    updateBadgeBtn.hidden = false;
  } catch {
    updateBadgeBtn.hidden = true;
  }
}

updateBadgeBtn.addEventListener("click", () => {
  updateStatus.textContent = "";
  updateModalInfo.textContent = state.updateInfo
    ? t("updateInfo", { version: state.updateInfo.latestVersion })
    : "";
  updateModal.hidden = false;
});
cancelUpdateBtn.addEventListener("click", () => {
  updateModal.hidden = true;
});
confirmUpdateBtn.addEventListener("click", async () => {
  confirmUpdateBtn.disabled = true;
  cancelUpdateBtn.disabled = true;
  updateStatus.textContent = t("updating");
  try {
    await api.installUpdate();
    updateModal.hidden = true;
    window.setTimeout(() => Quit(), 300);
  } catch (err) {
    updateStatus.textContent = localizeError(err);
    confirmUpdateBtn.disabled = false;
    cancelUpdateBtn.disabled = false;
  }
});

settingsBtn.addEventListener("click", () => {
  settingsStatus.textContent = "";
  settingsModal.hidden = false;
});
cancelSettingsBtn.addEventListener("click", () => {
  settingsModal.hidden = true;
});
saveSettingsBtn.addEventListener("click", async () => {
  saveSettingsBtn.disabled = true;
  settingsStatus.textContent = t("saving");
  try {
    await api.saveAPIKey(apiKeyInput.value);
    settingsModal.hidden = true;
    searchInput.focus();
  } catch (err) {
    settingsStatus.textContent = localizeError(err);
  } finally {
    saveSettingsBtn.disabled = false;
  }
});

document.addEventListener("click", (e) => {
  const target = e.target as Node;
  const box = document.getElementById("searchBox");
  if (box && !box.contains(target)) {
    historyDropdown.hidden = true;
  }
  if (!langDropdown.contains(target) && !langBtn.contains(target)) {
    langDropdown.hidden = true;
  }
});

window.addEventListener(
  "scroll",
  () => {
    state.sessionRestored = false;
  },
  { once: true, passive: true }
);

const observer = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    if (state.view === "search") {
      loadMoreSearchResults();
    } else if (state.view === "channel") {
      loadMoreChannelVideos();
    }
  },
  { rootMargin: "300px" }
);
observer.observe(scrollSentinel);

void (async () => {
  await initLanguage();
  await Promise.all([initVersion(), refreshHistory(), restoreSession(), checkForUpdate()]);
})();
