package local

import (
	"io/fs"

	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/consts"
	"github.com/navidrome/navidrome/log"
)

// NewExtractor builds the configured tag extractor over fsys. Other storage drivers (such as
// object storage) use it to read tags through their own fs.FS.
func NewExtractor(fsys fs.FS, root string) Extractor {
	lock.RLock()
	defer lock.RUnlock()
	c, ok := extractors[conf.Server().Scanner.Extractor]
	if !ok || c == nil {
		c = extractors[consts.DefaultScannerExtractor]
		if c == nil {
			log.Fatal("Default extractor not registered", "extractor", consts.DefaultScannerExtractor)
		}
	}
	return c(fsys, root)
}
