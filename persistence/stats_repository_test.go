package persistence

import (
	"cmp"
	"context"
	"time"

	"github.com/deluan/rest"
	"github.com/navidrome/navidrome/db/sqlb"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/model/request"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("StatsRepository", func() {
	var adminCtx, userCtx context.Context
	var hidden model.Library
	var user model.User
	var base *model.Stats

	get := func(ctx context.Context) *model.Stats {
		GinkgoHelper()
		stats, err := newSQLStore(testDB()).Stats().Get(ctx)
		Expect(err).ToNot(HaveOccurred())
		return stats
	}
	insert := func(table sqlb.SQL, values map[sqlb.SQL]any, keys ...sqlb.SQL) {
		GinkgoHelper()
		_, err := sqlb.Insert(table).SetMap(values).Exec(adminCtx, testDB())
		Expect(err).ToNot(HaveOccurred())
		inserted := sqlb.Eq{}
		for _, key := range keys {
			inserted[key] = values[key]
		}
		DeferCleanup(func(ctx context.Context) {
			_, err := sqlb.Delete(table).Where(inserted).Exec(ctx, testDB())
			Expect(err).ToNot(HaveOccurred())
		})
	}
	addTrack := func(id string, libraryID int, values map[sqlb.SQL]any) {
		GinkgoHelper()
		row := map[sqlb.SQL]any{"id": id, "path": id, "title": id, "library_id": libraryID, "missing": false,
			"created_at": time.Date(2020, 5, 6, 23, 0, 0, 0, time.UTC), "updated_at": time.Now()}
		for k, v := range values {
			row[k] = v
		}
		insert("media_file", row, "id")
	}
	songsIn := func(groups []model.StatsGroup, name string) int64 {
		for _, g := range groups {
			if g.Name == name {
				return g.Songs
			}
		}
		return 0
	}

	BeforeEach(func() {
		adminCtx, hidden, user = restrictedFixture("stats")
		user.Libraries = model.Libraries{{ID: 1}}
		userCtx = request.WithUser(GinkgoT().Context(), user)
		base = get(userCtx)
	})

	It("counts missing tracks apart from the totals", func() {
		addTrack("stats-ok", 1, map[sqlb.SQL]any{"size": 100, "duration": 60})
		addTrack("stats-gone", 1, map[sqlb.SQL]any{"size": 1000, "duration": 600, "missing": true})

		stats := get(userCtx)
		Expect(stats.Songs - base.Songs).To(Equal(int64(1)))
		Expect(stats.Size - base.Size).To(Equal(int64(100)))
		Expect(stats.Duration - base.Duration).To(BeNumerically("~", 60, 0.01))
		Expect(stats.MissingSongs - base.MissingSongs).To(Equal(int64(1)))
	})

	It("leaves out libraries the user has no access to", func() {
		addTrack("stats-hidden", hidden.ID, map[sqlb.SQL]any{"size": 100, "codec": "hiddencodec"})
		insert("annotation", map[sqlb.SQL]any{
			"user_id": user.ID, "item_id": "stats-hidden", "item_type": "media_file", "play_count": 7}, "item_id")
		insert("album", map[sqlb.SQL]any{"id": "stats-hidden", "name": "Hidden", "library_id": hidden.ID}, "id")
		insert("artist", map[sqlb.SQL]any{"id": "stats-hidden-artist", "name": "Hidden"}, "id")
		insert("library_artist", map[sqlb.SQL]any{"library_id": hidden.ID, "artist_id": "stats-hidden-artist"}, "artist_id")
		insert("annotation", map[sqlb.SQL]any{
			"user_id": user.ID, "item_id": "stats-hidden-artist", "item_type": "artist", "play_count": 7}, "item_id")

		stats := get(userCtx)
		Expect(stats.Songs).To(Equal(base.Songs))
		Expect(stats.Albums).To(Equal(base.Albums))
		Expect(stats.Artists).To(Equal(base.Artists))
		Expect(stats.Listening.TopArtists).To(BeEmpty())
		Expect(songsIn(stats.Codecs, "hiddencodec")).To(BeZero())
		Expect(songsIn(stats.Libraries, hidden.Name)).To(BeZero())
		Expect(stats.Listening.Plays).To(BeZero())
		Expect(songsIn(get(adminCtx).Codecs, "hiddencodec")).To(Equal(int64(1)))
	})

	It("counts only the playlists the user can see", func() {
		for id, public := range map[string]bool{"stats-private": false, "stats-public": true} {
			insert("playlist", map[sqlb.SQL]any{"id": id, "name": id, "owner_id": adminUser.ID, "public": public}, "id")
		}
		Expect(get(userCtx).Playlists - base.Playlists).To(Equal(int64(1)))
	})

	DescribeTable("sorts tracks by quality",
		func(codec string, bitDepth, sampleRate, bitRate int, expected string) {
			addTrack("stats-q", 1, map[sqlb.SQL]any{
				"codec": codec, "bit_depth": bitDepth, "sample_rate": sampleRate, "bit_rate": bitRate})
			Expect(songsIn(get(userCtx).Qualities, expected) - songsIn(base.Qualities, expected)).To(Equal(int64(1)))
		},
		Entry("24-bit FLAC", "flac", 24, 44100, 1500, "hires"),
		Entry("96 kHz FLAC", "flac", 16, 96000, 2000, "hires"),
		Entry("CD FLAC", "flac", 16, 44100, 900, "lossless"),
		Entry("AAC that reports a bit depth", "aac", 16, 44100, 256, "high"),
		Entry("192 kbps MP3", "mp3", 0, 44100, 192, "medium"),
		Entry("96 kbps Opus", "opus", 0, 48000, 96, "low"),
	)

	It("groups by decade, length and the day added, without inventing a year", func() {
		addTrack("stats-a", 1, map[sqlb.SQL]any{"year": 1899, "duration": 119, "size": 5})
		addTrack("stats-b", 1, map[sqlb.SQL]any{"year": 0, "duration": 9000, "size": 6})

		stats := get(userCtx)
		Expect(songsIn(stats.Decades, "1890")).To(Equal(int64(1)))
		Expect(songsIn(stats.Decades, "0")).To(BeZero())
		Expect(stats.UnknownYear - base.UnknownYear).To(Equal(int64(1)))
		Expect(songsIn(stats.Lengths, "1") - songsIn(base.Lengths, "1")).To(Equal(int64(1)))
		Expect(songsIn(stats.Lengths, "10") - songsIn(base.Lengths, "10")).To(Equal(int64(1)))
		day := time.Date(2020, 5, 6, 0, 0, 0, 0, time.UTC).Unix()
		Expect(stats.Added).To(ContainElement(model.StatsAdded{Day: day, Songs: 2, Size: 11}))
	})

	It("counts each stored image once, and only tells admins about storage", func() {
		before := get(adminCtx).Storage
		insert("artwork", map[sqlb.SQL]any{"hash": "stats-img", "mime": "image/png", "size_bytes": 500, "created_at": time.Now()}, "hash")
		for _, id := range []string{"stats-i1", "stats-i2"} {
			insert("item_artwork", map[sqlb.SQL]any{
				"item_kind": "al", "item_id": id, "hash": "stats-img", "source": "external:deezer"}, "item_id")
		}

		storage := get(adminCtx).Storage
		Expect(storage.Images - before.Images).To(Equal(int64(1)))
		Expect(storage.ImagesSize - before.ImagesSize).To(Equal(int64(500)))
		Expect(storage.ImageSources).To(ContainElement(HaveField("Source", "external")))
		Expect(storage.DatabaseSize).To(BeNumerically(">", 0))
		Expect(get(userCtx).Storage).To(BeNil())
	})

	It("reports only the user's own plays, grouped by quarter hour", func() {
		addTrack("stats-played", 1, map[sqlb.SQL]any{"duration": 100})
		insert("artist", map[sqlb.SQL]any{"id": "stats-artist", "name": "Played"}, "id")
		insert("library_artist", map[sqlb.SQL]any{"library_id": 1, "artist_id": "stats-artist"}, "artist_id")
		for userID, plays := range map[string]int{user.ID: 3, adminUser.ID: 40} {
			insert("annotation", map[sqlb.SQL]any{
				"user_id": userID, "item_id": "stats-played", "item_type": "media_file", "play_count": plays}, "user_id", "item_id")
			insert("annotation", map[sqlb.SQL]any{
				"user_id": userID, "item_id": "stats-artist", "item_type": "artist", "play_count": plays}, "user_id", "item_id")
			for _, at := range []int64{1800000000, 1800000899, 1800000900} {
				insert("scrobbles", map[sqlb.SQL]any{
					"media_file_id": "stats-played", "user_id": userID, "submission_time": at}, "media_file_id")
			}
		}

		listening := get(userCtx).Listening
		Expect(listening.Plays).To(Equal(int64(3)))
		Expect(listening.Duration).To(BeNumerically("~", 300, 0.01))
		Expect(listening.TopSongs).To(ConsistOf(HaveField("Plays", int64(3))))
		Expect(listening.TopArtists).To(ConsistOf(HaveField("Plays", int64(3))))
		Expect(listening.SongsPlayed).To(Equal(int64(1)))
		Expect(listening.History).To(Equal([]model.StatsPlay{{At: 1800000000, Plays: 2}, {At: 1800000900, Plays: 1}}))
	})

	Describe("ServerListening", func() {
		serverListening := func(userID string) *model.StatsServerListening {
			GinkgoHelper()
			res, err := newSQLStore(testDB()).Stats().ServerListening(adminCtx, userID)
			Expect(err).ToNot(HaveOccurred())
			return res
		}

		It("is refused to users who are not admins", func() {
			_, err := newSQLStore(testDB()).Stats().ServerListening(userCtx, "")
			Expect(err).To(MatchError(rest.ErrPermissionDenied))
		})

		It("sums everyone's plays, or reports one user's", func() {
			before := serverListening("").Listening
			addTrack("stats-played", 1, map[sqlb.SQL]any{"duration": 100})
			playedAt := time.Unix(1800000000, 0)
			for ctx, plays := range map[context.Context]int{userCtx: 300, adminCtx: 400} {
				insert("annotation", map[sqlb.SQL]any{"user_id": loggedUser(ctx).ID, "item_id": "stats-played",
					"item_type": "media_file", "play_count": plays - 1, "starred": true}, "user_id", "item_id")
				Expect(newSQLStore(testDB()).MediaFile().IncPlayCount(ctx, "stats-played", playedAt)).To(Succeed())
				insert("scrobbles", map[sqlb.SQL]any{
					"media_file_id": "stats-played", "user_id": loggedUser(ctx).ID, "submission_time": playedAt.Unix()}, "media_file_id")
			}

			all := serverListening("")
			Expect(all.Listening.Plays - before.Plays).To(Equal(int64(700)))
			Expect(all.Listening.SongsPlayed - before.SongsPlayed).To(Equal(int64(1)))
			Expect(all.Listening.Favourites - before.Favourites).To(Equal(int64(1)))
			Expect(all.Listening.TopSongs[0]).To(And(HaveField("ID", "stats-played"), HaveField("Plays", int64(700))))
			Expect(all.Listening.History).To(ContainElement(model.StatsPlay{At: 1800000000, Plays: 2}))

			one := serverListening(user.ID)
			Expect(one.Listening.Plays).To(Equal(int64(300)))
			Expect(one.Listening.History).To(Equal([]model.StatsPlay{{At: 1800000000, Plays: 1}}))
			Expect(one.Users).To(Equal(all.Users))
			Expect(one.Users).To(ContainElement(model.StatsUser{ID: user.ID, Name: cmp.Or(user.Name, user.UserName),
				Plays: 300, Duration: 30000, SongsPlayed: 1, LastPlayed: playedAt.Unix()}))
		})

		It("lists users who never played anything", func() {
			Expect(serverListening("").Users).To(ContainElement(
				model.StatsUser{ID: user.ID, Name: cmp.Or(user.Name, user.UserName)}))
		})
	})
})
