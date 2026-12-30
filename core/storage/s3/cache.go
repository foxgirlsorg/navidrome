package s3

import (
	"context"
	"crypto/sha1"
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

// cacheTTL is how long a cached file survives after its last use.
const cacheTTL = 3 * time.Hour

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
	sum := sha1.Sum([]byte(bucket + "/" + key + "\x00" + st.ETag))
	dir := cacheDir()
	dst := filepath.Join(dir, hex.EncodeToString(sum[:])+filepath.Ext(rel))
	if touch(dst) {
		return dst, nil
	}
	_, err, _ = group.Do(dst, func() (any, error) {
		if err := os.MkdirAll(dir, 0o700); err != nil {
			return nil, err
		}
		obj, err := c.GetObject(context.WithoutCancel(ctx), bucket, key, minio.GetObjectOptions{})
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

func cacheDir() string {
	return filepath.Join(conf.Server().DataFolder.String(), "s3cache")
}

// touch marks a cached file as just used. It holds trimMu so eviction can't delete the file it reports.
func touch(file string) bool {
	trimMu.Lock()
	defer trimMu.Unlock()
	now := time.Now()
	return os.Chtimes(file, now, now) == nil
}

// EvictExpired deletes cached files, including abandoned downloads, unused for longer than cacheTTL.
func EvictExpired(ctx context.Context) {
	trimMu.Lock()
	defer trimMu.Unlock()
	dir := cacheDir()
	entries, err := os.ReadDir(dir)
	if err != nil {
		if !os.IsNotExist(err) {
			log.Error(ctx, "Could not read the S3 cache folder", "dir", dir, err)
		}
		return
	}
	var count int
	var size int64
	for _, e := range entries {
		info, err := e.Info()
		if err != nil || e.IsDir() || time.Since(info.ModTime()) <= cacheTTL {
			continue
		}
		if err := os.Remove(filepath.Join(dir, e.Name())); err != nil {
			log.Warn(ctx, "Could not delete expired S3 cache file", "file", e.Name(), err)
			continue
		}
		count++
		size += info.Size()
	}
	if count > 0 {
		log.Info(ctx, "Deleted expired S3 cache files", "count", count, "bytes", size)
	}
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
