# GoYouTube

<sup>[🇹🇼 繁體中文](#繁體中文) · [🇬🇧 English](#english)</sup>

> 一檔執行檔、一個 YouTube Data API Key，就能高速搜尋 YouTube。
> A fast, native Windows YouTube search client built with Go + Wails v2.

<sup>🇹🇼 / 🇬🇧 切換：點上面鏈接，或跳轉到 [English](#english)。</sup>

---

## 繁體中文

### 專案簡介

GoYouTube 是一個 Windows 桌面的 YouTube 搜尋客戶端，以 **Go + Wails v2** 打造，
前端嵌進執行檔（`go:embed`），**只需要一個 YouTube Data API Key**，其他什麼都不用
安裝、不用配置。

主要特色：

- **只要一個 API Key**：在右上角「設定」貼上金鑰即可（或設環境變數
  `YOUTUBE_API_KEY`，啟動時優先使用）；金鑰會存在本機 SQLite，不用每次重貼。
- **速度快**：Go 原生實作，啟動快、搜尋快；卡片顯示縮圖、時長、上傳時間。
- **關鍵字搜尋 + 歷史下拉**：搜尋框內建 SQLite 歷史關鍵字下拉——單筆 `×` 刪除、
  「刪除所有歷史關鍵字」、隨輸入即時篩選；點舊關鍵字一鍵重搜。
- **更新優先排序**：搜尋鍵旁的「更新優先」按鈕可將目前已載入的搜尋結果依影片
  上市時間由新到舊排序，再按一次恢復原本順序；陸續載入的新分頁也會一併納入排序。
- **版本資訊**：「設定」頁面會顯示目前 APP 版本；有新版本時，設定鍵左側亦會出現版本徽章。
- **自動更新提示**：啟動時自動檢查 GitHub Releases；若有新版本，設定鍵左側會顯示
  版本徽章。點擊並確認「是否要升級到最新版本？」後，會直接由倉庫下載安裝包、
  靜默更新並自動重新開啟 APP。
- **多語系介面**：支援繁體中文、簡體中文、英文、日文、西班牙文；可從右上角語言
  按鈕或「設定」中的「介面語言」即時切換，選擇會保存在本機。
- **記住首頁搜尋結果**：關閉 APP 時會保存首頁目前的搜尋關鍵字與已載入的影片
  列表（含排序狀態），下次打開時直接顯示，無須重新搜尋。
- **卡片直進頻道**：每格卡片下方的頻道名稱就是入口，點一下進入該頻道頁面；
  頻道影片新到舊排序、每頁 30 筆、向下滾動自動載入更多。
- **內建播放器**：點卡片即以 1440×900 播放器播放；影片結束自動關閉並返回頻道
  影片列表；頻道頁左上角有「← 返回搜尋結果」。
- **mpv 免廣告播放**：播放器工具列「以 mpv 免廣告播放」會啟動本機 `mpv`
  （需在 PATH），並透過 [SponsorBlock](https://sponsor.ajay.app) 跳過廣告、片頭、
  片尾、自我宣傳片段。
- **純 GUI**：以 `-H windowsgui` 編譯，不彈黑視窗。

### 快速開始

**使用者（下載安裝包）**

1. 到 [GitHub Releases](https://github.com/aneterw/GoYouTube/releases) 下載
   `GoYouTube-Setup-v0.5.4.exe`。
2. 執行安裝包。安裝過程會顯示授權條款（LICENSE），**點下一步即代表您已閱讀並
   同意授權條款與免責聲明**。
3. 啟動 GoYouTube，右上角「設定」→ 貼上您的 YouTube Data API Key → 儲存。
   - 申請金鑰：[Google Cloud Console](https://console.cloud.google.com/) → 建立專案
     → 啟用 `YouTube Data API v3` → 憑證 → 建立 API Key。
4. 在搜尋框輸入關鍵字，按 Enter 或「搜尋」。

**開發者（從原始碼）**

| 元件 | 版本 |
|------|------|
| Windows 10/11 x64（含 WebView2） | — |
| Go | 1.22 以上 |
| Wails CLI v2 | `go install github.com/wailsapp/wails/v2/cmd/wails@latest` |
| Node.js / npm | 前端建置 |

```powershell
git clone https://github.com/aneterw/GoYouTube.git
cd GoYouTube
go mod tidy
cd frontend; npm install; cd ..
wails dev        # 開發模式（熱重載）
```

### 編譯（專案下來後如何編譯）

```powershell
# 1. 拉齊相依
go mod tidy

# 2. 前端建置（產出 frontend/dist，會被 go:embed 嵌進執行檔）
cd frontend
npm install
npm run build
cd ..

# 3. 產出單檔執行檔
wails build -platform windows/amd64 -ldflags "-H windowsgui"
# → build\bin\GoYouTube.exe
```

> **注意**：前端是用 `go:embed` 嵌入的。改過 `frontend/src` 後，務必先
> `npm run build` 再 `wails build`，否則嵌進執行檔的還是舊頁面。

### 如何測試

```powershell
go vet ./...
go test ./...            # 單元測試：ISO 時長解析、SQLite 歷史金庫、YouTube API client（mock 伺服器）
go test -race ./...      # 競態偵測
```

手測清單：

1. 未設金鑰時搜尋 → 顯示「尚未設定 YouTube API Key…」提示。
2. 設金鑰後搜尋 → 卡片列顯示、下滑自動載入更多。
3. 點卡片頻道名稱 → 進入頻道頁；播完一集 → 自動返回頻道列表。
4. 歷史下拉：單筆刪除、全清；重啟後歷史仍在
   （存於 `%APPDATA%\GoYouTube\history.db`）。
5. 「以 mpv 免廣告播放」：PATH 無 `mpv` 時應顯示啟動失敗訊息。
6. 「更新優先」：載入多頁搜尋結果後點擊，應依上市時間由新到舊排列；再點一次恢復原順序。
7. 多語系：從右上角語言按鈕或「設定」切換五種語言，所有介面文字即時更新；重啟後仍保持所選語言。
8. 首頁結果記憶：搜尋並載入數頁影片後關閉 APP，重新開啟應直接顯示相同關鍵字與影片列表。

### 如何形成新的執行檔與安裝包

**新執行檔（portable）**

```powershell
cd frontend; npm run build; cd ..
wails build -platform windows/amd64 -ldflags "-H windowsgui"
```

**Windows 安裝包（Inno Setup 6，版本 v0.5.4）**

安裝包已由維護者建置好，到 [GitHub Releases](https://github.com/aneterw/GoYouTube/releases)
下載 `GoYouTube-Setup-v0.5.4.exe` 即可。若要自行重建，安裝
[Inno Setup 6](https://jrsoftware.org/isinfo.php) 後執行 `iscc installer\GoYouTube.iss`
（輸出 `installer\output\GoYouTube-Setup-v0.5.4.exe`）。該腳本會：以
`LICENSE.md` 當授權頁（安裝時需同意）、把 `build/bin/GoYouTube.exe` 裝進
Program Files、建開始選單與桌面捷徑、版本標為 v0.5.4。

**發佈到 GitHub Release**

```powershell
gh release create v0.5.4 installer\output\GoYouTube-Setup-v0.5.4.exe --title "GoYouTube v0.5.4" --generate-notes
```

### 資料與隱私

- 本機只有一個 SQLite 檔：`%APPDATA%\GoYouTube\history.db`
  （搜尋歷史、儲存的 API Key、介面語言與首頁搜尋結果快取）。刪掉它即重置。
- 網路請求只送往 `googleapis.com`（YouTube Data API）、`youtube-nocookie.com`
  （播放器）、`api.github.com` 與 `github.com`（版本檢查與自動更新）；mpv 免廣告
  模式另呼叫 `sponsor.ajay.app`。
- 無任何遥測。

### 授權與免責聲明

本專案以 [MIT License](LICENSE.md) 授權；該授權檔內含繁中／英雙語的使用同意條款
與免責聲明。**安裝或使用本軟體即代表您已閱讀並同意。**

### 致謝

本專案得以完成，感謝以下開源專案與技術：

- [Wails v2](https://wails.io/) — Go 跨平台桌面應用框架，讓本專案能用 Go 撰寫原生
  Windows 客戶端。
- [Go](https://go.dev) — 實作語言，編譯快、執行效率高。
- [modernc.org/sqlite](https://pkg.go.dev/modernc.org/sqlite) — 純 Go 的 SQLite 驅動，
  無 CGO 即可在本機儲存搜尋歷史與 API Key。
- [Vite](https://vite.dev/) 與 [TypeScript](https://www.typescriptlang.org/) — 前端
  建置與型別安全。
- [YouTube Iframe Player API](https://developers.google.com/youtube/iframe) —
  內建播放器。
- [SponsorBlock](https://sponsor.ajay.app) — 免廣告跳過片段資料庫（「以 mpv 免廣告
  播放」功能）。
- [mpv](https://mpv.io/) — 使用者自裝的外部播放器（選用功能）。
- [Inno Setup](https://jrsoftware.org/isinfo.php) — Windows 安裝包建置工具。

對上述專案的開發團隊致以誠摯謝意。

---

## English

### About

GoYouTube is a native Windows YouTube search client written in **Go + Wails v2**.
The UI is embedded into a single executable (`go:embed`). **The only thing you
need is a YouTube Data API key** — nothing else to install or configure.

Highlights:

- **API key and nothing else.** Paste it in Settings (top-right), or set the
  `YOUTUBE_API_KEY` environment variable (used first at startup). The key is
  stored in a local SQLite DB, so you never re-paste it.
- **Fast.** Native Go: instant startup, fast searches, cards show thumbnail,
  duration, and upload date.
- **Search + history dropdown.** SQLite-backed keyword history with per-entry
  delete, clear-all, and live filtering; click a past keyword to re-run it.
- **Newest-first sort.** The "更新優先" (newest first) button beside Search sorts
  the currently loaded results by publish date descending (toggle to restore);
  subsequently loaded pages are sorted too.
- **Version display.** The current app version is shown on the Settings page.
- **Auto-update notice.** Checks GitHub Releases at startup; a version badge
  appears left of Settings when a newer release exists. Confirming the upgrade
  prompt downloads the installer from the repo, installs it silently, and
  relaunches the app.
- **Five UI languages.** Traditional Chinese, Simplified Chinese, English,
  Japanese, and Spanish; switch instantly from the language button in the
  top-right or from Settings. Your choice is saved locally.
- **Restored home search.** The current homepage search query, loaded video
  list, and sort state are saved when the app closes and shown again on the
  next launch.
- **One click from any card into a channel.** The channel name under each card
  opens that channel's page: newest-first videos, 30 per page, infinite scroll.
- **Built-in player.** 1440×900 playback; when a video ends it auto-closes and
  returns to the channel's video list; a "← back to search results" button sits
  in the channel header.
- **Ad-free mpv playback.** "Play ad-free with mpv" launches a local `mpv`
  (must be on PATH) and uses [SponsorBlock](https://sponsor.ajay.app) to skip
  sponsors, intros, outros and self-promotion.
- **Pure GUI** — built with `-H windowsgui`, no console window.

### Quick Start

**End users:** download `GoYouTube-Setup-v0.5.4.exe` from
[Releases](https://github.com/aneterw/GoYouTube/releases). The installer shows
the LICENSE — clicking Next means you accept the license and disclaimer.
Start GoYouTube, open Settings, paste your YouTube Data API key (create one at
the [Google Cloud Console](https://console.cloud.google.com/): create a project,
enable `YouTube Data API v3`, Credentials → API Key), and search.

**Developers:**

| Component | Version |
|-----------|---------|
| Windows 10/11 x64 with WebView2 | — |
| Go | 1.22+ |
| Wails CLI v2 | `go install github.com/wailsapp/wails/v2/cmd/wails@latest` |
| Node.js / npm | for the frontend build |

```powershell
git clone https://github.com/aneterw/GoYouTube.git
cd GoYouTube
go mod tidy
cd frontend; npm install; cd ..
wails dev        # hot-reload development
```

### Building from Source

```powershell
go mod tidy
cd frontend
npm install
npm run build    # produces frontend/dist, embedded via go:embed
cd ..
wails build -platform windows/amd64 -ldflags "-H windowsgui"
# → build\bin\GoYouTube.exe
```

> **Note:** the frontend is embedded. After changing `frontend/src`, always run
> `npm run build` before `wails build`, or you ship the old UI.

### Testing

```powershell
go vet ./...
go test ./...            # unit tests: ISO-8601 duration parsing, SQLite history, YouTube API client (mock server)
go test -race ./...      # race detector
```

Manual checklist: no-key error message; search + infinite scroll; card → channel
page → playback → auto-return; history survives restarts
(`%APPDATA%\GoYouTube\history.db`); the mpv button shows a clear error when
`mpv` is missing from PATH.

### Producing a New Executable / Installer

**Portable exe:**

```powershell
cd frontend; npm run build; cd ..
wails build -platform windows/amd64 -ldflags "-H windowsgui"
```

**Windows installer (Inno Setup 6, version 0.5.4):**

The installer is prebuilt — download `GoYouTube-Setup-v0.5.4.exe` from
[Releases](https://github.com/aneterw/GoYouTube/releases). To rebuild it
yourself, install [Inno Setup 6](https://jrsoftware.org/isinfo.php) and run
`iscc installer\GoYouTube.iss` (outputs
`installer\output\GoYouTube-Setup-v0.5.4.exe`). The script uses
`LICENSE.md` as the license page (user must accept), installs
`build/bin/GoYouTube.exe` into Program Files, creates Start-menu and desktop
shortcuts, and stamps version 0.5.4.

**Publish to GitHub:**

```powershell
gh release create v0.5.4 installer\output\GoYouTube-Setup-v0.5.4.exe --title "GoYouTube v0.5.4" --generate-notes
```

### Data & Privacy

- One local SQLite file only: `%APPDATA%\GoYouTube\history.db` (search history,
  stored API key, UI language, and cached homepage search results). Deleting it
  resets the app.
- Network calls go only to `googleapis.com` (YouTube Data API),
  `youtube-nocookie.com` (player), `api.github.com` and `github.com` (update
  check and auto-update); the ad-free mpv mode additionally calls
  `sponsor.ajay.app`.
- No telemetry of any kind.

### License & Disclaimer

Licensed under the [MIT License](LICENSE.md), which includes the bilingual
(TC/EN) usage-consent terms and disclaimer. **By installing or using this
software you accept those terms.**

### Acknowledgements

This project would not be possible without the following open-source projects
and technologies:

- [Wails v2](https://wails.io/) — the Go desktop framework that makes a
  native Windows client in Go possible.
- [Go](https://go.dev) — the implementation language: fast to compile,
  fast at runtime.
- [modernc.org/sqlite](https://pkg.go.dev/modernc.org/sqlite) — a pure-Go
  SQLite driver, storing search history and the API key locally with no CGO.
- [Vite](https://vite.dev/) and [TypeScript](https://www.typescriptlang.org/)
  — frontend build and type safety.
- [YouTube Iframe Player API](https://developers.google.com/youtube/iframe)
  — the embedded player.
- [SponsorBlock](https://sponsor.ajay.app) — skip-segment database powering
  the ad-free mpv playback feature.
- [mpv](https://mpv.io/) — user-supplied external player (optional feature).
- [Inno Setup](https://jrsoftware.org/isinfo.php) — the Windows installer
  build tool.

With sincere thanks to the teams behind all of the above.
