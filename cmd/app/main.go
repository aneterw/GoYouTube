package main

import (
	"log"

	"GoYouTube/frontend"
	"GoYouTube/internal/app"
)

func main() {
	if err := app.Run(frontend.Assets); err != nil {
		log.Fatal(err)
	}
}
