package s3

import (
	"context"
	"crypto/sha1" //nolint:gosec // cache key only
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"path"
	"path/filepath"
	"sort"
	"sync"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/core/siteconfig"
	"github.com/navidrome/navidrome/log"
	"golang.org/x/sync/singleflight"
)

var (
	group  singleflight.Group
	trimMu sync.Mutex
)

// LocalPath returns a file on disk for a track. Local libraries resolve to their normal path;
// object-store tracks are fetched once into a size-limited cache (ffmpeg and raw streaming need
// a real file). The object's ETag is part of the name, so a replaced file is fetched again.
func LocalPath(ctx context.Context, libraryPath, rel string) (string, error) {
	if !IsS3Path(libraryPath) {
		return filepath.Join(libraryPath, rel), nil
	}
	bucket, prefix, err := SplitPath(libraryPath)
	if err != nil {
		return "", err
	}
	c, err := getClient()
	if err != nil {
		return "", err
	}
	key := path.Join(prefix, filepath.ToSlash(rel))
	st, err := c.StatObject(ctx, bucket, key, minio.StatObjectOptions{})
	if err != nil {
		return "", err
	}
	sum := sha1.Sum([]byte(bucket + "/" + key + "\x00" + st.ETag)) //nolint:gosec
	dir := filepath.Join(conf.Server().DataFolder.String(), "s3cache")
	dst := filepath.Join(dir, hex.EncodeToString(sum[:])+filepath.Ext(rel))
	if _, err := os.Stat(dst); err == nil {
		now := time.Now()
		_ = os.Chtimes(dst, now, now)
		return dst, nil
	}
	_, err, _ = group.Do(dst, func() (any, error) {
		if err := os.MkdirAll(dir, 0o700); err != nil {
			return nil, err
		}
		obj, err := c.GetObject(context.Background(), bucket, key, minio.GetObjectOptions{})
		if err != nil {
			return nil, err
		}
		defer obj.Close()
		tmp, err := os.CreateTemp(dir, "dl-*")
		if err != nil {
			return nil, err
		}
		if _, err := io.Copy(tmp, obj); err != nil {
			tmp.Close()
			os.Remove(tmp.Name())
			return nil, fmt.Errorf("downloading %s: %w", key, err)
		}
		if err := tmp.Close(); err != nil {
			return nil, err
		}
		return nil, os.Rename(tmp.Name(), dst)
	})
	if err != nil {
		return "", err
	}
	go trim(dir, dst)
	return dst, nil
}

// trim deletes the least recently used cached files until the cache fits its limit.
func trim(dir, keep string) {
	trimMu.Lock()
	defer trimMu.Unlock()
	limit := int64(siteconfig.GetStorage().Cache()) << 20
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	type f struct {
		p    string
		size int64
		mod  time.Time
	}
	var files []f
	var total int64
	for _, e := range entries {
		info, err := e.Info()
		if err != nil || e.IsDir() {
			continue
		}
		p := filepath.Join(dir, e.Name())
		files = append(files, f{p, info.Size(), info.ModTime()})
		total += info.Size()
	}
	sort.Slice(files, func(i, j int) bool { return files[i].mod.Before(files[j].mod) })
	for _, x := range files {
		if total <= limit {
			return
		}
		if x.p == keep {
			continue
		}
		if os.Remove(x.p) == nil {
			total -= x.size
			log.Debug("Evicted cached object", "file", x.p)
		}
	}
}
