package subsonic

import (
	"context"
	"encoding/json"
	"net/http"
	"slices"

	. "github.com/navidrome/navidrome/db/sqlb"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/model/request"
	"github.com/navidrome/navidrome/server/filter"
	"github.com/navidrome/navidrome/server/subsonic/responses"
	"github.com/navidrome/navidrome/utils/req"
)

// blockedArtistsKey stores the artists a user never wants picked for them. Their music stays in the
// library and plays when asked for; it is only left out of songs the server chooses, such as random
// and similar songs.
const blockedArtistsKey = "blockedArtists"

func (api *Router) blockedArtists(ctx context.Context) ([]string, error) {
	user, ok := request.UserFrom(ctx)
	if !ok {
		return nil, nil
	}
	value, err := api.ds.UserProps().DefaultGet(ctx, user.ID, blockedArtistsKey, "[]")
	if err != nil {
		return nil, err
	}
	var ids []string
	return ids, json.Unmarshal([]byte(value), &ids)
}

func (api *Router) GetBlockedArtists(r *http.Request) (*responses.Subsonic, error) {
	ids, err := api.blockedArtists(r.Context())
	if err != nil {
		return nil, err
	}
	response := newResponse()
	response.BlockedArtists = &responses.BlockedArtists{Id: ids}
	return response, nil
}

// SetArtistBlocked blocks or unblocks the artist `id`, and returns the resulting list.
func (api *Router) SetArtistBlocked(r *http.Request) (*responses.Subsonic, error) {
	ctx := r.Context()
	p := req.Params(r)
	id, err := p.String("id")
	if err != nil {
		return nil, err
	}
	ids, err := api.blockedArtists(ctx)
	if err != nil {
		return nil, err
	}
	ids = slices.DeleteFunc(ids, func(v string) bool { return v == id })
	if p.BoolOr("blocked", true) {
		ids = append(ids, id)
	}
	value, err := json.Marshal(ids)
	if err != nil {
		return nil, err
	}
	user, _ := request.UserFrom(ctx)
	if err := api.ds.UserProps().Put(ctx, user.ID, blockedArtistsKey, string(value)); err != nil {
		return nil, err
	}
	return api.GetBlockedArtists(r)
}

// withoutBlocked leaves blocked artists' songs out of a song query.
func withoutBlocked(opts filter.Options, ids []string) filter.Options {
	if len(ids) == 0 {
		return opts
	}
	// The ids go in as one JSON array, so the SQL text stays constant.
	list, err := json.Marshal(ids)
	if err != nil {
		return opts
	}
	return opts.Where(Expr("not exists (select 1 from media_file_artists mfa"+
		" where mfa.media_file_id = media_file.id and mfa.role in ('artist', 'albumartist')"+
		" and mfa.artist_id in (select value from json_each(?)))", string(list)))
}

// dropBlocked removes blocked artists' songs from an already loaded list.
func dropBlocked(songs model.MediaFiles, ids []string) model.MediaFiles {
	if len(ids) == 0 {
		return songs
	}
	blocked := func(p model.Participant) bool { return slices.Contains(ids, p.ID) }
	return slices.DeleteFunc(songs, func(mf model.MediaFile) bool {
		return slices.Contains(ids, mf.ArtistID) || slices.Contains(ids, mf.AlbumArtistID) ||
			slices.ContainsFunc(mf.Participants[model.RoleArtist], blocked) ||
			slices.ContainsFunc(mf.Participants[model.RoleAlbumArtist], blocked)
	})
}
