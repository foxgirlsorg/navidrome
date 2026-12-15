package siteconfig_test

import (
	"testing"

	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/core/siteconfig"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

func TestSiteConfig(t *testing.T) {
	RegisterFailHandler(Fail)
	RunSpecs(t, "SiteConfig Suite")
}

var _ = Describe("providers", func() {
	BeforeEach(func() {
		DeferCleanup(conf.SnapshotConfig())
		conf.Update(func(o *conf.Options) { o.DataFolder = conf.NewDir(GinkgoT().TempDir()) })
	})

	provider := func() siteconfig.Provider {
		return siteconfig.Provider{ID: "idp", Name: "IdP", Type: siteconfig.ProviderOIDC, Enabled: true,
			Issuer: "https://idp.example", ClientID: "cid", ClientSecret: "s3cret"}
	}

	It("keeps the stored secret when the mask is sent back", func() {
		Expect(siteconfig.Update(siteconfig.Config{Providers: []siteconfig.Provider{provider()}})).To(Succeed())
		p := provider()
		p.ClientSecret = siteconfig.SecretMask
		p.Name = "Renamed"
		Expect(siteconfig.Update(siteconfig.Config{Providers: []siteconfig.Provider{p}})).To(Succeed())
		got := siteconfig.Get().Providers[0]
		Expect(got.Name).To(Equal("Renamed"))
		Expect(got.ClientSecret).To(Equal("s3cret"))
		Expect(siteconfig.Get().Redacted().Providers[0].ClientSecret).To(Equal(siteconfig.SecretMask))
	})

	It("rejects invalid providers", func() {
		bad := provider()
		bad.ID = "Not Valid"
		Expect(siteconfig.Update(siteconfig.Config{Providers: []siteconfig.Provider{bad}})).ToNot(Succeed())
		noIssuer := provider()
		noIssuer.Issuer = ""
		Expect(siteconfig.Update(siteconfig.Config{Providers: []siteconfig.Provider{noIssuer}})).ToNot(Succeed())
		Expect(siteconfig.Update(siteconfig.Config{Providers: []siteconfig.Provider{provider(), provider()}})).ToNot(Succeed())
	})

	It("only advertises enabled providers, without secrets", func() {
		off := provider()
		off.ID, off.Enabled = "off", false
		Expect(siteconfig.Update(siteconfig.Config{Providers: []siteconfig.Provider{provider(), off}})).To(Succeed())
		pub := siteconfig.PublicProviders()
		Expect(pub).To(HaveLen(1))
		Expect(pub[0].ID).To(Equal("idp"))
	})

	It("links identities to users", func() {
		_, found := siteconfig.LookupIdentity("idp", "sub1")
		Expect(found).To(BeFalse())
		Expect(siteconfig.LinkIdentity("idp", "sub1", "user1")).To(Succeed())
		id, ok := siteconfig.LookupIdentity("idp", "sub1")
		Expect(ok).To(BeTrue())
		Expect(id).To(Equal("user1"))
		_, found = siteconfig.LookupIdentity("other", "sub1")
		Expect(found).To(BeFalse())
	})
})
