package app

import (
	"context"
	"fmt"
	"os"
	"strings"

	"GoYouTube/internal/player"
	"GoYouTube/internal/storage"
	"GoYouTube/internal/updater"
	"GoYouTube/internal/youtube"
)

type App struct {
	ctx      context.Context
	yt       *youtube.Client
	history  *storage.HistoryRepo
	updater  *updater.Manager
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
