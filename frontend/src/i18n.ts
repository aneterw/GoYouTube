export type Lang = "zh-TW" | "zh-CN" | "en" | "ja" | "es";

export interface LanguageOption {
  code: Lang;
  label: string;
  short: string;
}

export const languages: LanguageOption[] = [
  { code: "zh-TW", label: "繁體中文", short: "繁" },
  { code: "zh-CN", label: "简体中文", short: "简" },
  { code: "en", label: "English", short: "EN" },
  { code: "ja", label: "日本語", short: "日" },
  { code: "es", label: "Español", short: "ES" },
];

const messages: Record<Lang, Record<string, string>> = {
  "zh-TW": {
    searchPlaceholder: "搜尋影片或頻道...",
    clearSearch: "清空搜尋框",
    search: "搜尋",
    sortNewest: "更新優先",
    sortNewestTitle: "依上市時間由新到舊排序目前已載入的影片",
    settings: "設定",
    languageLabel: "介面語言",
    versionLabel: "目前版本",
    backToSearch: "← 返回搜尋結果",
    playWithMpv: "以 mpv 免廣告播放",
    closePlayer: "關閉播放器",
    settingsTitle: "設定 YouTube Data API v3 金鑰",
    apiKeyPlaceholder: "貼上 YOUTUBE_API_KEY",
    cancel: "取消",
    save: "儲存",
    saving: "儲存中...",
    saveFailed: "儲存失敗：",
    mpvFailed: "啟動 mpv 失敗：",
    noHistory: "尚無搜尋歷史",
    deleteHistoryEntry: "刪除此紀錄",
    clearAllHistory: "刪除所有歷史關鍵字",
    emptyResults: "沒有符合的影片或頻道",
    noKeyErr: "尚未設定 YouTube API Key，請於右上角「設定」輸入或設定環境變數 YOUTUBE_API_KEY",
    youtubeApiErr: "YouTube API 錯誤",
    updateBadgeTitle: "有新版本 {version}，點擊升級",
    updateTitle: "是否要升級到最新版本？",
    updateInfo: "最新版本 {version}，更新完成後將自動重新開啟 APP。",
    updating: "正在下載並安裝最新版本，完成後將自動重新開啟 APP...",
    updateFailed: "升級失敗：",
    confirmUpgrade: "確認升級",
    noUpdate: "目前已是最新版本",
    checkingUpdateFailed: "檢查更新失敗",
    downloadFailed: "下載最新版本失敗",
    startUpdateFailed: "啟動更新程序失敗",
    timeJustNow: "剛剛",
    timeMinutes: "{n} 分鐘前",
    timeHours: "{n} 小時前",
    timeDays: "{n} 天前",
    timeMonths: "{n} 個月前",
    timeYears: "{n} 年前",
  },
  "zh-CN": {
    searchPlaceholder: "搜索视频或频道...",
    clearSearch: "清空搜索框",
    search: "搜索",
    sortNewest: "最新优先",
    sortNewestTitle: "按发布时间由新到旧排序当前已加载的视频",
    settings: "设置",
    languageLabel: "界面语言",
    versionLabel: "当前版本",
    backToSearch: "← 返回搜索结果",
    playWithMpv: "使用 mpv 无广告播放",
    closePlayer: "关闭播放器",
    settingsTitle: "设置 YouTube Data API v3 密钥",
    apiKeyPlaceholder: "粘贴 YOUTUBE_API_KEY",
    cancel: "取消",
    save: "保存",
    saving: "保存中...",
    saveFailed: "保存失败：",
    mpvFailed: "启动 mpv 失败：",
    noHistory: "暂无搜索历史",
    deleteHistoryEntry: "删除此记录",
    clearAllHistory: "删除所有历史关键词",
    emptyResults: "没有符合条件的视频或频道",
    noKeyErr: "尚未设置 YouTube API Key，请在右上角「设置」输入或设置环境变量 YOUTUBE_API_KEY",
    youtubeApiErr: "YouTube API 错误",
    updateBadgeTitle: "有新版本 {version}，点击升级",
    updateTitle: "是否要升级到最新版本？",
    updateInfo: "最新版本 {version}，更新完成后将自动重新打开 APP。",
    updating: "正在下载并安装最新版本，完成后将自动重新打开 APP...",
    updateFailed: "升级失败：",
    confirmUpgrade: "确认升级",
    noUpdate: "当前已是最新版本",
    checkingUpdateFailed: "检查更新失败",
    downloadFailed: "下载最新版本失败",
    startUpdateFailed: "启动更新程序失败",
    timeJustNow: "刚刚",
    timeMinutes: "{n} 分钟前",
    timeHours: "{n} 小时前",
    timeDays: "{n} 天前",
    timeMonths: "{n} 个月前",
    timeYears: "{n} 年前",
  },
  en: {
    searchPlaceholder: "Search videos or channels...",
    clearSearch: "Clear search box",
    search: "Search",
    sortNewest: "Newest first",
    sortNewestTitle: "Sort loaded videos by publish date, newest first",
    settings: "Settings",
    languageLabel: "Interface language",
    versionLabel: "Current version",
    backToSearch: "← Back to search results",
    playWithMpv: "Play ad-free with mpv",
    closePlayer: "Close player",
    settingsTitle: "Set YouTube Data API v3 key",
    apiKeyPlaceholder: "Paste YOUTUBE_API_KEY",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    saveFailed: "Save failed: ",
    mpvFailed: "Failed to launch mpv: ",
    noHistory: "No search history yet",
    deleteHistoryEntry: "Delete this entry",
    clearAllHistory: "Delete all history keywords",
    emptyResults: "No matching videos or channels",
    noKeyErr: "YouTube API Key is not set. Enter it in Settings (top right) or set YOUTUBE_API_KEY.",
    youtubeApiErr: "YouTube API error",
    updateBadgeTitle: "New version {version} available — click to upgrade",
    updateTitle: "Upgrade to the latest version?",
    updateInfo: "Latest version {version}. The app will relaunch automatically after the update.",
    updating: "Downloading and installing the latest version, the app will relaunch automatically...",
    updateFailed: "Upgrade failed: ",
    confirmUpgrade: "Upgrade",
    noUpdate: "Already up to date",
    checkingUpdateFailed: "Failed to check for updates",
    downloadFailed: "Failed to download the latest version",
    startUpdateFailed: "Failed to start the updater",
    timeJustNow: "Just now",
    timeMinutes: "{n} min ago",
    timeHours: "{n} hr ago",
    timeDays: "{n} days ago",
    timeMonths: "{n} months ago",
    timeYears: "{n} years ago",
  },
  ja: {
    searchPlaceholder: "動画やチャンネルを検索...",
    clearSearch: "検索欄をクリア",
    search: "検索",
    sortNewest: "新着順",
    sortNewestTitle: "読み込み済みの動画を公開日時が新しい順に並べ替えます",
    settings: "設定",
    languageLabel: "表示言語",
    versionLabel: "現在のバージョン",
    backToSearch: "← 検索結果へ戻る",
    playWithMpv: "mpv で広告なし再生",
    closePlayer: "プレイヤーを閉じる",
    settingsTitle: "YouTube Data API v3 キーを設定",
    apiKeyPlaceholder: "YOUTUBE_API_KEY を貼り付け",
    cancel: "キャンセル",
    save: "保存",
    saving: "保存中...",
    saveFailed: "保存に失敗しました：",
    mpvFailed: "mpv の起動に失敗しました：",
    noHistory: "検索履歴はまだありません",
    deleteHistoryEntry: "この履歴を削除",
    clearAllHistory: "すべての検索履歴を削除",
    emptyResults: "該当する動画やチャンネルがありません",
    noKeyErr: "YouTube API Key が未設定です。右上の「設定」から入力するか、環境変数 YOUTUBE_API_KEY を設定してください。",
    youtubeApiErr: "YouTube API エラー",
    updateBadgeTitle: "新しいバージョン {version} があります。クリックして更新",
    updateTitle: "最新バージョンにアップデートしますか？",
    updateInfo: "最新バージョン {version}。更新後、アプリは自動的に再起動します。",
    updating: "最新バージョンをダウンロードしてインストール中... 完了後に自動で再起動します。",
    updateFailed: "アップデートに失敗しました：",
    confirmUpgrade: "アップデート",
    noUpdate: "すでに最新バージョンです",
    checkingUpdateFailed: "更新の確認に失敗しました",
    downloadFailed: "最新バージョンのダウンロードに失敗しました",
    startUpdateFailed: "アップデータの起動に失敗しました",
    timeJustNow: "たった今",
    timeMinutes: "{n} 分前",
    timeHours: "{n} 時間前",
    timeDays: "{n} 日前",
    timeMonths: "{n} か月前",
    timeYears: "{n} 年前",
  },
  es: {
    searchPlaceholder: "Buscar vídeos o canales...",
    clearSearch: "Borrar búsqueda",
    search: "Buscar",
    sortNewest: "Más recientes",
    sortNewestTitle: "Ordenar los vídeos cargados por fecha de publicación, más recientes primero",
    settings: "Ajustes",
    languageLabel: "Idioma de la interfaz",
    versionLabel: "Versión actual",
    backToSearch: "← Volver a los resultados",
    playWithMpv: "Reproducir sin anuncios con mpv",
    closePlayer: "Cerrar reproductor",
    settingsTitle: "Configurar la clave de YouTube Data API v3",
    apiKeyPlaceholder: "Pega YOUTUBE_API_KEY",
    cancel: "Cancelar",
    save: "Guardar",
    saving: "Guardando...",
    saveFailed: "Error al guardar: ",
    mpvFailed: "No se pudo iniciar mpv: ",
    noHistory: "Aún no hay historial de búsqueda",
    deleteHistoryEntry: "Eliminar este registro",
    clearAllHistory: "Eliminar todo el historial",
    emptyResults: "No hay vídeos ni canales coincidentes",
    noKeyErr: "La clave de YouTube API no está configurada. Introúcela en Ajustes (arriba a la derecha) o define YOUTUBE_API_KEY.",
    youtubeApiErr: "Error de YouTube API",
    updateBadgeTitle: "Nueva versión {version} disponible: haz clic para actualizar",
    updateTitle: "¿Actualizar a la última versión?",
    updateInfo: "Última versión {version}. La aplicación se reiniciará automáticamente tras la actualización.",
    updating: "Descargando e instalando la última versión, la aplicación se reiniciará automáticamente...",
    updateFailed: "Error al actualizar: ",
    confirmUpgrade: "Actualizar",
    noUpdate: "Ya está al día",
    checkingUpdateFailed: "No se pudo comprobar la actualización",
    downloadFailed: "No se pudo descargar la última versión",
    startUpdateFailed: "No se pudo iniciar el actualizador",
    timeJustNow: "Ahora mismo",
    timeMinutes: "hace {n} min",
    timeHours: "hace {n} h",
    timeDays: "hace {n} días",
    timeMonths: "hace {n} meses",
    timeYears: "hace {n} años",
  },
};

let currentLang: Lang = "zh-TW";

export function getLanguage(): Lang {
  return currentLang;
}

export function setLanguage(lang: Lang): void {
  currentLang = messages[lang] ? lang : "zh-TW";
  document.documentElement.lang = currentLang;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let text = messages[currentLang]?.[key] ?? messages["zh-TW"][key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function localizeError(raw: unknown): string {
  const msg = String(raw);
  if (msg.includes("尚未設定 YouTube API Key") || msg.includes("YouTube API Key")) {
    return t("noKeyErr");
  }
  const prefixes: [string, string][] = [
    ["檢查更新失敗", "checkingUpdateFailed"],
    ["下載最新版本失敗", "downloadFailed"],
    ["啟動更新程序失敗", "startUpdateFailed"],
    ["目前已是最新版本", "noUpdate"],
    ["YouTube API 錯誤", "youtubeApiErr"],
    ["啟動 mpv 失敗", "mpvFailed"],
    ["儲存失敗", "saveFailed"],
    ["升級失敗", "updateFailed"],
  ];
  for (const [prefix, key] of prefixes) {
    if (msg.startsWith(prefix)) {
      const rest = msg.slice(prefix.length).replace(/^[：:\s]*/, "");
      return t(key) + rest;
    }
  }
  return msg;
}
