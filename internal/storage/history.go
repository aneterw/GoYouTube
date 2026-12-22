package storage

import (
	"database/sql"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

type HistoryEntry struct {
	ID        int64  `json:"id"`
	Query     string `json:"query"`
	CreatedAt string `json:"createdAt"`
}

type HistoryRepo struct {
	DB *sql.DB
}

func DefaultDBPath() (string, error) {
	base := os.Getenv("APPDATA")
	if base == "" {
		home, err := os.UserHomeDir()
		if err != nil {
			return "", err
		}
		base = home
	}
	dir := filepath.Join(base, "GoYouTube")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", err
	}
	return filepath.Join(dir, "history.db"), nil
}

func Open(dbPath string) (*HistoryRepo, error) {
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, err
	}
	repo := &HistoryRepo{DB: db}
	if err := repo.Init(); err != nil {
		_ = db.Close()
		return nil, err
	}
	return repo, nil
}

func (r *HistoryRepo) Init() error {
	_, err := r.DB.Exec(`
CREATE TABLE IF NOT EXISTS search_history (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	query TEXT UNIQUE NOT NULL,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL
);
`)
	return err
}

func (r *HistoryRepo) Save(query string) error {
	_, err := r.DB.Exec(`
INSERT INTO search_history (query, created_at)
VALUES (?, CURRENT_TIMESTAMP)
ON CONFLICT(query) DO UPDATE SET created_at=CURRENT_TIMESTAMP;
`, query)
	return err
}

func (r *HistoryRepo) List() ([]HistoryEntry, error) {
	rows, err := r.DB.Query(`SELECT id, query, created_at FROM search_history ORDER BY created_at DESC LIMIT 50`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []HistoryEntry
	for rows.Next() {
		var e HistoryEntry
		if err := rows.Scan(&e.ID, &e.Query, &e.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, e)
	}
	return list, nil
}

func (r *HistoryRepo) Delete(id int64) error {
	_, err := r.DB.Exec(`DELETE FROM search_history WHERE id = ?`, id)
	return err
}

func (r *HistoryRepo) ClearAll() error {
	_, err := r.DB.Exec(`DELETE FROM search_history`)
	return err
}

func (r *HistoryRepo) GetSetting(key string) (string, error) {
	var val string
	err := r.DB.QueryRow(`SELECT value FROM settings WHERE key = ?`, key).Scan(&val)
	if err == sql.ErrNoRows {
		return "", nil
	}
	return val, err
}

func (r *HistoryRepo) SetSetting(key, value string) error {
	_, err := r.DB.Exec(`
INSERT INTO settings (key, value)
VALUES (?, ?)
ON CONFLICT(key) DO UPDATE SET value=excluded.value;
`, key, value)
	return err
}
