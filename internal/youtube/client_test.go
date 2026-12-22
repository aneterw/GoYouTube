package youtube

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

// newTestClient wires a Client to a fake YouTube API server.
func newTestClient(t *testing.T, handler http.HandlerFunc) *Client {
	t.Helper()
	srv := httptest.NewServer(handler)
	t.Cleanup(srv.Close)
	c := NewClient("test-key")
	c.BaseURL = srv.URL
	c.HTTPClient = srv.Client()
	return c
}

func TestSearchRequiresAPIKey(t *testing.T) {
	c := NewClient("")
	if _, err := c.Search(context.Background(), "cats", ""); err == nil {
		t.Fatalf("Search with empty key: want error, got nil")
	}
}

func TestSearchAndChannelVideos(t *testing.T) {
	var searchHits, videosHits int
	c := newTestClient(t, func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/search":
			searchHits++
			if r.URL.Query().Get("q") == "" && r.URL.Query().Get("channelId") == "" {
				w.WriteHeader(http.StatusBadRequest)
				return
			}
			_ = json.NewEncoder(w).Encode(map[string]any{
				"nextPageToken": "tok",
				"items": []map[string]any{
					{
						"id": map[string]string{"kind": "youtube#video", "videoId": "v1"},
						"snippet": map[string]any{
							"title": "Hello", "channelId": "c1", "channelTitle": "Chan",
							"publishedAt": "2026-01-01T00:00:00Z",
							"thumbnails": map[string]any{"medium": map[string]string{"url": "https://img/v1"}},
						},
					},
				},
			})
		case "/videos":
			videosHits++
			_ = json.NewEncoder(w).Encode(map[string]any{
				"items": []map[string]any{{"id": "v1", "contentDetails": map[string]string{"duration": "PT2M30S"}}},
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	})

	res, err := c.Search(context.Background(), "cats", "")
	if err != nil {
		t.Fatalf("Search: %v", err)
	}
	if len(res.Items) != 1 || res.Items[0].ID != "v1" || res.Items[0].Duration != "2:30" {
		t.Fatalf("Search item = %+v", res.Items[0])
	}
	if res.NextPageToken != "tok" {
		t.Fatalf("NextPageToken = %q", res.NextPageToken)
	}
	if cres, err := c.ChannelVideos(context.Background(), "c1", ""); err != nil {
		t.Fatalf("ChannelVideos: %v", err)
	} else if len(cres.Items) != 1 {
		t.Fatalf("ChannelVideos items = %+v", cres.Items)
	}
	if searchHits != 2 || videosHits != 2 {
		t.Fatalf("hits search=%d videos=%d", searchHits, videosHits)
	}
}

func TestSearchHTTPError(t *testing.T) {
	c := newTestClient(t, func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusUnauthorized)
		_ = json.NewEncoder(w).Encode(map[string]any{"error": map[string]string{"message": "bad key"}})
	})
	if _, err := c.Search(context.Background(), "cats", ""); err == nil {
		t.Fatalf("Search with HTTP 401: want error, got nil")
	}
}
