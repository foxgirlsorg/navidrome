package auth

import (
	"context"
	"encoding/json"
	"sync/atomic"

	"github.com/navidrome/navidrome/log"
	"github.com/navidrome/navidrome/model"
)

// LegacyUserIDsKey is the property holding a JSON object of old user id -> current user id. The canonical-id
// migration renames some users, and this keeps sessions minted under the old id valid for the same account.
const LegacyUserIDsKey = "LegacyUserIDs"

var legacyUserIDs atomic.Pointer[map[string]string]

func loadLegacyUserIDs(ctx context.Context, ds model.DataStore) {
	raw, err := ds.Property().Get(ctx, LegacyUserIDsKey)
	if err != nil || raw == "" {
		return
	}
	m := map[string]string{}
	if err := json.Unmarshal([]byte(raw), &m); err != nil {
		log.Warn(ctx, "Ignoring malformed legacy user id map", err)
		return
	}
	legacyUserIDs.Store(&m)
}

func isLegacyUserID(claimed, current string) bool {
	m := legacyUserIDs.Load()
	return m != nil && (*m)[claimed] == current
}
