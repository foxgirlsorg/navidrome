package s3

import (
	"context"
	"os"
	"path/filepath"
	"time"

	"github.com/navidrome/navidrome/conf"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("cache expiry", func() {
	var dir string

	addFile := func(name string, unusedFor time.Duration) string {
		file := filepath.Join(dir, name)
		Expect(os.WriteFile(file, []byte("audio"), 0o600)).To(Succeed())
		used := time.Now().Add(-unusedFor)
		Expect(os.Chtimes(file, used, used)).To(Succeed())
		return file
	}

	BeforeEach(func() {
		conf.Update(func(c *conf.Options) { c.DataFolder = conf.NewDir(GinkgoT().TempDir()) })
		dir = cacheDir()
		Expect(os.MkdirAll(dir, 0o700)).To(Succeed())
	})

	It("deletes only files unused for more than 3 hours", func() {
		expired := addFile("old.opus", 3*time.Hour+time.Minute)
		recent := addFile("recent.opus", 3*time.Hour-time.Minute)

		EvictExpired(context.Background())

		Expect(expired).ToNot(BeAnExistingFile())
		Expect(recent).To(BeAnExistingFile())
	})

	It("keeps an old file that was just used again", func() {
		file := addFile("replayed.opus", 5*time.Hour)

		Expect(touch(file)).To(BeTrue())
		EvictExpired(context.Background())

		Expect(file).To(BeAnExistingFile())
	})
})
