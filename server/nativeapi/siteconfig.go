package nativeapi

import (
	"encoding/json"
	"net/http"

	"github.com/deluan/rest"
	"github.com/go-chi/chi/v5"
	"github.com/navidrome/navidrome/core/siteconfig"
)

// addSiteConfigRoute exposes the settings edited from the admin panel. Admin only.
func (api *Router) addSiteConfigRoute(r chi.Router) {
	r.Get("/siteconfig", func(w http.ResponseWriter, _ *http.Request) {
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.Get().Redacted())
	})
	r.Put("/siteconfig", func(w http.ResponseWriter, req *http.Request) {
		var cfg siteconfig.Config
		if err := json.NewDecoder(http.MaxBytesReader(w, req.Body, 1<<20)).Decode(&cfg); err != nil {
			_ = rest.RespondWithError(w, http.StatusBadRequest, "invalid request payload")
			return
		}
		if err := siteconfig.Update(cfg); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.Get().Redacted())
	})
}
