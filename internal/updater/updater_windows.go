//go:build windows

package updater

import (
	"fmt"

	"golang.org/x/sys/windows"
)

func launchInstaller(installerPath string) error {
	verb, err := windows.UTF16PtrFromString("runas")
	if err != nil {
		return err
	}
	file, err := windows.UTF16PtrFromString(installerPath)
	if err != nil {
		return err
	}
	args, err := windows.UTF16PtrFromString(installerArguments)
	if err != nil {
		return err
	}
	if err := windows.ShellExecute(0, verb, file, args, nil, windows.SW_SHOW); err != nil {
		return fmt.Errorf("ShellExecute(runas) 失敗: %w", err)
	}
	return nil
}
