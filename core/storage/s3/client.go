// Package s3 adds s3://bucket/prefix libraries backed by any S3-compatible object store.
package s3

import (
	"errors"
	"fmt"
	"net/url"
	"strings"
	"sync"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"github.com/navidrome/navidrome/core/siteconfig"
)

// Scheme is the library path scheme handled by this package.
const Scheme = "s3"

var (
	clientMu  sync.Mutex
	clientCfg siteconfig.Storage
	client    *minio.Client
)

// getClient returns a client for the current settings, rebuilding it when they change.
func getClient() (*minio.Client, error) {
	cfg := siteconfig.GetStorage()
	clientMu.Lock()
	defer clientMu.Unlock()
	if client != nil && cfg == clientCfg {
		return client, nil
	}
	if cfg.Endpoint == "" {
		return nil, errors.New("object storage is not configured: set it up in Admin > Storage")
	}
	u, err := url.Parse(cfg.Endpoint)
	if err != nil || u.Host == "" {
		return nil, fmt.Errorf("invalid object storage endpoint %q", cfg.Endpoint)
	}
	lookup := minio.BucketLookupAuto
	if cfg.PathStyle {
		lookup = minio.BucketLookupPath
	}
	c, err := minio.New(u.Host, &minio.Options{
		Creds:        credentials.NewStaticV4(cfg.AccessKey, cfg.SecretKey, ""),
		Secure:       u.Scheme == "https",
		Region:       cfg.Region,
		BucketLookup: lookup,
	})
	if err != nil {
		return nil, err
	}
	client, clientCfg = c, cfg
	return c, nil
}

// parse splits s3://bucket/prefix into the bucket and a prefix without surrounding slashes.
func parse(u url.URL) (bucket, prefix string) {
	return u.Host, trimSlashes(u.Path)
}

func trimSlashes(s string) string {
	for len(s) > 0 && s[0] == '/' {
		s = s[1:]
	}
	for len(s) > 0 && s[len(s)-1] == '/' {
		s = s[:len(s)-1]
	}
	return s
}

// SplitPath splits a library path (s3://bucket/prefix) into bucket and prefix.
func SplitPath(libraryPath string) (bucket, prefix string, err error) {
	u, err := url.Parse(normalize(libraryPath))
	if err != nil || u.Scheme != Scheme || u.Host == "" {
		return "", "", fmt.Errorf("invalid object storage path %q", libraryPath)
	}
	bucket, prefix = parse(*u)
	return bucket, prefix, nil
}

// IsS3Path reports whether a library path points at object storage.
func IsS3Path(libraryPath string) bool {
	return strings.HasPrefix(libraryPath, Scheme+":/")
}

// normalize restores the second slash that filepath.Join/Clean drop from "s3://".
func normalize(p string) string {
	if strings.HasPrefix(p, Scheme+":/") && !strings.HasPrefix(p, Scheme+"://") {
		return Scheme + "://" + p[len(Scheme)+2:]
	}
	return p
}
