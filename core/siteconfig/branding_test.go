package siteconfig_test

import (
	"bytes"
	"io"
	"strings"

	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/core/siteconfig"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var pngHeader = []byte{0x89, 'P', 'N', 'G', 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0}

var _ = Describe("branding", func() {
	BeforeEach(func() {
		DeferCleanup(conf.SnapshotConfig())
		conf.Update(func(o *conf.Options) { o.DataFolder = conf.NewDir(GinkgoT().TempDir()) })
	})

	It("falls back to defaults and validates input", func() {
		Expect(siteconfig.GetBranding().Name()).To(Equal("Navidrome"))
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{SiteName: "Fox Tunes", ThemeColor: "#ff8800"})).To(Succeed())
		b := siteconfig.GetBranding()
		Expect(b.Name()).To(Equal("Fox Tunes"))
		Expect(b.Short()).To(Equal("Fox Tunes"))
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{ThemeColor: "red; x"})).ToNot(Succeed())
	})

	It("validates layout and accent, with defaults", func() {
		b := siteconfig.GetBranding()
		Expect(b.Accent()).To(Equal("#1ed760"))
		Expect(b.Layout()).To(Equal("spotify"))
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{DefaultLayout: "grid"})).ToNot(Succeed())
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{AccentColor: "pink"})).ToNot(Succeed())
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{AccentColor: "#ff4d8d", DefaultLayout: "classic"})).To(Succeed())
		Expect(siteconfig.GetBranding().Layout()).To(Equal("classic"))
		Expect(siteconfig.GetBranding().Accent()).To(Equal("#ff4d8d"))
	})

	It("stores, serves and removes uploaded images", func() {
		Expect(siteconfig.SetAsset("logo", bytes.NewReader(pngHeader))).To(Succeed())
		f, a, ok := siteconfig.OpenAsset("logo")
		Expect(ok).To(BeTrue())
		Expect(a.ContentType).To(Equal("image/png"))
		data, _ := io.ReadAll(f)
		_ = f.Close()
		Expect(data).To(Equal(pngHeader))
		Expect(siteconfig.AssetURLs()).To(HaveKey("logo"))

		Expect(siteconfig.UpdateBranding(siteconfig.Branding{SiteName: "X"})).To(Succeed())
		Expect(siteconfig.GetBranding().Assets).To(HaveKey("logo"), "text edits must not drop assets")

		Expect(siteconfig.DeleteAsset("logo")).To(Succeed())
		_, _, ok = siteconfig.OpenAsset("logo")
		Expect(ok).To(BeFalse())
	})

	It("rejects non-raster uploads and unknown slots", func() {
		Expect(siteconfig.SetAsset("logo", bytes.NewReader([]byte("<svg onload=alert(1)/>")))).ToNot(Succeed())
		Expect(siteconfig.SetAsset("../etc", bytes.NewReader(pngHeader))).ToNot(Succeed())
	})

	It("keeps branding when providers are saved", func() {
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{SiteName: "Keep"})).To(Succeed())
		Expect(siteconfig.Update(siteconfig.Config{})).To(Succeed())
		Expect(siteconfig.GetBranding().SiteName).To(Equal("Keep"))
	})
})

var _ = Describe("Avatars", func() {
	BeforeEach(func() {
		DeferCleanup(conf.SnapshotConfig())
		conf.Update(func(o *conf.Options) { o.DataFolder = conf.NewDir(GinkgoT().TempDir()) })
	})

	png := pngHeader

	It("stores, serves and removes a picture", func() {
		Expect(siteconfig.SetAvatar("u1", bytes.NewReader(png))).To(Succeed())
		f, ct, ok := siteconfig.OpenAvatar("u1")
		Expect(ok).To(BeTrue())
		Expect(ct).To(Equal("image/png"))
		_ = f.Close()
		Expect(siteconfig.DeleteAvatar("u1")).To(Succeed())
		_, _, ok = siteconfig.OpenAvatar("u1")
		Expect(ok).To(BeFalse())
	})

	It("rejects bad ids and non-images", func() {
		Expect(siteconfig.SetAvatar("../x", bytes.NewReader(png))).ToNot(Succeed())
		Expect(siteconfig.SetAvatar("u1", strings.NewReader("<svg onload=alert(1)>"))).ToNot(Succeed())
	})
})

var _ = Describe("Storage", func() {
	BeforeEach(func() {
		DeferCleanup(conf.SnapshotConfig())
		conf.Update(func(o *conf.Options) { o.DataFolder = conf.NewDir(GinkgoT().TempDir()) })
	})

	It("keeps the stored secret when the mask comes back and validates the endpoint", func() {
		Expect(siteconfig.UpdateStorage(siteconfig.Storage{Endpoint: "ftp://x"})).ToNot(Succeed())
		Expect(siteconfig.UpdateStorage(siteconfig.Storage{Endpoint: "http://minio:9000/", Bucket: "music/", AccessKey: "k", SecretKey: "s3cret"})).To(Succeed())
		Expect(siteconfig.UpdateStorage(siteconfig.Storage{Endpoint: "http://minio:9000", AccessKey: "k", SecretKey: siteconfig.SecretMask, PathStyle: true})).To(Succeed())
		st := siteconfig.GetStorage()
		Expect(st.SecretKey).To(Equal("s3cret"))
		Expect(st.Endpoint).To(Equal("http://minio:9000"))
		Expect(st.Redacted().SecretKey).To(Equal(siteconfig.SecretMask))
		Expect(st.Cache()).To(Equal(2048))
	})

	It("survives provider updates", func() {
		Expect(siteconfig.UpdateStorage(siteconfig.Storage{Endpoint: "http://minio:9000"})).To(Succeed())
		Expect(siteconfig.Update(siteconfig.Config{})).To(Succeed())
		Expect(siteconfig.GetStorage().Endpoint).To(Equal("http://minio:9000"))
	})
})

var _ = Describe("Share page style", func() {
	BeforeEach(func() {
		DeferCleanup(conf.SnapshotConfig())
		conf.Update(func(o *conf.Options) { o.DataFolder = conf.NewDir(GinkgoT().TempDir()) })
	})

	It("falls back to the site accent and rejects bad colors", func() {
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{AccentColor: "#112233"})).To(Succeed())
		Expect(siteconfig.GetBranding().ShareStyle()["accent"]).To(Equal("#112233"))
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{ShareAccent: "#aabbcc", ShareHeading: "Hi"})).To(Succeed())
		st := siteconfig.GetBranding().ShareStyle()
		Expect(st["accent"]).To(Equal("#aabbcc"))
		Expect(st["heading"]).To(Equal("Hi"))
		Expect(siteconfig.UpdateBranding(siteconfig.Branding{ShareBackground: "red"})).ToNot(Succeed())
	})
})

var _ = Describe("custom CSS validation", func() {
	It("rejects a stylesheet that tries to close the style tag", func() {
		err := siteconfig.UpdateBranding(siteconfig.Branding{ShareCSS: "a{} </STYLE><script>x</script>"})
		Expect(err).To(HaveOccurred())
	})
	It("rejects an oversized stylesheet", func() {
		err := siteconfig.UpdateBranding(siteconfig.Branding{LoginCSS: strings.Repeat("a", 20001)})
		Expect(err).To(HaveOccurred())
	})
})
