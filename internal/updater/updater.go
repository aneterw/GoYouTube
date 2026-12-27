package updater

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const (
	DefaultAPIURL      = "https://api.github.com/repos/aneterw/GoYouTube/releases/latest"
	installerArguments = "/VERYSILENT /NORESTART /SP- /NOCANCEL /CLOSEAPPLICATIONS"
)

type Info struct {
	CurrentVersion string `json:"currentVersion"`
	LatestVersion  string `json:"latestVersion"`
	AssetName      string `json:"assetName"`
	DownloadURL    string `json:"downloadURL"`
	HasUpdate      bool   `json:"hasUpdate"`
}

type Manager struct {
	CurrentVersion string
	APIURL         string
	HTTPClient     *http.Client
	TempDir        string
	MaxDownload    int64
}

type githubRelease struct {
	TagName string `json:"tag_name"`
	Assets  []struct {
		Name               string `json:"name"`
		BrowserDownloadURL string `json:"browser_download_url"`
	} `json:"assets"`
}

func New(currentVersion string) *Manager {
	return &Manager{
		CurrentVersion: currentVersion,
		APIURL:         DefaultAPIURL,
		HTTPClient:     &http.Client{Timeout: 15 * time.Second},
		TempDir:        os.TempDir(),
		MaxDownload:    256 << 20,
	}
}

func logUpdate(format string, args ...any) {
	dir := os.TempDir()
	path := filepath.Join(dir, "GoYouTube-update.log")
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o600)
	if err != nil {
		return
	}
	defer f.Close()
	fmt.Fprintf(f, "[%s] %s\n", time.Now().Format("2006-01-02 15:04:05"), fmt.Sprintf(format, args...))
}

func (m *Manager) apiURL() string {
	if m.APIURL != "" {
		return m.APIURL
	}
	return DefaultAPIURL
}

func (m *Manager) httpClient() *http.Client {
	if m.HTTPClient != nil {
		return m.HTTPClient
	}
	return &http.Client{Timeout: 2 * time.Minute}
}

func (m *Manager) tempDir() string {
	if m.TempDir != "" {
		return m.TempDir
	}
	return os.TempDir()
}

func (m *Manager) maxDownload() int64 {
	if m.MaxDownload > 0 {
		return m.MaxDownload
	}
	return 256 << 20
}

var versionCore = regexp.MustCompile(`^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?`)

func parseVersion(s string) ([]int, bool) {
	s = strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(s), "v"))
	match := versionCore.FindStringSubmatch(s)
	if match == nil {
		return nil, false
	}
	parts := make([]int, 3)
	for i := 1; i <= 3; i++ {
		if match[i] != "" {
			n, err := strconv.Atoi(match[i])
			if err != nil {
				return nil, false
			}
			parts[i-1] = n
		}
	}
	return parts, true
}

func CompareVersions(a, b string) int {
	pa, oka := parseVersion(a)
	pb, okb := parseVersion(b)
	if !oka || !okb {
		return strings.Compare(strings.TrimPrefix(a, "v"), strings.TrimPrefix(b, "v"))
	}
	for i := 0; i < 3; i++ {
		if pa[i] != pb[i] {
			if pa[i] > pb[i] {
				return 1
			}
			return -1
		}
	}
	preA := strings.Contains(strings.ToLower(a), "-")
	preB := strings.Contains(strings.ToLower(b), "-")
	if preA != preB {
		if preB {
			return 1
		}
		return -1
	}
	return 0
}

func normalizeVersion(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return ""
	}
	if !strings.HasPrefix(strings.ToLower(s), "v") {
		return "v" + s
	}
	return "v" + s[1:]
}

func selectAsset(release githubRelease) (string, string) {
	var fallbackName, fallbackURL string
	for _, asset := range release.Assets {
		name := strings.ToLower(asset.Name)
		if asset.BrowserDownloadURL == "" || !strings.HasSuffix(name, ".exe") {
			continue
		}
		if strings.Contains(name, "setup") {
			return asset.Name, asset.BrowserDownloadURL
		}
		if fallbackName == "" {
			fallbackName, fallbackURL = asset.Name, asset.BrowserDownloadURL
		}
	}
	return fallbackName, fallbackURL
}

func (m *Manager) Check(ctx context.Context) (*Info, error) {
	info := &Info{CurrentVersion: normalizeVersion(m.CurrentVersion)}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, m.apiURL(), nil)
	if err != nil {
		logUpdate("Check request error: %v", err)
		return info, err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "GoYouTube-Updater")

	resp, err := m.httpClient().Do(req)
	if err != nil {
		logUpdate("Check HTTP error: %v", err)
		return info, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		logUpdate("Check HTTP status: %d", resp.StatusCode)
		return info, fmt.Errorf("GitHub API 錯誤 (HTTP %d)", resp.StatusCode)
	}

	var release githubRelease
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&release); err != nil {
		logUpdate("Check decode error: %v", err)
		return info, err
	}

	info.LatestVersion = normalizeVersion(release.TagName)
	if info.LatestVersion == "" || CompareVersions(info.LatestVersion, info.CurrentVersion) <= 0 {
		logUpdate("Check no update: current=%s latest=%s", info.CurrentVersion, info.LatestVersion)
		return info, nil
	}
	info.AssetName, info.DownloadURL = selectAsset(release)
	info.HasUpdate = info.DownloadURL != ""
	logUpdate("Check update available: current=%s latest=%s asset=%s", info.CurrentVersion, info.LatestVersion, info.AssetName)
	return info, nil
}

var safeFileName = regexp.MustCompile(`[^A-Za-z0-9._-]+`)

func (m *Manager) Download(ctx context.Context, info *Info) (string, error) {
	if info == nil || info.DownloadURL == "" {
		return "", fmt.Errorf("找不到可下載的安裝包")
	}
	client := m.httpClient()
	if m.HTTPClient == nil {
		client = &http.Client{Timeout: 2 * time.Minute}
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, info.DownloadURL, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("User-Agent", "GoYouTube-Updater")

	resp, err := client.Do(req)
	if err != nil {
		logUpdate("Download HTTP error: %v", err)
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		logUpdate("Download HTTP status: %d", resp.StatusCode)
		return "", fmt.Errorf("下載安裝包失敗 (HTTP %d)", resp.StatusCode)
	}

	base := "GoYouTube-update.exe"
	if info.AssetName != "" {
		clean := safeFileName.ReplaceAllString(info.AssetName, "-")
		if strings.HasSuffix(strings.ToLower(clean), ".exe") {
			base = clean
		}
	}
	path := filepath.Join(m.tempDir(), base)
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o600)
	if err != nil {
		return "", err
	}
	n, copyErr := io.Copy(f, io.LimitReader(resp.Body, m.maxDownload()+1))
	closeErr := f.Close()
	if copyErr != nil {
		_ = os.Remove(path)
		logUpdate("Download copy error: %v", copyErr)
		return "", copyErr
	}
	if closeErr != nil {
		_ = os.Remove(path)
		return "", closeErr
	}
	if n > m.maxDownload() {
		_ = os.Remove(path)
		return "", fmt.Errorf("安裝包檔案過大")
	}
	if n < 2 {
		_ = os.Remove(path)
		return "", fmt.Errorf("安裝包檔案損毀")
	}
	head, err := os.ReadFile(path)
	if err != nil {
		_ = os.Remove(path)
		return "", err
	}
	if !bytes.HasPrefix(head, []byte("MZ")) {
		_ = os.Remove(path)
		logUpdate("Downloaded file is not a PE executable")
		return "", fmt.Errorf("下載檔案不是有效的安裝包")
	}
	logUpdate("Downloaded %s (%d bytes) -> %s", info.DownloadURL, n, path)
	return path, nil
}

func (m *Manager) StartUpdate(installerPath string) error {
	logUpdate("Launching installer: %s", installerPath)
	if err := launchInstaller(installerPath); err != nil {
		logUpdate("Launch installer error: %v", err)
		return err
	}
	logUpdate("Installer launched successfully")
	return nil
}
