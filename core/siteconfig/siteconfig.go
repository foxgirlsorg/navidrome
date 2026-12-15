// Package siteconfig holds settings that administrators edit from the UI, kept in DataFolder
// so they can change at runtime without a restart.
package siteconfig

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"regexp"
	"sync"

	"github.com/navidrome/navidrome/conf"
)

const (
	fileName       = "site-config.json"
	SecretMask     = "********"
	ProviderOIDC   = "oidc"
	ProviderOAuth2 = "oauth2"
)

// Provider is an external login provider: standard OpenID Connect (discovered from Issuer)
// or plain OAuth2 with a userinfo endpoint (GitHub, Discord, ...).
type Provider struct {
	ID            string `json:"id"`
	Name          string `json:"name"`
	Type          string `json:"type"`
	Enabled       bool   `json:"enabled"`
	Issuer        string `json:"issuer,omitempty"`
	ClientID      string `json:"clientId"`
	ClientSecret  string `json:"clientSecret,omitempty"`
	Scopes        string `json:"scopes,omitempty"`
	AuthURL       string `json:"authUrl,omitempty"`
	TokenURL      string `json:"tokenUrl,omitempty"`
	UserInfoURL   string `json:"userInfoUrl,omitempty"`
	SubjectClaim  string `json:"subjectClaim,omitempty"`
	UsernameClaim string `json:"usernameClaim,omitempty"`
	NameClaim     string `json:"nameClaim,omitempty"`
	EmailClaim    string `json:"emailClaim,omitempty"`
	IconURL       string `json:"iconUrl,omitempty"`
	// AutoCreate creates a Navidrome user the first time someone signs in through this provider.
	AutoCreate bool `json:"autoCreate"`
	// LinkByEmail attaches the identity to an existing user with the same e-mail. Only enable it
	// for providers that verify e-mail addresses.
	LinkByEmail bool `json:"linkByEmail"`
	// LinkByUsername attaches the identity to the existing user whose username equals the
	// provider's username or nickname (case-insensitive). Only enable it when the provider
	// guarantees unique, non-reusable usernames.
	LinkByUsername bool `json:"linkByUsername"`
	// AdminClaim/AdminValue, when set, make the user an admin while the claim contains the value.
	AdminClaim string `json:"adminClaim,omitempty"`
	AdminValue string `json:"adminValue,omitempty"`
}

type Config struct {
	Providers []Provider `json:"providers"`
	Branding  Branding   `json:"branding"`
	Storage   Storage    `json:"storage"`
}

var (
	mu      sync.Mutex
	idRegex = regexp.MustCompile(`^[a-z0-9][a-z0-9_-]{0,31}$`)
)

func path() string {
	return filepath.Join(conf.Server().DataFolder.String(), fileName)
}

func load() (Config, error) {
	var cfg Config
	data, err := os.ReadFile(path())
	if errors.Is(err, os.ErrNotExist) {
		return cfg, nil
	}
	if err != nil {
		return cfg, err
	}
	err = json.Unmarshal(data, &cfg)
	return cfg, err
}

func save(cfg Config) error {
	data, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return err
	}
	p := path()
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return err
	}
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}

// Get returns the stored configuration, including secrets. Callers sending it to a
// client must use Redacted.
func Get() Config {
	mu.Lock()
	defer mu.Unlock()
	cfg, _ := load()
	return cfg
}

// Redacted returns cfg with secrets replaced by a mask.
func (c Config) Redacted() Config {
	out := Config{Providers: make([]Provider, len(c.Providers)), Branding: c.Branding, Storage: c.Storage.Redacted()}
	for i, p := range c.Providers {
		if p.ClientSecret != "" {
			p.ClientSecret = SecretMask
		}
		out.Providers[i] = p
	}
	return out
}

// FindProvider returns an enabled provider by id.
func FindProvider(id string) (Provider, bool) {
	for _, p := range Get().Providers {
		if p.ID == id && p.Enabled {
			return p, true
		}
	}
	return Provider{}, false
}

// PublicProvider is what the login page needs to render a sign-in button.
type PublicProvider struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	IconURL string `json:"iconUrl,omitempty"`
}

func PublicProviders() []PublicProvider {
	out := []PublicProvider{}
	for _, p := range Get().Providers {
		if p.Enabled {
			out = append(out, PublicProvider{ID: p.ID, Name: p.Name, IconURL: p.IconURL})
		}
	}
	return out
}

// Update replaces the configuration. A provider whose secret is the mask (or empty) keeps the
// secret already stored for the same id.
func Update(cfg Config) error {
	mu.Lock()
	defer mu.Unlock()
	old, err := load()
	if err != nil {
		return err
	}
	cfg.Branding = old.Branding
	cfg.Storage = old.Storage
	secrets := map[string]string{}
	for _, p := range old.Providers {
		secrets[p.ID] = p.ClientSecret
	}
	seen := map[string]bool{}
	for i, p := range cfg.Providers {
		if !idRegex.MatchString(p.ID) {
			return errors.New("provider id must be 1-32 lowercase letters, digits, '-' or '_'")
		}
		if seen[p.ID] {
			return errors.New("duplicate provider id: " + p.ID)
		}
		seen[p.ID] = true
		switch p.Type {
		case ProviderOIDC:
			if p.Issuer == "" {
				return errors.New(p.ID + ": issuer is required")
			}
		case ProviderOAuth2:
			if p.AuthURL == "" || p.TokenURL == "" || p.UserInfoURL == "" {
				return errors.New(p.ID + ": authUrl, tokenUrl and userInfoUrl are required")
			}
		default:
			return errors.New(p.ID + ": unknown provider type")
		}
		if p.ClientID == "" {
			return errors.New(p.ID + ": clientId is required")
		}
		if p.ClientSecret == "" || p.ClientSecret == SecretMask {
			cfg.Providers[i].ClientSecret = secrets[p.ID]
		}
	}
	return save(cfg)
}
