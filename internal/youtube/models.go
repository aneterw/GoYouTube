package youtube

type Item struct {
	ID          string `json:"id"`
	Kind        string `json:"kind"` // "video" or "channel"
	Title       string `json:"title"`
	ChannelID   string `json:"channelId"`
	ChannelName string `json:"channelName"`
	Thumbnail   string `json:"thumbnail"`
	Duration    string `json:"duration"`
	PublishedAt string `json:"publishedAt"`
}

type SearchResult struct {
	Items         []Item `json:"items"`
	NextPageToken string `json:"nextPageToken"`
}
