package s3

import (
	"context"
	"errors"
	"sort"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/navidrome/navidrome/core/siteconfig"
)

// Folders lists the sub-folders directly under prefix in the configured bucket. It only ever lists
// inside that one bucket; other buckets of the account are never enumerated.
func Folders(ctx context.Context, prefix string) ([]string, error) {
	cfg := siteconfig.GetStorage()
	if cfg.Bucket == "" {
		return nil, errors.New("set the bucket first and save")
	}
	c, err := getClient()
	if err != nil {
		return nil, err
	}
	prefix = trimSlashes(prefix)
	if prefix != "" {
		prefix += "/"
	}
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	var out []string
	for o := range c.ListObjects(ctx, cfg.Bucket, minio.ListObjectsOptions{Prefix: prefix}) {
		if o.Err != nil {
			return nil, o.Err
		}
		if strings.HasSuffix(o.Key, "/") && o.Key != prefix {
			out = append(out, strings.TrimSuffix(strings.TrimPrefix(o.Key, prefix), "/"))
		}
	}
	sort.Strings(out)
	return out, nil
}
