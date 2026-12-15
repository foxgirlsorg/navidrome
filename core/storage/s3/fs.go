package s3

import (
	"context"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"net/url"
	"path"
	"sort"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/navidrome/navidrome/core/storage"
	"github.com/navidrome/navidrome/core/storage/local"
	"github.com/navidrome/navidrome/model/metadata"
)

type s3Storage struct {
	bucket, prefix string
}

func newS3Storage(u url.URL) storage.Storage {
	b, p := parse(u)
	return &s3Storage{bucket: b, prefix: p}
}

func (s *s3Storage) FS() (storage.MusicFS, error) {
	c, err := getClient()
	if err != nil {
		return nil, err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	ok, err := c.BucketExists(ctx, s.bucket)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, &fs.PathError{Op: "open", Path: s.bucket, Err: fs.ErrNotExist}
	}
	f := &s3FS{c: c, bucket: s.bucket, prefix: s.prefix}
	f.extractor = local.NewExtractor(f, "")
	return f, nil
}

// s3FS exposes a bucket prefix as an fs.FS. Directories are synthesized from key prefixes.
type s3FS struct {
	c              *minio.Client
	bucket, prefix string
	extractor      local.Extractor
}

func (f *s3FS) key(name string) string {
	if name == "." || name == "" {
		return f.prefix
	}
	if f.prefix == "" {
		return name
	}
	return f.prefix + "/" + name
}

func (f *s3FS) dirPrefix(name string) string {
	k := f.key(name)
	if k == "" {
		return ""
	}
	return k + "/"
}

func (f *s3FS) isDir(name string) bool {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	opts := minio.ListObjectsOptions{Prefix: f.dirPrefix(name), MaxKeys: 1}
	for o := range f.c.ListObjects(ctx, f.bucket, opts) {
		return o.Err == nil
	}
	return name == "." && f.prefix == ""
}

func (f *s3FS) Stat(name string) (fs.FileInfo, error) {
	if !fs.ValidPath(name) {
		return nil, &fs.PathError{Op: "stat", Path: name, Err: fs.ErrInvalid}
	}
	if name == "." {
		if f.isDir(name) {
			return dirInfo{name: path.Base(f.prefix)}, nil
		}
		return nil, &fs.PathError{Op: "stat", Path: name, Err: fs.ErrNotExist}
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	st, err := f.c.StatObject(ctx, f.bucket, f.key(name), minio.StatObjectOptions{})
	if err == nil {
		return objInfo{name: path.Base(name), size: st.Size, mod: st.LastModified}, nil
	}
	if minio.ToErrorResponse(err).Code != "NoSuchKey" && minio.ToErrorResponse(err).StatusCode != http.StatusNotFound {
		return nil, &fs.PathError{Op: "stat", Path: name, Err: err}
	}
	if f.isDir(name) {
		return dirInfo{name: path.Base(name)}, nil
	}
	return nil, &fs.PathError{Op: "stat", Path: name, Err: fs.ErrNotExist}
}

func (f *s3FS) Open(name string) (fs.File, error) {
	if !fs.ValidPath(name) {
		return nil, &fs.PathError{Op: "open", Path: name, Err: fs.ErrInvalid}
	}
	info, err := f.Stat(name)
	if err != nil {
		return nil, err
	}
	if info.IsDir() {
		return &dirFile{fsys: f, name: name, info: info}, nil
	}
	obj, err := f.c.GetObject(context.Background(), f.bucket, f.key(name), minio.GetObjectOptions{})
	if err != nil {
		return nil, &fs.PathError{Op: "open", Path: name, Err: err}
	}
	return &objFile{obj: obj, info: info}, nil
}

func (f *s3FS) ReadDir(name string) ([]fs.DirEntry, error) {
	if !fs.ValidPath(name) {
		return nil, &fs.PathError{Op: "readdir", Path: name, Err: fs.ErrInvalid}
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()
	dp := f.dirPrefix(name)
	var out []fs.DirEntry
	for o := range f.c.ListObjects(ctx, f.bucket, minio.ListObjectsOptions{Prefix: dp}) {
		if o.Err != nil {
			return nil, &fs.PathError{Op: "readdir", Path: name, Err: o.Err}
		}
		rel := strings.TrimPrefix(o.Key, dp)
		switch {
		case rel == "":
			continue // the "directory" marker object itself
		case strings.HasSuffix(rel, "/"):
			out = append(out, dirInfo{name: strings.TrimSuffix(rel, "/")})
		default:
			out = append(out, objInfo{name: rel, size: o.Size, mod: o.LastModified})
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Name() < out[j].Name() })
	return out, nil
}

// ReadTags reads tags through the object's own ranged reads, so only the needed bytes travel.
func (f *s3FS) ReadTags(paths ...string) (map[string]metadata.Info, error) {
	res, err := f.extractor.Parse(paths...)
	if err != nil {
		return nil, err
	}
	for p, v := range res {
		if v.FileInfo == nil {
			info, err := f.Stat(p)
			if err != nil {
				return nil, err
			}
			v.FileInfo = birthInfo{info}
			res[p] = v
		}
	}
	return res, nil
}

type birthInfo struct{ fs.FileInfo }

// BirthTime: object stores keep one timestamp, so it stands in for creation time.
func (b birthInfo) BirthTime() time.Time { return b.ModTime() }

type objInfo struct {
	name string
	size int64
	mod  time.Time
}

func (o objInfo) Name() string               { return o.name }
func (o objInfo) Size() int64                { return o.size }
func (o objInfo) Mode() fs.FileMode          { return 0o444 }
func (o objInfo) ModTime() time.Time         { return o.mod }
func (o objInfo) IsDir() bool                { return false }
func (o objInfo) Sys() any                   { return nil }
func (o objInfo) Type() fs.FileMode          { return 0 }
func (o objInfo) Info() (fs.FileInfo, error) { return o, nil }

type dirInfo struct{ name string }

func (d dirInfo) Name() string               { return d.name }
func (d dirInfo) Size() int64                { return 0 }
func (d dirInfo) Mode() fs.FileMode          { return fs.ModeDir | 0o555 }
func (d dirInfo) ModTime() time.Time         { return time.Time{} }
func (d dirInfo) IsDir() bool                { return true }
func (d dirInfo) Sys() any                   { return nil }
func (d dirInfo) Type() fs.FileMode          { return fs.ModeDir }
func (d dirInfo) Info() (fs.FileInfo, error) { return d, nil }

// objFile is a seekable object; ReadAt/Seek become ranged GETs.
type objFile struct {
	obj  *minio.Object
	info fs.FileInfo
}

func (o *objFile) Stat() (fs.FileInfo, error)                { return o.info, nil }
func (o *objFile) Read(p []byte) (int, error)                { return o.obj.Read(p) }
func (o *objFile) Seek(off int64, whence int) (int64, error) { return o.obj.Seek(off, whence) }
func (o *objFile) ReadAt(p []byte, off int64) (int, error)   { return o.obj.ReadAt(p, off) }
func (o *objFile) Close() error                              { return o.obj.Close() }

var _ io.ReadSeeker = (*objFile)(nil)

type dirFile struct {
	fsys    *s3FS
	name    string
	info    fs.FileInfo
	entries []fs.DirEntry
	read    bool
}

func (d *dirFile) Stat() (fs.FileInfo, error) { return d.info, nil }
func (d *dirFile) Read([]byte) (int, error) {
	return 0, &fs.PathError{Op: "read", Path: d.name, Err: errors.New("is a directory")}
}
func (d *dirFile) Close() error { return nil }
func (d *dirFile) ReadDir(n int) ([]fs.DirEntry, error) {
	if !d.read {
		e, err := d.fsys.ReadDir(d.name)
		if err != nil {
			return nil, err
		}
		d.entries, d.read = e, true
	}
	if n <= 0 {
		out := d.entries
		d.entries = nil
		return out, nil
	}
	if len(d.entries) == 0 {
		return nil, io.EOF
	}
	if n > len(d.entries) {
		n = len(d.entries)
	}
	out := d.entries[:n]
	d.entries = d.entries[n:]
	return out, nil
}

func init() {
	storage.Register(Scheme, newS3Storage)
}
