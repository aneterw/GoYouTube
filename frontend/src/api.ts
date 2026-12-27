import { HistoryEntry, SearchResult, UpdateInfo } from "./types";
import type { MediaItem } from "./types";

export interface SearchSessionPayload {
  query: string;
  items: MediaItem[];
  nextPageToken: string;
  sortNewestFirst: boolean;
}

declare global {
  interface Window {
    go?: {
      app?: {
        App?: {
          Search: (query: string, pageToken: string) => Promise<SearchResult>;
          GetChannelVideos: (channelId: string, pageToken: string) => Promise<SearchResult>;
          ListHistory: () => Promise<HistoryEntry[]>;
          DeleteHistory: (id: number) => Promise<void>;
          ClearHistory: () => Promise<void>;
          SaveAPIKey: (key: string) => Promise<void>;
          PlayExternalMPV: (videoId: string) => Promise<void>;
          CheckUpdate: () => Promise<UpdateInfo>;
          InstallUpdate: () => Promise<void>;
          GetVersion: () => Promise<string>;
          GetLanguage: () => Promise<string>;
          SaveLanguage: (lang: string) => Promise<void>;
          LoadSearchSession: () => Promise<SearchSessionPayload>;
          SaveSearchSession: (session: SearchSessionPayload) => Promise<void>;
        };
      };
    };
  }
}

const appApi = () => window.go?.app?.App;

export const api = {
  search: (query: string, pageToken = "") => appApi()!.Search(query, pageToken),
  getChannelVideos: (channelId: string, pageToken = "") =>
    appApi()!.GetChannelVideos(channelId, pageToken),
  listHistory: () => appApi()!.ListHistory(),
  deleteHistory: (id: number) => appApi()!.DeleteHistory(id),
  clearHistory: () => appApi()!.ClearHistory(),
  saveAPIKey: (key: string) => appApi()!.SaveAPIKey(key),
  playExternalMPV: (videoId: string) => appApi()!.PlayExternalMPV(videoId),
  checkUpdate: () => appApi()!.CheckUpdate(),
  installUpdate: () => appApi()!.InstallUpdate(),
  getVersion: () => appApi()!.GetVersion(),
  getLanguage: () => appApi()!.GetLanguage(),
  saveLanguage: (lang: string) => appApi()!.SaveLanguage(lang),
  loadSearchSession: () => appApi()!.LoadSearchSession(),
  saveSearchSession: (session: SearchSessionPayload) => appApi()!.SaveSearchSession(session),
};
