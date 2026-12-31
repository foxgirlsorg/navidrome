package nativeapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"time"

	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/core"
	"github.com/navidrome/navidrome/core/auth"
	"github.com/navidrome/navidrome/core/playlists"
	"github.com/navidrome/navidrome/db"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/model/request"
	"github.com/navidrome/navidrome/persistence"
	"github.com/navidrome/navidrome/server"
	"github.com/navidrome/navidrome/server/events"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("Stats", func() {
	It("leaves the server's storage out for a user who is not an admin", func() {
		ds := persistence.New(db.Db())
		read := func(user model.User) map[string]any {
			req := httptest.NewRequestWithContext(GinkgoT().Context(), http.MethodGet, "/stats", nil)
			w := httptest.NewRecorder()
			getStats(ds)(w, req.WithContext(request.WithUser(req.Context(), user)))
			Expect(w.Code).To(Equal(http.StatusOK))
			var body map[string]any
			Expect(json.Unmarshal(w.Body.Bytes(), &body)).To(Succeed())
			return body
		}
		Expect(read(model.User{ID: "admin", IsAdmin: true})).To(HaveKey("storage"))
		Expect(read(model.User{ID: "user"})).ToNot(HaveKey("storage"))
	})

	It("shows everyone's listening to admins only", func() {
		conf.Update(func(c *conf.Options) {
			c.EnableSharing = false
			c.SessionTimeout = time.Minute
		})
		ctx := GinkgoT().Context()
		ds := persistence.New(db.Db())
		auth.Init(ctx, ds)
		admin := model.User{ID: "stats-admin", UserName: "stats-admin", IsAdmin: true, NewPassword: "pass"}
		regular := model.User{ID: "stats-user", UserName: "stats-user", NewPassword: "pass"}
		putUsers(ctx, ds, &admin, &regular)
		users := core.NewUser(ds, noopPluginUnloader{})
		libs := core.NewLibrary(ds, nil, nil, events.NoopBroker(), noopPluginUnloader{})
		router := server.JWTVerifier(New(ds, nil, playlists.NewPlaylists(ds, nil), nil, libs, users, nil, nil, nil, nil, nil))
		read := func(user model.User) *httptest.ResponseRecorder {
			token, err := auth.CreateToken(&user)
			Expect(err).ToNot(HaveOccurred())
			w := httptest.NewRecorder()
			router.ServeHTTP(w, createAuthenticatedRequest(http.MethodGet, "/stats/listening?user=stats-user", nil, token))
			return w
		}

		Expect(read(regular).Code).To(Equal(http.StatusForbidden))
		w := read(admin)
		Expect(w.Code).To(Equal(http.StatusOK))
		Expect(w.Body.String()).To(ContainSubstring(`"name":"stats-user"`))
	})
})
