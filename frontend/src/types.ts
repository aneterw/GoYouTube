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

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  assetName: string;
  downloadURL: string;
  hasUpdate: boolean;
}

export type ViewMode = "search" | "channel";
