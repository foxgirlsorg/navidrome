package e2e

import (
	"github.com/navidrome/navidrome/server/subsonic/responses"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("Blocked artists", Ordered, func() {
	var artistID, artistName string

	BeforeAll(func() {
		setupTestDB()
		song := doReq("getRandomSongs", "size", "500").RandomSongs.Songs[0]
		artistID, artistName = song.ArtistId, song.Artist
	})

	randomArtists := func() []string {
		resp := doReq("getRandomSongs", "size", "500")
		Expect(resp.Status).To(Equal(responses.StatusOK))
		var names []string
		for _, s := range resp.RandomSongs.Songs {
			names = append(names, s.Artist)
		}
		return names
	}

	It("starts with nobody blocked", func() {
		Expect(doReq("getBlockedArtists").BlockedArtists.Id).To(BeEmpty())
	})

	It("leaves a blocked artist out of random songs, for that user only", func() {
		resp := doReq("setArtistBlocked", "id", artistID)
		Expect(resp.BlockedArtists.Id).To(Equal([]string{artistID}))

		Expect(randomArtists()).ToNot(ContainElement(artistName))
		Expect(doReqWithUser(regularUser, "getBlockedArtists").BlockedArtists.Id).To(BeEmpty())
	})

	It("brings them back once allowed again", func() {
		resp := doReq("setArtistBlocked", "id", artistID, "blocked", "false")
		Expect(resp.BlockedArtists.Id).To(BeEmpty())

		Expect(randomArtists()).To(ContainElement(artistName))
	})
})
