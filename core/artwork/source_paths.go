package artwork

import (
	"io/fs"
	"os"

	"github.com/navidrome/navidrome/core/storage/s3"
)

// openSource opens a stored artwork source, which is either an OS path or an s3:// object.
func openSource(p string) (fs.File, error) {
	if s3.IsS3Path(p) {
		return s3.Open(p)
	}
	return os.Open(p)
}

func statSource(p string) (fs.FileInfo, error) {
	if s3.IsS3Path(p) {
		return s3.Stat(p)
	}
	return os.Stat(p)
}
