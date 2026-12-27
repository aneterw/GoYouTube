//go:build windows

package updater

import (
	"os/exec"
	"syscall"
)

func startDetached(scriptPath string) error {
	cmd := exec.Command("powershell.exe",
		"-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
		"-WindowStyle", "Hidden", "-File", scriptPath)
	cmd.SysProcAttr = &syscall.SysProcAttr{
		HideWindow:    true,
		CreationFlags: 0x00000008 | syscall.CREATE_NEW_PROCESS_GROUP,
	}
	return cmd.Start()
}
