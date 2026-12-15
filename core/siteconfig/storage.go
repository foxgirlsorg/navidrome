package siteconfig

import (
	"errors"
	"net/url"
	"strings"
)

// Storage holds the connection to an S3-compatible object store. Libraries opt in by using a
// path such as s3://bucket/optional/prefix.
type Storage struct {
	// Endpoint is the service URL, e.g. https://s3.eu-west-1.amazonaws.com or http://minio:9000.
	Endpoint  string `json:"endpoint"`
	Region    string `json:"region"`
	AccessKey string `json:"accessKey"`
	SecretKey string `json:"secretKey"`
	// Bucket is the one bucket Navidrome uses; folders inside it are picked in the admin panel.
	Bucket string `json:"bucket"`
	// PathStyle addresses buckets as endpoint/bucket (MinIO, Ceph, most self-hosted stores).
	PathStyle bool `json:"pathStyle"`
	// CacheMB caps the local cache of files fetched for playback. Zero means 2048.
	CacheMB int `json:"cacheMB"`
}

// Redacted returns s with the secret key masked.
func (s Storage) Redacted() Storage {
	if s.SecretKey != "" {
		s.SecretKey = SecretMask
	}
	return s
}

// Cache returns the playback cache limit in megabytes.
func (s Storage) Cache() int {
	if s.CacheMB <= 0 {
		return 2048
	}
	return s.CacheMB
}

// GetStorage returns the configured object storage (unredacted, for server use).
func GetStorage() Storage { return Get().Storage }

// UpdateStorage saves the object-storage settings. A secret equal to the mask keeps the stored one.
func UpdateStorage(s Storage) error {
	s.Endpoint = strings.TrimRight(strings.TrimSpace(s.Endpoint), "/")
	if s.Endpoint != "" {
		u, err := url.Parse(s.Endpoint)
		if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
			return errors.New("endpoint must be a http:// or https:// URL")
		}
	}
	s.Bucket = strings.Trim(strings.TrimSpace(s.Bucket), "/")
	if strings.ContainsAny(s.Bucket, " /\\") {
		return errors.New("bucket must be a bucket name, not a path")
	}
	if s.CacheMB < 0 {
		return errors.New("cache size cannot be negative")
	}
	mu.Lock()
	defer mu.Unlock()
	cfg, err := load()
	if err != nil {
		return err
	}
	if s.SecretKey == SecretMask {
		s.SecretKey = cfg.Storage.SecretKey
	}
	cfg.Storage = s
	return save(cfg)
}
