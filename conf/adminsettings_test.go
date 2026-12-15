package conf_test

import (
	"os"
	"path/filepath"

	"github.com/navidrome/navidrome/conf"
	"github.com/spf13/viper"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("Admin settings", func() {
	var dir string

	BeforeEach(func() {
		dir = GinkgoT().TempDir()
		viper.Set("datafolder", dir)
		DeferCleanup(func() { viper.Set("datafolder", nil) })
	})

	find := func(key string) conf.AdminSetting {
		for _, s := range conf.AdminSettings() {
			if s.Key == key {
				return s
			}
		}
		Fail("setting not found: " + key)
		return conf.AdminSetting{}
	}

	It("lists options and hides bootstrap ones", func() {
		Expect(find("scanner.schedule").Type).To(Equal("string"))
		for _, s := range conf.AdminSettings() {
			Expect(s.Key).ToNot(Equal("datafolder"))
			Expect(s.Key).ToNot(Equal("passwordencryptionkey"))
		}
	})

	It("persists changes and removes them with nil", func() {
		Expect(conf.SaveAdminSettings(map[string]any{"uiwelcomemessage": "hi", "maxsidebarplaylists": float64(7)})).To(Succeed())
		data, err := os.ReadFile(filepath.Join(dir, conf.AdminSettingsFileName))
		Expect(err).ToNot(HaveOccurred())
		Expect(string(data)).To(ContainSubstring(`"uiwelcomemessage": "hi"`))
		Expect(string(data)).To(ContainSubstring(`"maxsidebarplaylists": 7`))

		Expect(conf.SaveAdminSettings(map[string]any{"uiwelcomemessage": nil})).To(Succeed())
		data, _ = os.ReadFile(filepath.Join(dir, conf.AdminSettingsFileName))
		Expect(string(data)).ToNot(ContainSubstring("uiwelcomemessage"))
	})

	It("rejects unknown, excluded and badly typed settings", func() {
		Expect(conf.SaveAdminSettings(map[string]any{"nope": "x"})).ToNot(Succeed())
		Expect(conf.SaveAdminSettings(map[string]any{"datafolder": "/x"})).ToNot(Succeed())
		Expect(conf.SaveAdminSettings(map[string]any{"sessiontimeout": "soon"})).ToNot(Succeed())
		Expect(conf.SaveAdminSettings(map[string]any{"enablesharing": "maybe"})).ToNot(Succeed())
	})

	It("masks secrets and keeps the stored value when the mask is sent back", func() {
		Expect(conf.SaveAdminSettings(map[string]any{"lastfm.secret": "abc"})).To(Succeed())
		Expect(conf.SaveAdminSettings(map[string]any{"lastfm.secret": "***"})).To(Succeed())
		data, _ := os.ReadFile(filepath.Join(dir, conf.AdminSettingsFileName))
		Expect(string(data)).To(ContainSubstring(`"lastfm.secret": "abc"`))
	})
})
