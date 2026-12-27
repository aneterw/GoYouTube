import { api } from "./api";
import "./style.css";
import { HistoryEntry, MediaItem, ViewMode } from "./types";
import { escapeHtml, formatRelativeTime, sortByPublishedDesc } from "./utils";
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
        <input id="searchInput" class="search-input" type="text" placeholder="搜尋影片或頻道..." autocomplete="off" />
        <button id="clearInputBtn" class="search-clear-btn" type="button" title="清空搜尋框" hidden>×</button>
        <div id="historyDropdown" class="history-dropdown" hidden></div>
      </div>
      <button id="searchBtn" class="btn btn-primary" type="button">搜尋</button>
      <button id="sortBtn" class="btn sort-btn" type="button" aria-pressed="false" title="依上市時間由新到舊排序目前已載入的影片">更新優先</button>
    </div>
    <div class="topbar-right">
      <button id="updateBadgeBtn" class="update-badge" type="button" hidden></button>
      <button id="settingsBtn" class="btn" type="button">設定</button>
    </div>
  </header>

  <section id="channelBar" class="channel-bar" hidden>
    <button id="globalBackBtn" class="btn" type="button">← 返回搜尋結果</button>
    <h2 id="channelTitle"></h2>
  </section>

  <main id="grid" class="grid"></main>
  <div id="scrollSentinel" style="height: 24px;"></div>

  <div id="playerModal" class="player-modal" hidden>
    <div class="player-toolbar">
      <button id="mpvBtn" class="btn" type="button">以 mpv 免廣告播放</button>
      <button id="closePlayerBtn" class="btn btn-primary" type="button">關閉播放器</button>
    </div>
    <div class="player-stage">
      <div id="ytPlayerHost"></div>
    </div>
  </div>

  <div id="settingsModal" class="settings-modal" hidden>
    <div class="settings-card">
      <h3 style="margin-top:0;">設定 YouTube Data API v3 金鑰</h3>
      <input id="apiKeyInput" class="search-input" type="password" placeholder="貼上 YOUTUBE_API_KEY" />
      <div id="settingsStatus" class="card-meta" style="margin-top:8px;min-height:18px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
        <button id="cancelSettingsBtn" class="btn" type="button">取消</button>
        <button id="saveSettingsBtn" class="btn btn-primary" type="button">儲存</button>
      </div>
    </div>
  </div>

  <div id="updateModal" class="settings-modal" hidden>
    <div class="settings-card">
      <h3 style="margin-top:0;">是否要升級到最新版本？</h3>
      <div id="updateModalInfo" class="card-meta"></div>
      <div id="updateStatus" class="card-meta" style="margin-top:8px;min-height:18px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
        <button id="cancelUpdateBtn" class="btn" type="button">取消</button>
        <button id="confirmUpdateBtn" class="btn btn-primary" type="button">確認升級</button>
      </div>
    </div>
  </div>
`;

const searchInput = document.getElementById("searchInput") as HTMLInputElement;
const clearInputBtn = document.getElementById("clearInputBtn") as HTMLButtonElement;
const historyDropdown = document.getElementById("historyDropdown") as HTMLDivElement;
const searchBtn = document.getElementById("searchBtn") as HTMLButtonElement;
const sortBtn = document.getElementById("sortBtn") as HTMLButtonElement;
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
const apiKeyInput = document.getElementById("apiKeyInput") as HTMLInputElement;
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
    historyDropdown.innerHTML = `<div class="history-row"><span style="color:#9aa1b2;">尚無搜尋歷史</span></div>`;
    return;
  }

  historyDropdown.innerHTML = `
    ${list
      .map(
        (h) => `
      <div class="history-row" data-id="${h.id}">
        <button class="history-query-btn" type="button" data-query="${encodeURIComponent(h.query)}">${escapeHtml(h.query)}</button>
        <button class="history-delete-btn" type="button" data-del-id="${h.id}" title="刪除此紀錄">×</button>
      </div>`
      )
      .join("")}
    <button id="clearAllHistoryBtn" class="history-clear-all-btn" type="button">刪除所有歷史關鍵字</button>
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

async function runSearch(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return;
  state.view = "search";
  state.searchQuery = trimmed;
  state.searchItems = [];
  state.searchNextToken = "";
  channelBar.hidden = true;
  historyDropdown.hidden = true;
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

  try {
    const res = await api.search(trimmed, "");
    state.searchItems = mergeUniqueItems([], res.items || []);
    state.searchNextToken = res.nextPageToken || "";
    renderGrid(displayedItems());
    await refreshHistory();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(String(err))}</div>`;
  }
}

async function loadMoreSearchResults() {
  if (state.view !== "search" || state.isLoadingSearch || !state.searchQuery) return;
  if (state.searchItems.length > 0 && !state.searchNextToken) return;

  state.isLoadingSearch = true;
  try {
    const res = await api.search(state.searchQuery, state.searchNextToken);
    state.searchItems = mergeUniqueItems(state.searchItems, res.items || []);
    state.searchNextToken = res.nextPageToken || "";
    renderGrid(displayedItems());
  } catch (err) {
    if (state.searchItems.length === 0) {
      grid.innerHTML = `<div class="empty-state">${escapeHtml(String(err))}</div>`;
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
    renderGrid(displayedItems());
  } catch (err) {
    if (state.channelItems.length === 0) {
      grid.innerHTML = `<div class="empty-state">${escapeHtml(String(err))}</div>`;
    }
  } finally {
    state.isLoadingChannel = false;
  }
}

function renderGrid(items: MediaItem[]) {
  if (!items || items.length === 0) {
    grid.innerHTML = `<div class="empty-state">沒有符合的影片或頻道</div>`;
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
    settingsStatus.textContent = "啟動 mpv 失敗：" + String(err);
  }
});

sortBtn.addEventListener("click", () => {
  state.sortNewestFirst = !state.sortNewestFirst;
  sortBtn.classList.toggle("sort-active", state.sortNewestFirst);
  sortBtn.setAttribute("aria-pressed", String(state.sortNewestFirst));
  renderGrid(displayedItems());
});

async function checkForUpdate() {
  try {
    const info = await api.checkUpdate();
    if (!info?.hasUpdate || !info.latestVersion) return;
    state.updateInfo = { latestVersion: info.latestVersion };
    updateBadgeBtn.innerHTML = `<span class="update-dot"></span>${escapeHtml(info.latestVersion)}`;
    updateBadgeBtn.title = `有新版本 ${info.latestVersion}，點擊升級`;
    updateBadgeBtn.hidden = false;
  } catch {
    updateBadgeBtn.hidden = true;
  }
}

updateBadgeBtn.addEventListener("click", () => {
  updateStatus.textContent = "";
  updateModalInfo.textContent = state.updateInfo
    ? `最新版本 ${state.updateInfo.latestVersion}，更新完成後將自動重新開啟 APP。`
    : "";
  updateModal.hidden = false;
});
cancelUpdateBtn.addEventListener("click", () => {
  updateModal.hidden = true;
});
confirmUpdateBtn.addEventListener("click", async () => {
  confirmUpdateBtn.disabled = true;
  cancelUpdateBtn.disabled = true;
  updateStatus.textContent = "正在下載並安裝最新版本，完成後將自動重新開啟 APP...";
  try {
    await api.installUpdate();
    updateModal.hidden = true;
    window.setTimeout(() => Quit(), 300);
  } catch (err) {
    updateStatus.textContent = "升級失敗：" + String(err);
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
  settingsStatus.textContent = "儲存中...";
  try {
    await api.saveAPIKey(apiKeyInput.value);
    settingsModal.hidden = true;
    searchInput.focus();
  } catch (err) {
    settingsStatus.textContent = "儲存失敗：" + String(err);
  } finally {
    saveSettingsBtn.disabled = false;
  }
});

document.addEventListener("click", (e) => {
  const box = document.getElementById("searchBox");
  if (box && !box.contains(e.target as Node)) {
    historyDropdown.hidden = true;
  }
});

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

refreshHistory();
checkForUpdate();