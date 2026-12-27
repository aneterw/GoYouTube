package app

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"sync"

	"GoYouTube/internal/player"
	"GoYouTube/internal/storage"
	"GoYouTube/internal/updater"
	"GoYouTube/internal/youtube"
)

type App struct {
	ctx         context.Context
	yt          *youtube.Client
	history     *storage.HistoryRepo
	updater     *updater.Manager
	mu          sync.Mutex
	lastSession *SearchSession
}

func NewApp() *App {
	apiKey := strings.TrimSpace(os.Getenv("YOUTUBE_API_KEY"))
	return &App{
		yt:      youtube.NewClient(apiKey),
		updater: updater.New(AppVersion),
	}
}

func (a *App) Startup(ctx context.Context) {
	a.ctx = ctx
	dbPath, err := storage.DefaultDBPath()
	if err == nil {
		if repo, err := storage.Open(dbPath); err == nil {
			a.history = repo
			if a.yt.APIKey == "" {
				if savedKey, err := repo.GetSetting("youtube_api_key"); err == nil && savedKey != "" {
					a.yt.APIKey = savedKey
				}
			}
		}
	}
}

func (a *App) Shutdown(ctx context.Context) {
	a.mu.Lock()
	session := a.lastSession
	a.mu.Unlock()
	if session != nil {
		_ = a.SaveSearchSession(*session)
	}
	if a.history != nil && a.history.DB != nil {
		_ = a.history.DB.Close()
	}
}

func (a *App) Search(query, pageToken string) (*youtube.SearchResult, error) {
	q := strings.TrimSpace(query)
	if pageToken == "" && q != "" && a.history != nil {
		_ = a.history.Save(q)
	}
	return a.yt.Search(a.ctx, q, pageToken)
}

func (a *App) GetChannelVideos(channelID, pageToken string) (*youtube.SearchResult, error) {
	return a.yt.ChannelVideos(a.ctx, channelID, pageToken)
}

func (a *App) ListHistory() ([]storage.HistoryEntry, error) {
	if a.history == nil {
		return []storage.HistoryEntry{}, nil
	}
	return a.history.List()
}

func (a *App) DeleteHistory(id int64) error {
	if a.history == nil {
		return nil
	}
	return a.history.Delete(id)
}

func (a *App) ClearHistory() error {
	if a.history == nil {
		return nil
	}
	return a.history.ClearAll()
}

func (a *App) SaveAPIKey(key string) error {
	trimmed := strings.TrimSpace(key)
	a.yt.APIKey = trimmed
	if a.history != nil {
		return a.history.SetSetting("youtube_api_key", trimmed)
	}
	return nil
}

func (a *App) PlayExternalMPV(videoID string) error {
	return player.PlayWithMPV(videoID)
}

func (a *App) appContext() context.Context {
	if a.ctx != nil {
		return a.ctx
	}
	return context.Background()
}

func (a *App) CheckUpdate() (*updater.Info, error) {
	return a.updater.Check(a.appContext())
}

func (a *App) InstallUpdate() error {
	info, err := a.updater.Check(a.appContext())
	if err != nil {
		return fmt.Errorf("檢查更新失敗：%w", err)
	}
	if !info.HasUpdate {
		return fmt.Errorf("目前已是最新版本")
	}
	installerPath, err := a.updater.Download(a.appContext(), info)
	if err != nil {
		return fmt.Errorf("下載最新版本失敗：%w", err)
	}
	currentExe, err := os.Executable()
	if err != nil {
		_ = os.Remove(installerPath)
		return fmt.Errorf("取得程式路徑失敗：%w", err)
	}
	if err := a.updater.StartUpdate(installerPath, currentExe, os.Getpid()); err != nil {
		_ = os.Remove(installerPath)
		return fmt.Errorf("啟動更新程序失敗：%w", err)
	}
	return nil
}

func (a *App) GetLanguage() (string, error) {
	if a.history == nil {
		return "zh-TW", nil
	}
	lang, err := a.history.GetSetting(settingUILanguage)
	if err != nil || !allowedLanguages[lang] {
		return "zh-TW", nil
	}
	return lang, nil
}

func (a *App) SaveLanguage(lang string) error {
	if !allowedLanguages[lang] {
		return fmt.Errorf("不支援的語言：%s", lang)
	}
	if a.history == nil {
		return nil
	}
	return a.history.SetSetting(settingUILanguage, lang)
}

func (a *App) LoadSearchSession() (*SearchSession, error) {
	if a.history == nil {
		return emptySession(), nil
	}
	raw, err := a.history.GetSetting(settingSearchSession)
	if err != nil || strings.TrimSpace(raw) == "" {
		return emptySession(), nil
	}
	var session SearchSession
	if err := json.Unmarshal([]byte(raw), &session); err != nil {
		return emptySession(), nil
	}
	if session.Items == nil {
		session.Items = []youtube.Item{}
	}
	return &session, nil
}

func (a *App) SaveSearchSession(session SearchSession) error {
	session.Query = strings.TrimSpace(session.Query)
	if len(session.Items) > maxSessionItems {
		session.Items = append([]youtube.Item(nil), session.Items[:maxSessionItems]...)
	}
	if session.Items == nil {
		session.Items = []youtube.Item{}
	}
	raw, err := json.Marshal(session)
	if err != nil {
		return err
	}
	a.mu.Lock()
	copySession := session
	copySession.Items = append([]youtube.Item(nil), session.Items...)
	a.lastSession = &copySession
	a.mu.Unlock()
	if a.history == nil {
		return nil
	}
	return a.history.SetSetting(settingSearchSession, string(raw))
}
