package app

import (
	"io/fs"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

// AppVersion is the application version stamped into the executable.
const AppVersion = "0.5.0"

func Run(assets fs.FS) error {
	application := NewApp()
	return wails.Run(&options.App{
		Title:     "GoYouTube",
		Width:     1920,
		Height:    1080,
		MinWidth:  1024,
		MinHeight: 640,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		OnStartup:  application.Startup,
		OnShutdown: application.Shutdown,
		Bind:       []interface{}{application},
	})
}
