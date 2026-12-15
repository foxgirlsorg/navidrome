package server

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"path"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"github.com/deluan/rest"
	"github.com/go-chi/chi/v5"
	"github.com/navidrome/navidrome/conf"
	"github.com/navidrome/navidrome/consts"
	"github.com/navidrome/navidrome/core/auth"
	"github.com/navidrome/navidrome/core/publicurl"
	"github.com/navidrome/navidrome/core/siteconfig"
	"github.com/navidrome/navidrome/log"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/model/id"
	"golang.org/x/oauth2"
)

const (
	oidcStateCookie = "nd_oidc_state"
	oidcStateTTL    = 10 * time.Minute
	oidcCodeTTL     = time.Minute
)

type oidcPending struct {
	providerID string
	nonce      string
	verifier   string
	expires    time.Time
}

type oidcFlows struct {
	ds      model.DataStore
	mu      sync.Mutex
	pending map[string]oidcPending
	codes   map[string]oidcCode
	// serialises user creation so two simultaneous first logins cannot both create an account
	userMu sync.Mutex
}

type oidcCode struct {
	userID  string
	expires time.Time
}

// registerOIDCRoutes adds the external login routes under /auth.
func registerOIDCRoutes(r chi.Router, ds model.DataStore) {
	f := &oidcFlows{ds: ds, pending: map[string]oidcPending{}, codes: map[string]oidcCode{}}
	r.Get("/providers", f.listProviders)
	r.Get("/oidc/callback", f.callback)
	r.Get("/oidc/{provider}/login", f.start)
	r.Post("/oidc/exchange", f.exchange)
}

func randomToken() string {
	b := make([]byte, 32)
	_, _ = rand.Read(b)
	return base64.RawURLEncoding.EncodeToString(b)
}

func (f *oidcFlows) listProviders(w http.ResponseWriter, _ *http.Request) {
	_ = rest.RespondWithJSON(w, http.StatusOK, siteconfig.PublicProviders())
}

func redirectURI(ctx context.Context) string {
	return publicurl.AbsoluteURL(ctx, "/auth/oidc/callback", nil)
}

func oauth2Config(ctx context.Context, p siteconfig.Provider) (*oauth2.Config, *oidc.Provider, error) {
	cfg := &oauth2.Config{
		ClientID:     p.ClientID,
		ClientSecret: p.ClientSecret,
		RedirectURL:  redirectURI(ctx),
	}
	var oidcProvider *oidc.Provider
	if p.Type == siteconfig.ProviderOIDC {
		var err error
		oidcProvider, err = oidc.NewProvider(ctx, p.Issuer)
		if err != nil {
			return nil, nil, fmt.Errorf("discovering %s: %w", p.Issuer, err)
		}
		cfg.Endpoint = oidcProvider.Endpoint()
		cfg.Scopes = []string{oidc.ScopeOpenID, "profile", "email"}
	} else {
		cfg.Endpoint = oauth2.Endpoint{AuthURL: p.AuthURL, TokenURL: p.TokenURL}
	}
	if s := strings.Fields(p.Scopes); len(s) > 0 {
		cfg.Scopes = s
	} else if root, _, _ := strings.Cut(p.AdminClaim, "."); root == "groups" && p.Type == siteconfig.ProviderOIDC {
		// Most providers only release group membership when asked for the scope.
		cfg.Scopes = append(cfg.Scopes, "groups")
	}
	return cfg, oidcProvider, nil
}

func (f *oidcFlows) start(w http.ResponseWriter, r *http.Request) {
	p, ok := siteconfig.FindProvider(chi.URLParam(r, "provider"))
	if !ok {
		http.NotFound(w, r)
		return
	}
	cfg, _, err := oauth2Config(r.Context(), p)
	if err != nil {
		log.Error(r, "OIDC: provider setup failed", "provider", p.ID, err)
		f.fail(w, r, "provider unavailable")
		return
	}
	state, nonce, verifier := randomToken(), randomToken(), oauth2.GenerateVerifier()
	f.mu.Lock()
	now := time.Now()
	for k, v := range f.pending {
		if now.After(v.expires) {
			delete(f.pending, k)
		}
	}
	f.pending[state] = oidcPending{providerID: p.ID, nonce: nonce, verifier: verifier, expires: now.Add(oidcStateTTL)}
	f.mu.Unlock()

	// The cookie ties the callback to the browser that started the login.
	//nolint:gosec // Secure follows the https redirect URL so plain-http installs keep working
	http.SetCookie(w, &http.Cookie{
		Name: oidcStateCookie, Value: state, Path: "/", MaxAge: int(oidcStateTTL.Seconds()),
		HttpOnly: true, SameSite: http.SameSiteLaxMode, Secure: strings.HasPrefix(cfg.RedirectURL, "https://"),
	})
	opts := []oauth2.AuthCodeOption{oauth2.S256ChallengeOption(verifier)}
	if p.Type == siteconfig.ProviderOIDC {
		opts = append(opts, oidc.Nonce(nonce))
	}
	http.Redirect(w, r, cfg.AuthCodeURL(state, opts...), http.StatusFound)
}

func (f *oidcFlows) fail(w http.ResponseWriter, r *http.Request, msg string) {
	target := path.Join(conf.Server().BasePath, consts.URLPathUI) + "/#/login?oidc_error=" + url.QueryEscape(msg)
	http.Redirect(w, r, target, http.StatusFound)
}

func (f *oidcFlows) callback(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	state := q.Get("state")
	cookie, err := r.Cookie(oidcStateCookie)
	if err != nil || state == "" || subtle.ConstantTimeCompare([]byte(cookie.Value), []byte(state)) != 1 {
		f.fail(w, r, "invalid login state")
		return
	}
	//nolint:gosec // expiring cookie, carries no value
	http.SetCookie(w, &http.Cookie{Name: oidcStateCookie, Value: "", Path: "/", MaxAge: -1})
	f.mu.Lock()
	pend, ok := f.pending[state]
	delete(f.pending, state)
	f.mu.Unlock()
	if !ok || time.Now().After(pend.expires) {
		f.fail(w, r, "login expired, try again")
		return
	}
	if e := q.Get("error"); e != "" {
		log.Warn(r, "OIDC: provider returned an error", "error", e, "description", q.Get("error_description"))
		f.fail(w, r, "sign-in was cancelled or refused")
		return
	}
	p, ok := siteconfig.FindProvider(pend.providerID)
	if !ok {
		f.fail(w, r, "provider disabled")
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 30*time.Second)
	defer cancel()
	claims, err := fetchClaims(ctx, p, q.Get("code"), pend)
	if err != nil {
		log.Error(r, "OIDC: could not complete login", "provider", p.ID, err)
		f.fail(w, r, "sign-in failed")
		return
	}
	user, err := f.resolveUser(ctx, p, claims)
	if err != nil {
		log.Warn(r, "OIDC: user not allowed", "provider", p.ID, err)
		f.fail(w, r, err.Error())
		return
	}

	importAvatar(ctx, user.ID, claimString(claims, "picture"))

	code := randomToken()
	f.mu.Lock()
	f.codes[code] = oidcCode{userID: user.ID, expires: time.Now().Add(oidcCodeTTL)}
	f.mu.Unlock()
	target := path.Join(conf.Server().BasePath, consts.URLPathUI) + "/#/login?oidc_code=" + url.QueryEscape(code)
	http.Redirect(w, r, target, http.StatusFound)
}

func fetchClaims(ctx context.Context, p siteconfig.Provider, code string, pend oidcPending) (map[string]any, error) {
	cfg, oidcProvider, err := oauth2Config(ctx, p)
	if err != nil {
		return nil, err
	}
	token, err := cfg.Exchange(ctx, code, oauth2.VerifierOption(pend.verifier))
	if err != nil {
		return nil, fmt.Errorf("token exchange: %w", err)
	}
	claims := map[string]any{}
	if oidcProvider != nil {
		raw, _ := token.Extra("id_token").(string)
		if raw == "" {
			return nil, errors.New("provider returned no id_token")
		}
		idToken, err := oidcProvider.VerifierContext(ctx, &oidc.Config{ClientID: p.ClientID}).Verify(ctx, raw)
		if err != nil {
			return nil, fmt.Errorf("verifying id_token: %w", err)
		}
		if subtle.ConstantTimeCompare([]byte(idToken.Nonce), []byte(pend.nonce)) != 1 {
			return nil, errors.New("nonce mismatch")
		}
		if err := idToken.Claims(&claims); err != nil {
			return nil, err
		}
		// Many providers keep profile claims out of the id_token.
		if info, err := oidcProvider.UserInfo(ctx, oauth2.StaticTokenSource(token)); err == nil {
			extra := map[string]any{}
			if info.Claims(&extra) == nil {
				for k, v := range extra {
					if _, exists := claims[k]; !exists {
						claims[k] = v
					}
				}
			}
		}
		return claims, nil
	}

	infoReq, err := http.NewRequestWithContext(ctx, http.MethodGet, p.UserInfoURL, nil)
	if err != nil {
		return nil, fmt.Errorf("userinfo: %w", err)
	}
	resp, err := cfg.Client(ctx, token).Do(infoReq)
	if err != nil {
		return nil, fmt.Errorf("userinfo: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("userinfo returned %s", resp.Status)
	}
	dec := json.NewDecoder(http.MaxBytesReader(nil, resp.Body, 1<<20))
	dec.UseNumber()
	if err := dec.Decode(&claims); err != nil {
		return nil, err
	}
	return claims, nil
}

func claimString(claims map[string]any, key string) string {
	switch v := claims[key].(type) {
	case string:
		return v
	case json.Number:
		return v.String()
	case float64:
		return fmt.Sprintf("%.0f", v)
	}
	return ""
}

// claimValues reads a claim by name or dotted path (e.g. "realm_access.roles") as a list of strings.
func claimValues(claims map[string]any, path string) ([]string, bool) {
	var cur any = claims
	for part := range strings.SplitSeq(path, ".") {
		m, ok := cur.(map[string]any)
		if !ok {
			return nil, false
		}
		if cur, ok = m[part]; !ok {
			return nil, false
		}
	}
	switch v := cur.(type) {
	case string:
		return strings.FieldsFunc(v, func(r rune) bool { return r == ',' || r == ' ' }), true
	case []any:
		out := make([]string, 0, len(v))
		for _, e := range v {
			if s, ok := e.(string); ok {
				out = append(out, s)
			}
		}
		return out, true
	}
	return nil, false
}

// claimMatches reports whether the claim holds any of the comma-separated wanted values.
func claimMatches(claims map[string]any, path, wanted string) bool {
	have, _ := claimValues(claims, path)
	for w := range strings.SplitSeq(wanted, ",") {
		if w = strings.TrimSpace(w); w != "" && slices.Contains(have, w) {
			return true
		}
	}
	return false
}

func firstNonEmpty(vals ...string) string {
	for _, v := range vals {
		if v != "" {
			return v
		}
	}
	return ""
}

func (f *oidcFlows) resolveUser(ctx context.Context, p siteconfig.Provider, claims map[string]any) (*model.User, error) {
	defaultSubject := "sub"
	if p.Type == siteconfig.ProviderOAuth2 {
		defaultSubject = "id"
	}
	subject := claimString(claims, firstNonEmpty(p.SubjectClaim, defaultSubject))
	if subject == "" {
		return nil, errors.New("provider did not return a user id")
	}
	email := claimString(claims, firstNonEmpty(p.EmailClaim, "email"))
	verified := true
	if v, ok := claims["email_verified"].(bool); ok {
		verified = v
	}
	username := claimString(claims, firstNonEmpty(p.UsernameClaim, "preferred_username", "login"))
	if username == "" {
		username = strings.SplitN(email, "@", 2)[0]
	}
	name := firstNonEmpty(claimString(claims, firstNonEmpty(p.NameClaim, "name")), username)

	f.userMu.Lock()
	defer f.userMu.Unlock()
	repo := f.ds.User()

	var user *model.User
	if userID, ok := siteconfig.LookupIdentity(p.ID, subject); ok {
		u, err := repo.Get(ctx, userID)
		if err == nil {
			user = u
		} else if !errors.Is(err, model.ErrNotFound) {
			return nil, err
		}
	}
	if user == nil && p.LinkByEmail && email != "" && verified {
		if users, err := repo.GetAll(ctx); err == nil {
			for i := range users {
				if strings.EqualFold(users[i].Email, email) {
					user = &users[i]
					break
				}
			}
		}
	}
	if user == nil && p.LinkByUsername {
		user = f.findByNickname(ctx, username, claimString(claims, "nickname"))
	}
	if user == nil {
		if !p.AutoCreate {
			return nil, errors.New("no account is linked to this identity")
		}
		if username == "" {
			return nil, errors.New("provider did not return a username")
		}
		count, _ := repo.CountAll(ctx)
		newUser := model.User{
			ID:          id.NewRandom(),
			UserName:    f.uniqueUsername(ctx, username),
			Name:        name,
			Email:       email,
			NewPassword: consts.PasswordAutogenPrefix + id.NewRandom(),
			IsAdmin:     count == 0,
		}
		if err := repo.Put(ctx, &newUser); err != nil {
			return nil, fmt.Errorf("creating user: %w", err)
		}
		u, err := repo.Get(ctx, newUser.ID)
		if err != nil {
			return nil, err
		}
		user = u
		log.Info(ctx, "OIDC: created user", "user", user.UserName, "provider", p.ID)
	}
	if err := siteconfig.LinkIdentity(p.ID, subject, user.ID); err != nil {
		return nil, err
	}
	// A missing claim means the provider did not release it (no scope, no consent): leave the role alone.
	if _, present := claimValues(claims, p.AdminClaim); p.AdminClaim != "" && present {
		if want := claimMatches(claims, p.AdminClaim, p.AdminValue); want != user.IsAdmin {
			user.IsAdmin = want
			if err := repo.Put(ctx, user); err != nil {
				return nil, err
			}
		}
	}
	return user, nil
}

// findByNickname returns the local user whose username matches one of the given names.
func (f *oidcFlows) findByNickname(ctx context.Context, names ...string) *model.User {
	users, err := f.ds.User().GetAll(ctx)
	if err != nil {
		return nil
	}
	for _, n := range names {
		if n == "" {
			continue
		}
		for i := range users {
			if strings.EqualFold(users[i].UserName, n) {
				return &users[i]
			}
		}
	}
	return nil
}

func (f *oidcFlows) uniqueUsername(ctx context.Context, base string) string {
	name := base
	for i := 2; ; i++ {
		if _, err := f.ds.User().FindByUsername(ctx, name); errors.Is(err, model.ErrNotFound) {
			return name
		}
		name = fmt.Sprintf("%s%d", base, i)
	}
}

func (f *oidcFlows) exchange(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Code string `json:"code"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		_ = rest.RespondWithError(w, http.StatusUnprocessableEntity, "invalid request payload")
		return
	}
	f.mu.Lock()
	c, ok := f.codes[body.Code]
	delete(f.codes, body.Code)
	f.mu.Unlock()
	if !ok || time.Now().After(c.expires) {
		_ = rest.RespondWithError(w, http.StatusUnauthorized, "invalid or expired code")
		return
	}
	u, err := f.ds.User().Get(r.Context(), c.userID)
	if err != nil {
		_ = rest.RespondWithError(w, http.StatusUnauthorized, "user not found")
		return
	}
	user, err := validateLoginByName(r.Context(), f.ds.User(), u.UserName)
	if err != nil || user == nil {
		_ = rest.RespondWithError(w, http.StatusUnauthorized, "user not found")
		return
	}
	token, err := auth.CreateToken(user)
	if err != nil {
		_ = rest.RespondWithError(w, http.StatusInternalServerError, "could not create token")
		return
	}
	payload := buildAuthPayload(user)
	payload["token"] = token
	_ = rest.RespondWithJSON(w, http.StatusOK, payload)
}

func validateLoginByName(ctx context.Context, repo model.UserRepository, userName string) (*model.User, error) {
	u, err := repo.FindByUsernameWithPassword(ctx, userName)
	if err != nil {
		return nil, err
	}
	_ = repo.UpdateLastLoginAt(ctx, u.ID)
	return u, nil
}

// importAvatar copies the provider's profile picture the first time a user signs in. Best effort.
func importAvatar(ctx context.Context, userID, picture string) {
	if picture == "" {
		return
	}
	if f, _, ok := siteconfig.OpenAvatar(userID); ok {
		_ = f.Close()
		return
	}
	u, err := url.Parse(picture)
	if err != nil || u.Scheme != "https" {
		return
	}
	ctx, cancel := context.WithTimeout(ctx, 4*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, picture, nil) //nolint:gosec // https-only URL from the identity provider
	if err != nil {
		return
	}
	resp, err := http.DefaultClient.Do(req) //nolint:gosec // see above
	if err != nil {
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusOK {
		_ = siteconfig.SetAvatar(userID, resp.Body)
	}
}
