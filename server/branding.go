package server

import (
	"encoding/json"
	"io"
	"net/http"
	"path"
	"strings"

	"github.com/navidrome/navidrome/log"

	"github.com/navidrome/navidrome/core/siteconfig"
)

// iconRoutes are the static icon files that the page and installed apps request by name.
var iconRoutes = map[string]bool{
	"favicon.ico": true, "favicon-16x16.png": true, "favicon-32x32.png": true,
	"android-chrome-192x192.png": true, "android-chrome-512x512.png": true,
	"apple-touch-icon.png": true, "apple-touch-icon-60x60.png": true, "apple-touch-icon-76x76.png": true,
	"apple-touch-icon-120x120.png": true, "apple-touch-icon-152x152.png": true, "apple-touch-icon-180x180.png": true,
}

func serveAsset(w http.ResponseWriter, slot string) bool {
	f, a, ok := siteconfig.OpenAsset(slot)
	if !ok {
		return false
	}
	defer f.Close()
	w.Header().Set("Content-Type", a.ContentType)
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	_, _ = io.Copy(w, f)
	return true
}

// brandingAssets answers requests for customised icons, images and the web manifest, and
// passes everything else to next.
func brandingAssets(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet || r.Method == http.MethodHead {
			name := path.Base(r.URL.Path)
			switch {
			case strings.HasSuffix(path.Dir(r.URL.Path), "/branding") && siteconfig.ValidSlot(name):
				if serveAsset(w, name) {
					return
				}
				http.NotFound(w, r)
				return
			case iconRoutes[name]:
				if serveAsset(w, siteconfig.SlotIcon) {
					return
				}
			case name == "manifest.webmanifest":
				serveManifest(w)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func serveManifest(w http.ResponseWriter) {
	b := siteconfig.GetBranding()
	icons := []map[string]string{
		{"src": "./android-chrome-192x192.png", "sizes": "192x192", "type": "image/png"},
		{"src": "./android-chrome-512x512.png", "sizes": "512x512", "type": "image/png"},
	}
	if a, ok := b.Assets[siteconfig.SlotIcon]; ok {
		for _, i := range icons {
			i["type"] = a.ContentType
		}
	}
	theme, bg := b.ThemeColor, b.BackgroundColor
	if theme == "" {
		theme = "blue"
	}
	if bg == "" {
		bg = "white"
	}
	m := map[string]any{
		"name":             b.Name(),
		"short_name":       b.Short(),
		"description":      b.Desc(),
		"categories":       []string{"music", "entertainment"},
		"display":          "standalone",
		"start_url":        "./",
		"background_color": bg,
		"theme_color":      theme,
		"icons":            icons,
	}
	w.Header().Set("Content-Type", "application/manifest+json")
	w.Header().Set("Cache-Control", "no-cache")
	if err := json.NewEncoder(w).Encode(m); err != nil {
		log.Debug("Could not write web manifest", err)
	}
}
