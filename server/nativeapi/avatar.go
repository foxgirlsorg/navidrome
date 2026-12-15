package nativeapi

import (
	"io"
	"net/http"

	"github.com/deluan/rest"
	"github.com/go-chi/chi/v5"
	"github.com/navidrome/navidrome/core/siteconfig"
	"github.com/navidrome/navidrome/model/request"
)

// addAvatarRoute serves profile pictures. Anyone signed in can read them; users change their own
// picture and admins can change anyone's.
func (api *Router) addAvatarRoute(r chi.Router) {
	canEdit := func(w http.ResponseWriter, req *http.Request) (string, bool) {
		id := chi.URLParam(req, "id")
		u, ok := request.UserFrom(req.Context())
		if !ok || (u.ID != id && !u.IsAdmin) {
			_ = rest.RespondWithError(w, http.StatusForbidden, "not allowed")
			return "", false
		}
		return id, true
	}
	r.Get("/avatar/{id}", func(w http.ResponseWriter, req *http.Request) {
		f, ct, ok := siteconfig.OpenAvatar(chi.URLParam(req, "id"))
		if !ok {
			http.NotFound(w, req)
			return
		}
		defer f.Close()
		w.Header().Set("Content-Type", ct)
		w.Header().Set("Cache-Control", "private, max-age=300")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		_, _ = io.Copy(w, f)
	})
	r.Post("/avatar/{id}", func(w http.ResponseWriter, req *http.Request) {
		id, ok := canEdit(w, req)
		if !ok {
			return
		}
		req.Body = http.MaxBytesReader(w, req.Body, siteconfig.MaxAvatarSize+(1<<20))
		file, _, err := req.FormFile("file")
		if err != nil {
			_ = rest.RespondWithError(w, http.StatusBadRequest, "missing file")
			return
		}
		defer file.Close()
		if err := siteconfig.SetAvatar(id, file); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
	r.Delete("/avatar/{id}", func(w http.ResponseWriter, req *http.Request) {
		id, ok := canEdit(w, req)
		if !ok {
			return
		}
		if err := siteconfig.DeleteAvatar(id); err != nil {
			_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, err.Error())
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
}
