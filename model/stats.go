package model

import "context"

// Stats summarizes the libraries the user can see and that user's own listening. Tracks whose file is
// missing only count in MissingSongs.
type Stats struct {
	Songs        int64   `db:"songs" json:"songs"`
	Size         int64   `db:"size" json:"size"`
	Duration     float64 `db:"duration" json:"duration"`
	UnknownYear  int64   `db:"unknown_year" json:"unknownYear"`
	Albums       int64   `db:"-" json:"albums"`
	Artists      int64   `db:"-" json:"artists"`
	Genres       int64   `db:"-" json:"genres"`
	Playlists    int64   `db:"-" json:"playlists"`
	MissingSongs int64   `db:"-" json:"missingSongs"`

	Codecs     []StatsGroup `db:"-" json:"codecs"`
	Qualities  []StatsGroup `db:"-" json:"qualities"`
	Decades    []StatsGroup `db:"-" json:"decades"`
	Lengths    []StatsGroup `db:"-" json:"lengths"`
	TopGenres  []StatsGroup `db:"-" json:"topGenres"`
	TopArtists []StatsGroup `db:"-" json:"topArtists"`
	Libraries  []StatsGroup `db:"-" json:"libraries"`
	Added      []StatsAdded `db:"-" json:"added"`

	Storage   *StatsStorage  `db:"-" json:"storage,omitempty"` // Only for admins: it covers the whole server
	Listening StatsListening `db:"-" json:"listening"`
}

// StatsGroup is the tracks that share a value, like a codec. ID is set when the value has a page of its own.
type StatsGroup struct {
	ID    string `db:"id" json:"id,omitempty"`
	Name  string `db:"name" json:"name"`
	Songs int64  `db:"songs" json:"songs"`
	Size  int64  `db:"size" json:"size"`
}

// StatsAdded is the tracks added on one UTC day.
type StatsAdded struct {
	Day   int64 `db:"day" json:"day"` // Unix seconds of its start
	Songs int64 `db:"songs" json:"songs"`
	Size  int64 `db:"size" json:"size"`
}

// StatsStorage is what the server keeps besides the music files.
type StatsStorage struct {
	Images       int64               `json:"images"`
	ImagesSize   int64               `json:"imagesSize"`
	ImageSources []StatsImagesSource `json:"imageSources"`
	DatabaseSize int64               `json:"databaseSize"`
}

type StatsImagesSource struct {
	Source string `db:"source" json:"source"` // "" when nothing uses the image anymore
	Images int64  `db:"images" json:"images"`
	Size   int64  `db:"size" json:"size"`
}

type StatsListening struct {
	Plays          int64        `db:"plays" json:"plays"`
	Duration       float64      `db:"duration" json:"duration"`
	SongsPlayed    int64        `db:"songs_played" json:"songsPlayed"`
	Favourites     int64        `db:"favourites" json:"favourites"`
	TopArtists     []StatsPlays `db:"-" json:"topArtists"`
	TopSongs       []StatsPlays `db:"-" json:"topSongs"`
	History        []StatsPlay  `db:"-" json:"history"`
	HistoryEnabled bool         `db:"-" json:"historyEnabled"`
}

type StatsPlays struct {
	ID      string `db:"id" json:"id"`
	Name    string `db:"name" json:"name"`
	Artist  string `db:"artist" json:"artist,omitempty"`
	AlbumID string `db:"album_id" json:"albumId,omitempty"`
	Plays   int64  `db:"plays" json:"plays"`
}

// StatsPlay counts the plays in one quarter of an hour, so clients can group them in any time zone.
type StatsPlay struct {
	At    int64 `db:"at" json:"at"` // Unix seconds
	Plays int64 `db:"plays" json:"plays"`
}

// StatsServerListening is what everyone, or one chosen user, listened to. Users always lists everyone.
type StatsServerListening struct {
	Users     []StatsUser    `json:"users"`
	Listening StatsListening `json:"listening"`
}

type StatsUser struct {
	ID          string  `db:"id" json:"id"`
	Name        string  `db:"name" json:"name"`
	Plays       int64   `db:"plays" json:"plays"`
	Duration    float64 `db:"duration" json:"duration"`
	SongsPlayed int64   `db:"songs_played" json:"songsPlayed"`
	LastPlayed  int64   `db:"last_played" json:"lastPlayed"` // Unix seconds, 0 when nothing was played
}

type StatsRepository interface {
	Get(ctx context.Context) (*Stats, error)
	// ServerListening is only for admins. An empty userID means everyone.
	ServerListening(ctx context.Context, userID string) (*StatsServerListening, error)
}
