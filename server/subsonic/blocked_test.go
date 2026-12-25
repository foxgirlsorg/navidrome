package subsonic

import (
	"github.com/navidrome/navidrome/model"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("dropBlocked", func() {
	credit := func(id string) model.ParticipantList {
		return model.ParticipantList{{Artist: model.Artist{ID: id}}}
	}
	var songs model.MediaFiles
	BeforeEach(func() {
		songs = model.MediaFiles{
			{ID: "artist", ArtistID: "bad"},
			{ID: "albumArtist", AlbumArtistID: "bad"},
			{ID: "guest", ArtistID: "ok", Participants: model.Participants{model.RoleArtist: credit("bad")}},
			{ID: "composer", ArtistID: "ok", Participants: model.Participants{model.RoleComposer: credit("bad")}},
			{ID: "other", ArtistID: "ok"},
		}
	})

	ids := func(mfs model.MediaFiles) []string {
		var result []string
		for _, mf := range mfs {
			result = append(result, mf.ID)
		}
		return result
	}

	It("drops songs by a blocked artist, but not ones they only composed", func() {
		Expect(ids(dropBlocked(songs, []string{"bad"}))).To(Equal([]string{"composer", "other"}))
	})

	It("keeps everything when nobody is blocked", func() {
		Expect(dropBlocked(songs, nil)).To(HaveLen(5))
	})
})
