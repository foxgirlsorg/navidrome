package siteconfig

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/navidrome/navidrome/conf"
)

// Asset slots administrators can replace.
const (
	SlotLogo              = "logo"
	SlotIcon              = "icon"
	SlotAlbumPlaceholder  = "album_placeholder"
	SlotArtistPlaceholder = "artist_placeholder"
	SlotLoginBackground   = "login_background"
	SlotShareBackground   = "share_background"
	SlotShareLogo         = "share_logo"

	MaxAssetSize = 8 << 20
)

var assetSlots = []string{SlotLogo, SlotIcon, SlotAlbumPlaceholder, SlotArtistPlaceholder, SlotLoginBackground, SlotShareBackground, SlotShareLogo}

// allowedAssetTypes lists the accepted image types. SVG is not accepted: it can carry script and would be served from the app's own origin.
var allowedAssetTypes = map[string]bool{"image/png": true, "image/jpeg": true, "image/webp": true, "image/gif": true}

var colorRegex = regexp.MustCompile(`^#[0-9a-fA-F]{3,8}$`)

type Asset struct {
	ContentType string `json:"contentType"`
	UpdatedAt   int64  `json:"updatedAt"`
}

// Branding customises how the server presents itself. Empty text fields keep the built-in defaults.
type Branding struct {
	SiteName        string `json:"siteName,omitempty"`
	ShortName       string `json:"shortName,omitempty"`
	Description     string `json:"description,omitempty"`
	ThemeColor      string `json:"themeColor,omitempty"`
	BackgroundColor string `json:"backgroundColor,omitempty"`
	// AccentColor drives the highlight colour of the Spotify-style layout.
	AccentColor string `json:"accentColor,omitempty"`
	// DefaultLayout is "spotify" or "classic"; users can still pick their own.
	DefaultLayout string `json:"defaultLayout,omitempty"`
	// Share* style the public share page; empty values keep its defaults.
	ShareAccent     string `json:"shareAccent,omitempty"`
	ShareBackground string `json:"shareBackground,omitempty"`
	ShareHeading    string `json:"shareHeading,omitempty"`
	ShareFooter     string `json:"shareFooter,omitempty"`
	ShareHideCover  bool   `json:"shareHideCover,omitempty"`
	// ShareCSS and LoginCSS are admin-written stylesheets applied on top of those pages.
	ShareCSS string           `json:"shareCss,omitempty"`
	LoginCSS string           `json:"loginCss,omitempty"`
	Assets   map[string]Asset `json:"assets,omitempty"`
}

const maxCustomCSS = 20000

const (
	LayoutSpotify = "spotify"
	LayoutClassic = "classic"

	DefaultAccentColor = "#1ed760"
	DefaultSiteName    = "Navidrome"
	DefaultDescription = "Navidrome, an open source web-based music collection server and streamer"
)

// Name is the configured site name or the default.
func (b Branding) Name() string {
	if b.SiteName != "" {
		return b.SiteName
	}
	return DefaultSiteName
}

func (b Branding) Short() string {
	if b.ShortName != "" {
		return b.ShortName
	}
	return b.Name()
}

func (b Branding) Desc() string {
	if b.Description != "" {
		return b.Description
	}
	return DefaultDescription
}

func GetBranding() Branding { return Get().Branding }

// ValidSlot reports whether slot names a replaceable asset.
func ValidSlot(slot string) bool {
	return slices.Contains(assetSlots, slot)
}

// UpdateBranding replaces the text settings, leaving uploaded assets untouched.
func UpdateBranding(b Branding) error {
	if b.DefaultLayout != "" && b.DefaultLayout != LayoutSpotify && b.DefaultLayout != LayoutClassic {
		return errors.New("default layout must be spotify or classic")
	}
	for _, c := range []string{b.ThemeColor, b.BackgroundColor, b.AccentColor, b.ShareAccent, b.ShareBackground} {
		if c != "" && !colorRegex.MatchString(c) {
			return fmt.Errorf("invalid color %q, use a hex value like #5b5fd5", c)
		}
	}
	if len(b.SiteName) > 64 || len(b.ShortName) > 32 || len(b.Description) > 300 {
		return errors.New("site name, short name or description is too long")
	}
	if len(b.ShareHeading) > 120 || len(b.ShareFooter) > 300 {
		return errors.New("share heading or footer is too long")
	}
	for _, css := range []string{b.ShareCSS, b.LoginCSS} {
		if len(css) > maxCustomCSS {
			return errors.New("custom CSS is too long")
		}
		if strings.Contains(strings.ToLower(css), "</style") {
			return errors.New("custom CSS must not contain a closing style tag")
		}
	}
	mu.Lock()
	defer mu.Unlock()
	cfg, err := load()
	if err != nil {
		return err
	}
	b.Assets = cfg.Branding.Assets
	cfg.Branding = b
	return save(cfg)
}

func assetPath(slot string) string {
	return filepath.Join(conf.Server().DataFolder.String(), "branding", slot)
}

// SetAsset stores an uploaded image for slot, rejecting anything that is not a raster image.
func SetAsset(slot string, r io.Reader) error {
	if !ValidSlot(slot) {
		return errors.New("unknown asset slot")
	}
	data, err := io.ReadAll(io.LimitReader(r, MaxAssetSize+1))
	if err != nil {
		return err
	}
	if len(data) > MaxAssetSize {
		return errors.New("image is too large")
	}
	ct := http.DetectContentType(data)
	if !allowedAssetTypes[ct] {
		return errors.New("unsupported image type, use PNG, JPEG, WebP or GIF")
	}
	mu.Lock()
	defer mu.Unlock()
	cfg, err := load()
	if err != nil {
		return err
	}
	p := assetPath(slot)
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return err
	}
	if err := os.WriteFile(p, data, 0o600); err != nil {
		return err
	}
	if cfg.Branding.Assets == nil {
		cfg.Branding.Assets = map[string]Asset{}
	}
	cfg.Branding.Assets[slot] = Asset{ContentType: ct, UpdatedAt: time.Now().UnixMilli()}
	return save(cfg)
}

// DeleteAsset restores the built-in image for slot.
func DeleteAsset(slot string) error {
	if !ValidSlot(slot) {
		return errors.New("unknown asset slot")
	}
	mu.Lock()
	defer mu.Unlock()
	cfg, err := load()
	if err != nil {
		return err
	}
	delete(cfg.Branding.Assets, slot)
	_ = os.Remove(assetPath(slot))
	return save(cfg)
}

// OpenAsset opens the custom image for slot, if one was uploaded.
func OpenAsset(slot string) (io.ReadCloser, Asset, bool) {
	a, ok := Get().Branding.Assets[slot]
	if !ok {
		return nil, Asset{}, false
	}
	f, err := os.Open(assetPath(slot))
	if err != nil {
		return nil, Asset{}, false
	}
	return f, a, true
}

// AssetURLs maps slot to a cache-busted path (relative to the UI root) for each uploaded asset.
func AssetURLs() map[string]string {
	out := map[string]string{}
	for slot, a := range Get().Branding.Assets {
		out[slot] = fmt.Sprintf("branding/%s?v=%d", slot, a.UpdatedAt)
	}
	return out
}

// Accent returns the configured accent colour or the default.
func (b Branding) Accent() string {
	if b.AccentColor != "" {
		return b.AccentColor
	}
	return DefaultAccentColor
}

// Layout returns the layout new users start with.
func (b Branding) Layout() string {
	if b.DefaultLayout == LayoutClassic {
		return LayoutClassic
	}
	return LayoutSpotify
}

// ShareStyle is what the public share page reads; the accent falls back to the site accent.
func (b Branding) ShareStyle() map[string]any {
	accent := b.ShareAccent
	if accent == "" {
		accent = b.Accent()
	}
	return map[string]any{
		"accent":     accent,
		"background": b.ShareBackground,
		"heading":    b.ShareHeading,
		"footer":     b.ShareFooter,
		"hideCover":  b.ShareHideCover,
		"css":        b.ShareCSS,
	}
}
