package updater

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCompareVersions(t *testing.T) {
	cases := []struct {
		a, b string
		want int
	}{
		{"v0.5.1", "0.5.0", 1},
		{"0.5.0", "v0.5.1", -1},
		{"v0.5.1", "v0.5.1", 0},
		{"v1.0.0", "v0.9.9", 1},
		{"v0.5.1", "v0.5.1-beta.1", 1},
		{"v0.10.0", "v0.9.9", 1},
	}
	for _, tc := range cases {
		got := CompareVersions(tc.a, tc.b)
		if (got > 0) != (tc.want > 0) || (got < 0) != (tc.want < 0) || (got == 0) != (tc.want == 0) {
			t.Errorf("CompareVersions(%q, %q) = %d, want %d", tc.a, tc.b, got, tc.want)
		}
	}
}

func TestCheckAndDownload(t *testing.T) {
	installerBytes := append([]byte("MZ"), []byte("fake-installer-binary")...)
	var srv *httptest.Server
	srv = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/latest":
			w.Header().Set("Content-Type", "application/json")
			fmt.Fprintf(w, `{"tag_name":"v0.5.2","assets":[{"name":"GoYouTube-Setup-v0.5.2.exe","browser_download_url":%q}]}`, srv.URL+"/download")
		case "/download":
			_, _ = w.Write(installerBytes)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()

	dir := t.TempDir()
	m := New("0.5.1")
	m.APIURL = srv.URL + "/latest"
	m.HTTPClient = srv.Client()
	m.TempDir = dir

	info, err := m.Check(context.Background())
	if err != nil {
		t.Fatalf("Check: %v", err)
	}
	if !info.HasUpdate || info.LatestVersion != "v0.5.2" || info.CurrentVersion != "v0.5.1" {
		t.Fatalf("unexpected update info: %+v", info)
	}
	if info.AssetName != "GoYouTube-Setup-v0.5.2.exe" {
		t.Fatalf("unexpected asset: %+v", info)
	}

	path, err := m.Download(context.Background(), info)
	if err != nil {
		t.Fatalf("Download: %v", err)
	}
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("ReadFile: %v", err)
	}
	if string(data) != string(installerBytes) {
		t.Fatalf("downloaded content mismatch")
	}
	if filepath.Dir(path) != dir {
		t.Fatalf("download path outside temp dir: %s", path)
	}
}

func TestDownloadRejectsInvalidPE(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = w.Write([]byte("<html>not an installer</html>"))
	}))
	defer srv.Close()

	m := New("0.5.1")
	m.HTTPClient = srv.Client()
	m.TempDir = t.TempDir()
	_, err := m.Download(context.Background(), &Info{DownloadURL: srv.URL, AssetName: "GoYouTube-Setup-v9.9.9.exe"})
	if err == nil {
		t.Fatal("expected error for non-PE download")
	}
}

func TestCheckNoUpdate(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `{"tag_name":"v0.5.1","assets":[{"name":"GoYouTube-Setup-v0.5.1.exe","browser_download_url":"http://example.invalid/x.exe"}]}`)
	}))
	defer srv.Close()

	m := New("0.5.1")
	m.APIURL = srv.URL
	m.HTTPClient = srv.Client()
	info, err := m.Check(context.Background())
	if err != nil {
		t.Fatalf("Check: %v", err)
	}
	if info.HasUpdate {
		t.Fatalf("expected no update, got %+v", info)
	}
}

func TestInstallerArguments(t *testing.T) {
	if !strings.Contains(installerArguments, "/VERYSILENT") || !strings.Contains(installerArguments, "/CLOSEAPPLICATIONS") {
		t.Fatalf("unexpected installer arguments: %s", installerArguments)
	}
}
