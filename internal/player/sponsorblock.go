package player

import (
	"context"
	"encoding/json"
	"net/http"
	"net/url"
	"strings"
	"time"
)

const sponsorBlockAPI = "https://sponsor.ajay.app/api/skipSegments"

// SkipSegment represents a SponsorBlock timestamp range to skip during playback.
type SkipSegment struct {
	Start    float64 `json:"start"`
	End      float64 `json:"end"`
	Category string  `json:"category"`
}

// FetchSponsorSegments queries the public SponsorBlock API for sponsor/intro/outro segments.
// Returns an empty slice if none exist or the video is not indexed (HTTP 404).
func FetchSponsorSegments(ctx context.Context, videoID string) ([]SkipSegment, error) {
	videoID = strings.TrimSpace(videoID)
	if videoID == "" {
		return []SkipSegment{}, nil
	}

	params := url.Values{}
	params.Set("videoID", videoID)
	params.Add("category", "sponsor")
	params.Add("category", "selfpromo")
	params.Add("category", "intro")
	params.Add("category", "outro")
	params.Add("category", "interaction")

	reqURL := sponsorBlockAPI + "?" + params.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, reqURL, nil)
	if err != nil {
		return nil, err
	}

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return []SkipSegment{}, nil
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound || resp.StatusCode != http.StatusOK {
		return []SkipSegment{}, nil
	}

	var raw []struct {
		Segment  []float64 `json:"segment"`
		Category string    `json:"category"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return []SkipSegment{}, nil
	}

	segments := make([]SkipSegment, 0, len(raw))
	for _, item := range raw {
		if len(item.Segment) == 2 && item.Segment[1] > item.Segment[0] {
			segments = append(segments, SkipSegment{
				Start:    item.Segment[0],
				End:      item.Segment[1],
				Category: item.Category,
			})
		}
	}
	return segments, nil
}
