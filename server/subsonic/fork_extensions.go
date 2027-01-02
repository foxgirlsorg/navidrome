package subsonic

import "github.com/navidrome/navidrome/server/subsonic/responses"

// forkExtensions is how clients tell this fork apart from stock Navidrome: they are listed by
// getOpenSubsonicExtensions, so a client uses a feature only when its name is there.
// Bump a version when a feature's requests or responses change incompatibly.
var forkExtensions = responses.OpenSubsonicExtensions{
	// Device control and listening sessions: connectEvents, connectState, connectCommand, connectSession.
	// Version 2 adds the shared queue, connectQueue, for devices that connect with protocol=2.
	{Name: "foxgirlsConnect", Versions: []int32{1, 2}},
	// Uploaded profile pictures: the native API's /api/avatar/{userId}.
	{Name: "foxgirlsAvatar", Versions: []int32{1}},
	// Artists never picked for the user: getBlockedArtists, setArtistBlocked.
	{Name: "foxgirlsBlockedArtists", Versions: []int32{1}},
}
