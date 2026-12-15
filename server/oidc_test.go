package server

import (
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("OIDC group claims", func() {
	claims := map[string]any{
		"groups":       []any{"users", "navidrome-admins"},
		"realm_access": map[string]any{"roles": []any{"offline_access", "music-admin"}},
		"role":         "admin, editor",
	}

	It("matches any listed value in an array claim", func() {
		Expect(claimMatches(claims, "groups", "navidrome-admins")).To(BeTrue())
		Expect(claimMatches(claims, "groups", "ops, navidrome-admins")).To(BeTrue())
		Expect(claimMatches(claims, "groups", "admins")).To(BeFalse())
	})

	It("follows dotted paths", func() {
		Expect(claimMatches(claims, "realm_access.roles", "music-admin")).To(BeTrue())
		Expect(claimMatches(claims, "realm_access.missing", "music-admin")).To(BeFalse())
	})

	It("splits string claims and ignores empty wanted values", func() {
		Expect(claimMatches(claims, "role", "editor")).To(BeTrue())
		Expect(claimMatches(claims, "groups", "")).To(BeFalse())
		Expect(claimMatches(claims, "nothing", "x")).To(BeFalse())
	})
})
