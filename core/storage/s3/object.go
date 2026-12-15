package s3

import (
	"context"
	"io/fs"
	"path"
	"time"

	"github.com/minio/minio-go/v7"
)

// objectOf resolves an s3://bucket/key path to a client, bucket and key.
func objectOf(p string) (*minio.Client, string, string, error) {
	bucket, key, err := SplitPath(p)
	if err != nil {
		return nil, "", "", err
	}
	c, err := getClient()
	return c, bucket, key, err
}

// Stat returns info for the object at an s3://bucket/key path.
func Stat(p string) (fs.FileInfo, error) {
	c, bucket, key, err := objectOf(p)
	if err != nil {
		return nil, err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	st, err := c.StatObject(ctx, bucket, key, minio.StatObjectOptions{})
	if err != nil {
		if minio.ToErrorResponse(err).StatusCode == 404 {
			return nil, &fs.PathError{Op: "stat", Path: p, Err: fs.ErrNotExist}
		}
		return nil, err
	}
	return objInfo{name: path.Base(key), size: st.Size, mod: st.LastModified}, nil
}

// Open opens the object at an s3://bucket/key path as a seekable file.
func Open(p string) (fs.File, error) {
	info, err := Stat(p)
	if err != nil {
		return nil, err
	}
	c, bucket, key, err := objectOf(p)
	if err != nil {
		return nil, err
	}
	obj, err := c.GetObject(context.Background(), bucket, key, minio.GetObjectOptions{})
	if err != nil {
		return nil, err
	}
	return &objFile{obj: obj, info: info}, nil
}
