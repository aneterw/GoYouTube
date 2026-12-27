package updater

import (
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

const DefaultAPIURL = "https://api.github.com/repos/aneterw/GoYouTube/releases/latest"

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
	return &http.Client{Timeout: 15 * time.Second}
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
		return info, err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "GoYouTube-Updater")

	resp, err := m.httpClient().Do(req)
	if err != nil {
		return info, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return info, fmt.Errorf("GitHub API 錯誤 (HTTP %d)", resp.StatusCode)
	}

	var release githubRelease
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&release); err != nil {
		return info, err
	}

	info.LatestVersion = normalizeVersion(release.TagName)
	if info.LatestVersion == "" || CompareVersions(info.LatestVersion, info.CurrentVersion) <= 0 {
		return info, nil
	}
	info.AssetName, info.DownloadURL = selectAsset(release)
	info.HasUpdate = info.DownloadURL != ""
	return info, nil
}

var safeFileName = regexp.MustCompile(`[^A-Za-z0-9._-]+`)

func (m *Manager) Download(ctx context.Context, info *Info) (string, error) {
	if info == nil || info.DownloadURL == "" {
		return "", fmt.Errorf("找不到可下載的安裝包")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, info.DownloadURL, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("User-Agent", "GoYouTube-Updater")

	resp, err := m.httpClient().Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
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
	return path, nil
}

func psQuote(s string) string {
	return "'" + strings.ReplaceAll(s, "'", "''") + "'"
}

func buildUpdaterScript(installerPath, currentExe string, pid int) string {
	return fmt.Sprintf(`$ErrorActionPreference = 'SilentlyContinue'
$targetPid = %d
$installer = %s
$currentExe = %s
for ($i = 0; $i -lt 60; $i++) {
    if (-not (Get-Process -Id $targetPid -ErrorAction SilentlyContinue)) { break }
    Start-Sleep -Milliseconds 500
}
$exitCode = -1
$argsList = '/VERYSILENT','/NORESTART','/SP-','/NOCANCEL','/CLOSEAPPLICATIONS'
try {
    $p = Start-Process -FilePath $installer -ArgumentList $argsList -Verb RunAs -Wait -PassThru
    $exitCode = $p.ExitCode
} catch {
    try {
        $p = Start-Process -FilePath $installer -ArgumentList $argsList -Wait -PassThru
        $exitCode = $p.ExitCode
    } catch { $exitCode = -1 }
}
$installed = $null
$keys = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\C7E3A5F2-9B41-4D8E-A6D2-3F5B8C1E0A77_is1',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\C7E3A5F2-9B41-4D8E-A6D2-3F5B8C1E0A77_is1',
    'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\C7E3A5F2-9B41-4D8E-A6D2-3F5B8C1E0A77_is1'
)
foreach ($k in $keys) {
    $prop = Get-ItemProperty -Path $k -ErrorAction SilentlyContinue
    if ($prop -and $prop.InstallLocation) {
        $candidate = Join-Path $prop.InstallLocation 'GoYouTube.exe'
        if (Test-Path -LiteralPath $candidate) { $installed = $candidate; break }
    }
}
if (-not $installed) {
    foreach ($candidate in @("$env:ProgramFiles\GoYouTube\GoYouTube.exe", "${env:ProgramFiles(x86)}\GoYouTube\GoYouTube.exe", "$env:LOCALAPPDATA\Programs\GoYouTube\GoYouTube.exe")) {
        if (Test-Path -LiteralPath $candidate) { $installed = $candidate; break }
    }
}
if ($exitCode -eq 0 -and $installed) {
    Start-Process -FilePath $installed
} elseif ($currentExe -and (Test-Path -LiteralPath $currentExe)) {
    Start-Process -FilePath $currentExe
}
Remove-Item -LiteralPath $installer -Force -ErrorAction SilentlyContinue
`, pid, psQuote(installerPath), psQuote(currentExe))
}

func (m *Manager) StartUpdate(installerPath, currentExe string, pid int) error {
	script, err := os.CreateTemp(m.tempDir(), "GoYouTube-updater-*.ps1")
	if err != nil {
		return err
	}
	scriptPath := script.Name()
	if _, err := script.WriteString(buildUpdaterScript(installerPath, currentExe, pid)); err != nil {
		_ = script.Close()
		_ = os.Remove(scriptPath)
		return err
	}
	if err := script.Close(); err != nil {
		_ = os.Remove(scriptPath)
		return err
	}

	if err := startDetached(scriptPath); err != nil {
		_ = os.Remove(scriptPath)
		return err
	}
	return nil
}
