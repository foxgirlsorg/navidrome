package siteconfig

import (
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"

	"github.com/navidrome/navidrome/conf"
)

// MaxAvatarSize caps profile pictures; the UI downsizes before uploading.
const MaxAvatarSize = 2 << 20

var avatarID = regexp.MustCompile(`^[A-Za-z0-9_-]{1,64}$`)

func avatarPath(userID string) string {
	return filepath.Join(conf.Server().DataFolder.String(), "avatars", userID)
}

// SetAvatar stores a user's profile picture.
func SetAvatar(userID string, r io.Reader) error {
	if !avatarID.MatchString(userID) {
		return errors.New("invalid user")
	}
	data, err := io.ReadAll(io.LimitReader(r, MaxAvatarSize+1))
	if err != nil {
		return err
	}
	if len(data) > MaxAvatarSize {
		return errors.New("image is too large (2 MB max)")
	}
	if !allowedAssetTypes[http.DetectContentType(data)] {
		return errors.New("unsupported image type, use PNG, JPEG, WebP or GIF")
	}
	p := avatarPath(userID)
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return err
	}
	return os.WriteFile(p, data, 0o600)
}

// DeleteAvatar removes a profile picture; missing is not an error.
func DeleteAvatar(userID string) error {
	if !avatarID.MatchString(userID) {
		return errors.New("invalid user")
	}
	if err := os.Remove(avatarPath(userID)); err != nil && !os.IsNotExist(err) {
		return err
	}
	return nil
}

// OpenAvatar returns the stored picture and its content type.
func OpenAvatar(userID string) (io.ReadCloser, string, bool) {
	if !avatarID.MatchString(userID) {
		return nil, "", false
	}
	f, err := os.Open(avatarPath(userID))
	if err != nil {
		return nil, "", false
	}
	head := make([]byte, 512)
	n, _ := f.Read(head)
	_, _ = f.Seek(0, io.SeekStart)
	return f, http.DetectContentType(head[:n]), true
}
