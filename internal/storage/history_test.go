package storage

import (
	"os"
	"path/filepath"
	"testing"
)

func openTempRepo(t *testing.T) *HistoryRepo {
	t.Helper()
	dir := t.TempDir()
	repo, err := Open(filepath.Join(dir, "history.db"))
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	t.Cleanup(func() { _ = repo.DB.Close() })
	return repo
}

func TestHistorySaveListDelete(t *testing.T) {
	repo := openTempRepo(t)

	_ = repo.Save("cats")
	_ = repo.Save("dogs")
	_ = repo.Save("cats") // upsert, should not duplicate

	list, err := repo.List()
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(list) != 2 {
		t.Fatalf("List len = %d, want 2: %+v", len(list), list)
	}

	// Delete the first entry (most recent)
	if err := repo.Delete(list[0].ID); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	list, _ = repo.List()
	if len(list) != 1 {
		t.Fatalf("after Delete len = %d, want 1", len(list))
	}

	if err := repo.ClearAll(); err != nil {
		t.Fatalf("ClearAll: %v", err)
	}
	list, _ = repo.List()
	if len(list) != 0 {
		t.Fatalf("after ClearAll len = %d, want 0", len(list))
	}
}

func TestSettingsRoundtrip(t *testing.T) {
	repo := openTempRepo(t)

	if v, err := repo.GetSetting("youtube_api_key"); err != nil {
		t.Fatalf("GetSetting: %v", err)
	} else if v != "" {
		t.Fatalf("GetSetting missing key = %q, want empty", v)
	}

	if err := repo.SetSetting("youtube_api_key", "abc123"); err != nil {
		t.Fatalf("SetSetting: %v", err)
	}
	if v, _ := repo.GetSetting("youtube_api_key"); v != "abc123" {
		t.Fatalf("GetSetting = %q, want abc123", v)
	}

	// overwrite
	if err := repo.SetSetting("youtube_api_key", "xyz"); err != nil {
		t.Fatalf("SetSetting overwrite: %v", err)
	}
	if v, _ := repo.GetSetting("youtube_api_key"); v != "xyz" {
		t.Fatalf("GetSetting after overwrite = %q, want xyz", v)
	}
}

func TestDefaultDBPath(t *testing.T) {
	if os.Getenv("APPDATA") != "" {
		t.Skip("APPDATA set; DefaultDBPath would create real dir")
	}
	if p, err := DefaultDBPath(); err != nil {
		t.Fatalf("DefaultDBPath: %v", err)
	} else if p == "" {
		t.Fatal("DefaultDBPath = empty")
	}
}
