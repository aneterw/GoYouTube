package app

import "GoYouTube/internal/youtube"

type SearchSession struct {
	Query           string         `json:"query"`
	Items           []youtube.Item `json:"items"`
	NextPageToken   string         `json:"nextPageToken"`
	SortNewestFirst bool           `json:"sortNewestFirst"`
}

const (
	settingUILanguage    = "ui_language"
	settingSearchSession = "search_session"
	maxSessionItems      = 500
)

var allowedLanguages = map[string]bool{
	"zh-TW": true,
	"zh-CN": true,
	"en":    true,
	"ja":    true,
	"es":    true,
}

func emptySession() *SearchSession {
	return &SearchSession{Items: []youtube.Item{}}
}
