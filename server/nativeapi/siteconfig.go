package nativeapi

import (
	"encoding/json"
	"net/http"

	"github.com/deluan/rest"
	"github.com/go-chi/chi/v5"
	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/core/siteconfig"
	"github.com/navidrome/navidrome/core/storage/s3"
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

// addBrandingRoute lets admins edit names/colours and upload replacement images.
func (api *Router) addBrandingRoute(r chi.Router) {
	r.Put("/siteconfig/branding", func(w http.ResponseWriter, req *http.Request) {
		var b siteconfig.Branding
		if err := json.NewDecoder(http.MaxBytesReader(w, req.Body, 1<<20)).Decode(&b); err != nil {
			_ = rest.RespondWithError(w, http.StatusBadRequest, "invalid request payload")
			return
		}
		if err := siteconfig.UpdateBranding(b); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.GetBranding())
	})
	r.Post("/siteconfig/branding/asset/{slot}", func(w http.ResponseWriter, req *http.Request) {
		slot := chi.URLParam(req, "slot")
		req.Body = http.MaxBytesReader(w, req.Body, siteconfig.MaxAssetSize+(1<<20))
		file, _, err := req.FormFile("file")
		if err != nil {
			_ = rest.RespondWithError(w, http.StatusBadRequest, "missing file")
			return
		}
		defer file.Close()
		if err := siteconfig.SetAsset(slot, file); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.GetBranding())
	})
	r.Delete("/siteconfig/branding/asset/{slot}", func(w http.ResponseWriter, req *http.Request) {
		if err := siteconfig.DeleteAsset(chi.URLParam(req, "slot")); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.GetBranding())
	})
}

// addAdminSettingsRoute exposes the server options that can be edited from the admin panel.
func (api *Router) addAdminSettingsRoute(r chi.Router) {
	r.Get("/adminsettings", func(w http.ResponseWriter, _ *http.Request) {
		_ = rest.RespondWithJSON(w, http.StatusOK, conf.AdminSettings())
	})
	r.Put("/adminsettings", func(w http.ResponseWriter, req *http.Request) {
		var changes map[string]any
		if err := json.NewDecoder(http.MaxBytesReader(w, req.Body, 1<<20)).Decode(&changes); err != nil {
			_ = rest.RespondWithError(w, http.StatusBadRequest, "invalid request payload")
			return
		}
		if err := conf.SaveAdminSettings(changes); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, conf.AdminSettings())
	})
}

// addStorageRoute edits the S3-compatible object storage connection used by s3:// libraries.
func (api *Router) addStorageRoute(r chi.Router) {
	r.Get("/siteconfig/storage", func(w http.ResponseWriter, _ *http.Request) {
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.GetStorage().Redacted())
	})
	r.Get("/siteconfig/storage/folders", func(w http.ResponseWriter, req *http.Request) {
		folders, err := s3.Folders(req.Context(), req.URL.Query().Get("prefix"))
		if err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		if folders == nil {
			folders = []string{}
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, map[string]any{"folders": folders})
	})
	r.Put("/siteconfig/storage", func(w http.ResponseWriter, req *http.Request) {
		var st siteconfig.Storage
		if err := json.NewDecoder(http.MaxBytesReader(w, req.Body, 1<<20)).Decode(&st); err != nil {
			_ = rest.RespondWithError(w, http.StatusBadRequest, "invalid request payload")
			return
		}
		if err := siteconfig.UpdateStorage(st); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.GetStorage().Redacted())
	})
}
