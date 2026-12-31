package persistence

import (
	"context"

	"github.com/deluan/rest"
	"github.com/navidrome/navidrome/conf"
	. "github.com/navidrome/navidrome/db/sqlb"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/utils/run"
)

const statsTopItems = 10

type statsRepository struct {
	sqlRepository
	playlists *playlistRepository
}

func newStatsRepository(db DBTX, playlists *playlistRepository) model.StatsRepository {
	return &statsRepository{newRepository[struct{}](db, "media_file", tableConfig{}), playlists}
}

// tracks selects from the visible tracks. It says "NOT missing" as the media_file_stats index needs it.
func (r *statsRepository) tracks(ctx context.Context, columns ...SQL) SelectBuilder {
	return r.applyLibraryFilter(ctx, Select(columns...).From("media_file").Where(Expr("NOT media_file.missing")))
}

func (r *statsRepository) groups(ctx context.Context, id, name SQL) SelectBuilder {
	return r.tracks(ctx, id+" AS id", name+" AS name", "count(*) AS songs", "ifnull(sum(media_file.size), 0) AS size").
		GroupBy("1", "2")
}

func (r *statsRepository) Get(ctx context.Context) (*model.Stats, error) {
	var totals model.Stats
	var stats model.Stats
	loadGroups := func(dest *[]model.StatsGroup, sq SelectBuilder) func() error {
		return func() (err error) {
			*dest, err = r.queryAll[[]model.StatsGroup](ctx, sq)
			return err
		}
	}
	count := func(dest *int64, sq SelectBuilder) func() error {
		return func() (err error) {
			*dest, err = r.queryValue[int64](ctx, sq)
			return err
		}
	}

	err := run.Parallel(
		func() (err error) {
			totals, err = r.queryOne[model.Stats](ctx, r.tracks(ctx, "count(*) AS songs", "ifnull(sum(size), 0) AS size",
				"ifnull(sum(duration), 0.0) AS duration", "count(CASE WHEN ifnull(year, 0) <= 0 THEN 1 END) AS unknown_year"))
			return err
		},
		count(&stats.Albums, r.applyLibraryFilter(ctx, Select("count(*)").From("album").Where(Expr("NOT album.missing")), "album")),
		count(&stats.Artists, r.applyLibraryFilter(ctx, Select("count(DISTINCT library_artist.artist_id)").From("library_artist").
			Join("artist ON artist.id = library_artist.artist_id").Where(Expr("NOT artist.missing")), "library_artist")),
		count(&stats.Genres, r.genreTracks(r.tracks(ctx, "count(DISTINCT tag.id)"))),
		count(&stats.Playlists, Select("count(*)").From("playlist").Where(r.playlists.userFilter(ctx))),
		count(&stats.MissingSongs, r.applyLibraryFilter(ctx, Select("count(*)").From("media_file").Where(Expr("media_file.missing")))),

		loadGroups(&stats.Codecs, r.groups(ctx, "''", "ifnull(codec, '')").OrderBy("size DESC", "name")),
		loadGroups(&stats.Qualities, r.groups(ctx, "''", statsQuality)),
		loadGroups(&stats.Decades, r.groups(ctx, "''", "year / 10 * 10").Where(Gt{"year": 0}).OrderBy("year / 10 * 10")),
		loadGroups(&stats.Lengths, r.groups(ctx, "''", "min(CAST(duration / 60 AS INTEGER), 10)").
			OrderBy("min(CAST(duration / 60 AS INTEGER), 10)")),
		loadGroups(&stats.TopGenres, r.genreTracks(r.groups(ctx, "tag.id", "tag.tag_value")).
			OrderBy("songs DESC", "name").Limit(statsTopItems)),
		loadGroups(&stats.TopArtists, r.groups(ctx, "album_artist_id", "album_artist").
			Where(NotEq{"album_artist_id": ""}).OrderBy("songs DESC", "name").Limit(statsTopItems)),
		loadGroups(&stats.Libraries, r.groups(ctx, "library.id", "library.name").
			Join("library ON library.id = media_file.library_id").OrderBy("size DESC", "library.name")),
		func() (err error) {
			added := recentlyAddedColumn("media_file")
			stats.Added, err = r.queryAll[[]model.StatsAdded](ctx, r.tracks(ctx, added+" / 86400000 * 86400 AS day",
				"count(*) AS songs", "ifnull(sum(size), 0) AS size").Where(Gt{added: 0}).GroupBy("day").OrderBy("day"))
			return err
		},
		func() (err error) {
			stats.Storage, err = r.storage(ctx)
			return err
		},
		func() (err error) {
			stats.Listening, err = r.listening(ctx, Eq{"user_id": loggedUser(ctx).ID})
			return err
		},
	)()
	if err != nil {
		return nil, err
	}
	stats.Songs, stats.Size, stats.Duration, stats.UnknownYear = totals.Songs, totals.Size, totals.Duration, totals.UnknownYear
	return &stats, nil
}

// statsQuality lists the lossless codecs of core/stream, as lossy ones like AAC can report a bit depth too.
const statsQuality SQL = `CASE
	WHEN lower(codec) IN ('flac', 'alac', 'wav', 'aiff', 'ape', 'wv', 'wavpack', 'tta', 'tak', 'shn', 'dsd', 'pcm')
		THEN CASE WHEN bit_depth > 16 OR sample_rate > 48000 THEN 'hires' ELSE 'lossless' END
	WHEN bit_rate >= 256 THEN 'high'
	WHEN bit_rate >= 128 THEN 'medium'
	ELSE 'low' END`

func (r *statsRepository) genreTracks(sq SelectBuilder) SelectBuilder {
	return sq.Join("media_file_tags ON media_file_tags.media_file_id = media_file.id").
		Join("tag ON tag.id = media_file_tags.tag_id").
		Where(Eq{"tag.tag_name": model.TagGenre})
}

func (r *statsRepository) storage(ctx context.Context) (*model.StatsStorage, error) {
	if !loggedUser(ctx).IsAdmin {
		return nil, nil
	}
	// An image shared by several items is stored once, so it counts for only one of its sources.
	images := Select("a.size_bytes", `ifnull((SELECT min(CASE WHEN ia.source LIKE 'external%' THEN 'external' ELSE ia.source END)
		FROM item_artwork ia WHERE ia.hash = a.hash), '') AS source`).From("artwork a")
	sources, err := r.queryAll[[]model.StatsImagesSource](ctx, Select("source", "count(*) AS images", "sum(size_bytes) AS size").
		With("images AS (?)", images).From("images").GroupBy("source").OrderBy("size DESC"))
	if err != nil {
		return nil, err
	}
	res := &model.StatsStorage{ImageSources: sources}
	for _, s := range sources {
		res.Images += s.Images
		res.ImagesSize += s.Size
	}
	res.DatabaseSize, err = r.queryValue[int64](ctx,
		Select("page_count * page_size").From("pragma_page_count(), pragma_page_size()"))
	return res, err
}

func (r *statsRepository) ServerListening(ctx context.Context, userID string) (*model.StatsServerListening, error) {
	if !loggedUser(ctx).IsAdmin {
		return nil, rest.ErrPermissionDenied
	}
	whose := Sqlizer(And{})
	if userID != "" {
		whose = Eq{"user_id": userID}
	}
	var res model.StatsServerListening
	err := run.Parallel(
		func() (err error) {
			plays := r.played(ctx, "user_id", "sum(play_count) AS plays", "sum(play_count * duration) AS duration",
				"count(*) AS songs_played", "max(play_date) / 1000 AS last_played").Where(Gt{"play_count": 0}).GroupBy("user_id")
			res.Users, err = r.queryAll[[]model.StatsUser](ctx, Select("user.id", "ifnull(nullif(user.name, ''), user.user_name) AS name",
				"ifnull(plays, 0) AS plays", "ifnull(duration, 0.0) AS duration", "ifnull(songs_played, 0) AS songs_played",
				"ifnull(last_played, 0) AS last_played").
				With("played AS (?)", plays).From("user").LeftJoin("played ON played.user_id = user.id").OrderBy("plays DESC", "name"))
			return err
		},
		func() (err error) {
			res.Listening, err = r.listening(ctx, whose)
			return err
		},
	)()
	if err != nil {
		return nil, err
	}
	return &res, nil
}

func (r *statsRepository) played(ctx context.Context, columns ...SQL) SelectBuilder {
	return r.tracks(ctx, columns...).
		Join("annotation ON annotation.item_id = media_file.id AND annotation.item_type = 'media_file'")
}

// listening sums the plays of the users that whose, a condition on user_id, lets through.
func (r *statsRepository) listening(ctx context.Context, whose Sqlizer) (model.StatsListening, error) {
	played := func(columns ...SQL) SelectBuilder {
		return r.played(ctx, columns...).Where(whose)
	}
	var res model.StatsListening
	var artists, songs []model.StatsPlays
	var history []model.StatsPlay
	err := run.Parallel(
		func() (err error) {
			res, err = r.queryOne[model.StatsListening](ctx, played("ifnull(sum(play_count), 0) AS plays",
				"ifnull(sum(play_count * duration), 0.0) AS duration", "count(DISTINCT CASE WHEN play_count > 0 THEN media_file.id END) AS songs_played",
				"count(DISTINCT CASE WHEN starred THEN media_file.id END) AS favourites"))
			return err
		},
		func() (err error) {
			songs, err = r.queryAll[[]model.StatsPlays](ctx, played("media_file.id", "title AS name", "artist", "album_id",
				"sum(play_count) AS plays").Where(Gt{"play_count": 0}).GroupBy("media_file.id").OrderBy("plays DESC", "name").Limit(statsTopItems))
			return err
		},
		func() (err error) {
			visible := r.applyLibraryFilter(ctx, Select("library_artist.artist_id").From("library_artist"), "library_artist")
			artists, err = r.queryAll[[]model.StatsPlays](ctx, Select("artist.id", "artist.name", "sum(play_count) AS plays").From("artist").
				Join("annotation ON annotation.item_id = artist.id AND annotation.item_type = 'artist'").
				Where(And{whose, Gt{"play_count": 0}, Expr("NOT artist.missing"), Expr("artist.id IN (?)", visible)}).
				GroupBy("artist.id").
				OrderBy("plays DESC", "name").Limit(statsTopItems))
			return err
		},
		func() (err error) {
			history, err = r.queryAll[[]model.StatsPlay](ctx, Select("submission_time / 900 * 900 AS at", "count(*) AS plays").
				From("scrobbles").Where(whose).GroupBy("at").OrderBy("at"))
			return err
		},
	)()
	if err != nil {
		return model.StatsListening{}, err
	}
	res.TopArtists, res.TopSongs, res.History = artists, songs, history
	res.HistoryEnabled = conf.Server().EnableScrobbleHistory
	return res, nil
}
