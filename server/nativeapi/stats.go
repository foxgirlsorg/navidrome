package nativeapi

import (
	"context"
	"net/http"

	"github.com/deluan/rest"
	"github.com/navidrome/navidrome/log"
	"github.com/navidrome/navidrome/model"
)

func getStats(ds model.DataStore) http.HandlerFunc {
	return respondWithStats(func(ctx context.Context, _ *http.Request) (*model.Stats, error) {
		return ds.Stats().Get(ctx)
	})
}

func getServerListening(ds model.DataStore) http.HandlerFunc {
	return respondWithStats(func(ctx context.Context, r *http.Request) (*model.StatsServerListening, error) {
		return ds.Stats().ServerListening(ctx, r.URL.Query().Get("user"))
	})
}

func respondWithStats[T any](get func(context.Context, *http.Request) (*T, error)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx := r.Context()
		stats, err := get(ctx, r)
		if err != nil {
			log.Error(ctx, "Error reading statistics", err)
			http.Error(w, "Could not read the statistics", http.StatusInternalServerError)
			return
		}
		if err := rest.RespondWithJSON(w, http.StatusOK, stats); err != nil {
			log.Error(ctx, "Error writing response", err)
		}
	}
}
