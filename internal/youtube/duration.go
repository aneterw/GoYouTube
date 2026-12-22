package youtube

import (
	"fmt"
	"regexp"
	"strconv"
)

var isoDurationRe = regexp.MustCompile(`^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$`)

// FormatISODuration converts YouTube ISO 8601 duration (e.g. PT1H2M30S) into h:mm:ss or m:ss.
func FormatISODuration(iso string) string {
	matches := isoDurationRe.FindStringSubmatch(iso)
	if matches == nil {
		return ""
	}
	days, _ := strconv.Atoi(matches[1])
	hours, _ := strconv.Atoi(matches[2])
	minutes, _ := strconv.Atoi(matches[3])
	seconds, _ := strconv.Atoi(matches[4])

	totalHours := days*24 + hours
	if totalHours > 0 {
		return fmt.Sprintf("%d:%02d:%02d", totalHours, minutes, seconds)
	}
	return fmt.Sprintf("%d:%02d", minutes, seconds)
}
