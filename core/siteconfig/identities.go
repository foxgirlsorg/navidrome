package siteconfig

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sync"

	"github.com/navidrome/navidrome/conf"
)

const identitiesFile = "oidc-identities.json"

var idMu sync.Mutex

func identityKey(providerID, subject string) string {
	return providerID + "\x1f" + subject
}

func identitiesPath() string {
	return filepath.Join(conf.Server().DataFolder.String(), identitiesFile)
}

func loadIdentities() (map[string]string, error) {
	out := map[string]string{}
	data, err := os.ReadFile(identitiesPath())
	if errors.Is(err, os.ErrNotExist) {
		return out, nil
	}
	if err != nil {
		return nil, err
	}
	return out, json.Unmarshal(data, &out)
}

// LookupIdentity returns the user linked to a provider subject.
func LookupIdentity(providerID, subject string) (string, bool) {
	idMu.Lock()
	defer idMu.Unlock()
	m, _ := loadIdentities()
	userID, ok := m[identityKey(providerID, subject)]
	return userID, ok
}

// LinkIdentity ties a provider subject to a user.
func LinkIdentity(providerID, subject, userID string) error {
	idMu.Lock()
	defer idMu.Unlock()
	m, err := loadIdentities()
	if err != nil {
		return err
	}
	m[identityKey(providerID, subject)] = userID
	data, err := json.Marshal(m)
	if err != nil {
		return err
	}
	p := identitiesPath()
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return err
	}
	tmp := p + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, p)
}
