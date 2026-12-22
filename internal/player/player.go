package player

import (
	"fmt"
	"os/exec"
	"syscall"
)

// PlayWithMPV launches mpv in the background without showing a console window.
func PlayWithMPV(videoID string) error {
	if videoID == "" {
		return fmt.Errorf("無效的影片 ID")
	}

	videoURL := "https://www.youtube.com/watch?v=" + videoID
	cmd := exec.Command("mpv", videoURL)
	cmd.SysProcAttr = &syscall.SysProcAttr{
		HideWindow: true,
	}

	if err := cmd.Start(); err != nil {
		return err
	}

	go func() {
		_ = cmd.Wait()
	}()

	return nil
}