package app

import (
	"path/filepath"
	"testing"

	"GoYouTube/internal/storage"
	"GoYouTube/internal/youtube"
)

func TestLanguagePersistence(t *testing.T) {
	a := NewApp()
	if lang, err := a.GetLanguage(); err != nil || lang != "zh-TW" {
		t.Fatalf("default language = %q, %v", lang, err)
	}
	repo, err := storage.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer repo.DB.Close()
	a.history = repo

	for _, lang := range []string{"zh-CN", "en", "ja", "es", "zh-TW"} {
		if err := a.SaveLanguage(lang); err != nil {
			t.Fatalf("SaveLanguage(%q): %v", lang, err)
		}
		got, err := a.GetLanguage()
		if err != nil || got != lang {
			t.Fatalf("GetLanguage = %q, %v; want %q", got, err, lang)
		}
	}
	if err := a.SaveLanguage("fr"); err == nil {
		t.Fatal("expected error for unsupported language")
	}
	if got, _ := a.GetLanguage(); got != "zh-TW" {
		t.Fatalf("invalid language changed stored value to %q", got)
	}
}

func TestSearchSessionPersistence(t *testing.T) {
	a := NewApp()
	repo, err := storage.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	defer repo.DB.Close()
	a.history = repo

	session, err := a.LoadSearchSession()
	if err != nil || session.Query != "" || len(session.Items) != 0 {
		t.Fatalf("empty session = %+v, %v", session, err)
	}

	want := SearchSession{
		Query:           "golang tutorial",
		NextPageToken:   "TOKEN123",
		SortNewestFirst: true,
		Items: []youtube.Item{
			{ID: "abc", Kind: "video", Title: "Intro", PublishedAt: "2026-01-01T00:00:00Z"},
		},
	}
	if err := a.SaveSearchSession(want); err != nil {
		t.Fatalf("SaveSearchSession: %v", err)
	}
	got, err := a.LoadSearchSession()
	if err != nil {
		t.Fatalf("LoadSearchSession: %v", err)
	}
	if got.Query != want.Query || got.NextPageToken != want.NextPageToken || !got.SortNewestFirst || len(got.Items) != 1 || got.Items[0].ID != "abc" {
		t.Fatalf("roundtrip mismatch: %+v", got)
	}

	large := SearchSession{Query: "many", Items: make([]youtube.Item, maxSessionItems+25)}
	if err := a.SaveSearchSession(large); err != nil {
		t.Fatalf("SaveSearchSession large: %v", err)
	}
	got, err = a.LoadSearchSession()
	if err != nil || len(got.Items) != maxSessionItems {
		t.Fatalf("expected capped items, got %d, %v", len(got.Items), err)
	}
}
