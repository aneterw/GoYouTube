//go:build !windows

package updater

import "fmt"

func launchInstaller(installerPath string) error {
	return fmt.Errorf("自動更新僅支援 Windows：%s", installerPath)
}
