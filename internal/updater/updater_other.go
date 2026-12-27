//go:build !windows

package updater

import "os/exec"

func startDetached(scriptPath string) error {
	cmd := exec.Command("pwsh", "-NoProfile", "-NonInteractive", "-File", scriptPath)
	return cmd.Start()
}
