package youtube

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type Client struct {
	APIKey     string
	HTTPClient *http.Client
	// BaseURL is the YouTube Data API base URL. Defaults to
	// https://www.googleapis.com/youtube/v3; override in tests.
	BaseURL string
}

const defaultBaseURL = "https://www.googleapis.com/youtube/v3"

func NewClient(apiKey string) *Client {
	return &Client{
		APIKey:  apiKey,
		BaseURL: defaultBaseURL,
		HTTPClient: &http.Client{
			Timeout: 15 * time.Second,
		},
	}
}

func (c *Client) apiBase() string {
	if c.BaseURL != "" {
		return c.BaseURL
	}
	return defaultBaseURL
}

func (c *Client) Search(ctx context.Context, query, pageToken string) (*SearchResult, error) {
	if strings.TrimSpace(c.APIKey) == "" {
		return nil, fmt.Errorf("尚未設定 YouTube API Key，請於右上角「設定」輸入或設定環境變數 YOUTUBE_API_KEY")
	}

	params := url.Values{}
	params.Set("part", "snippet")
	params.Set("type", "video,channel")
	params.Set("maxResults", "30")
	params.Set("q", query)
	params.Set("key", c.APIKey)
	if pageToken != "" {
		params.Set("pageToken", pageToken)
	}

	reqURL := c.apiBase() + "/search?" + params.Encode()
	return c.doSearch(ctx, reqURL)
}

func (c *Client) ChannelVideos(ctx context.Context, channelID, pageToken string) (*SearchResult, error) {
	if strings.TrimSpace(c.APIKey) == "" {
		return nil, fmt.Errorf("尚未設定 YouTube API Key，請於右上角「設定」輸入或設定環境變數 YOUTUBE_API_KEY")
	}

	params := url.Values{}
	params.Set("part", "snippet")
	params.Set("type", "video")
	params.Set("channelId", channelID)
	params.Set("order", "date")
	params.Set("maxResults", "30")
	params.Set("key", c.APIKey)
	if pageToken != "" {
		params.Set("pageToken", pageToken)
	}

	reqURL := c.apiBase() + "/search?" + params.Encode()
	return c.doSearch(ctx, reqURL)
}

func (c *Client) doSearch(ctx context.Context, reqURL string) (*SearchResult, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, reqURL, nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.HTTPClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("YouTube API 錯誤 (HTTP %d)", resp.StatusCode)
	}

	var raw struct {
		NextPageToken string `json:"nextPageToken"`
		Items         []struct {
			ID struct {
				Kind      string `json:"kind"`
				VideoID   string `json:"videoId"`
				ChannelID string `json:"channelId"`
			} `json:"id"`
			Snippet struct {
				Title        string `json:"title"`
				ChannelID    string `json:"channelId"`
				ChannelTitle string `json:"channelTitle"`
				PublishedAt  string `json:"publishedAt"`
				Thumbnails   struct {
					Medium struct {
						URL string `json:"url"`
					} `json:"medium"`
				} `json:"thumbnails"`
			} `json:"snippet"`
		} `json:"items"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, err
	}

	res := &SearchResult{
		NextPageToken: raw.NextPageToken,
		Items:         make([]Item, 0, len(raw.Items)),
	}
	var videoIDs []string
	for _, it := range raw.Items {
		item := Item{
			Title:       it.Snippet.Title,
			ChannelID:   it.Snippet.ChannelID,
			ChannelName: it.Snippet.ChannelTitle,
			Thumbnail:   it.Snippet.Thumbnails.Medium.URL,
			PublishedAt: it.Snippet.PublishedAt,
		}
		if strings.HasSuffix(it.ID.Kind, "#video") || it.ID.VideoID != "" {
			item.Kind = "video"
			item.ID = it.ID.VideoID
			videoIDs = append(videoIDs, it.ID.VideoID)
		} else {
			item.Kind = "channel"
			item.ID = it.ID.ChannelID
			if item.ChannelID == "" {
				item.ChannelID = it.ID.ChannelID
			}
			item.Duration = "頻道"
		}
		res.Items = append(res.Items, item)
	}

	if len(videoIDs) > 0 {
		if durations, err := c.fetchDurations(ctx, videoIDs); err == nil {
			for i := range res.Items {
				if res.Items[i].Kind == "video" {
					res.Items[i].Duration = durations[res.Items[i].ID]
				}
			}
		}
	}
	return res, nil
}

func (c *Client) fetchDurations(ctx context.Context, ids []string) (map[string]string, error) {
	params := url.Values{}
	params.Set("part", "contentDetails")
	params.Set("id", strings.Join(ids, ","))
	params.Set("key", c.APIKey)

	reqURL := c.apiBase() + "/videos?" + params.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, reqURL, nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.HTTPClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var raw struct {
		Items []struct {
			ID             string `json:"id"`
			ContentDetails struct {
				Duration string `json:"duration"`
			} `json:"contentDetails"`
		} `json:"items"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, err
	}

	result := make(map[string]string, len(raw.Items))
	for _, it := range raw.Items {
		result[it.ID] = FormatISODuration(it.ContentDetails.Duration)
	}
	return result, nil
}
