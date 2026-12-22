export interface MediaItem {
  id: string;
  kind: "video" | "channel";
  title: string;
  channelId?: string;
  channelName: string;
  thumbnail: string;
  duration: string;
  publishedAt: string;
}

export interface SearchResult {
  items: MediaItem[];
  nextPageToken: string;
}

export interface HistoryEntry {
  id: number;
  query: string;
  createdAt: string;
}

export type ViewMode = "search" | "channel";
