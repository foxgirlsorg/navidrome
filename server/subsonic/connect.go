package subsonic

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/navidrome/navidrome/core/connect"
	"github.com/navidrome/navidrome/model/request"
	"github.com/navidrome/navidrome/server/subsonic/responses"
	"github.com/navidrome/navidrome/utils/req"
)

const connectKeepAlive = 15 * time.Second

// ConnectEvents streams the user's devices, session and commands for one device as server-sent events.
func (api *Router) ConnectEvents(w http.ResponseWriter, r *http.Request) (*responses.Subsonic, error) {
	p := req.Params(r)
	deviceID, err := p.String("deviceId")
	if err != nil {
		return nil, err
	}
	name := p.StringOr("name", "Unknown device")
	flusher, ok := w.(http.Flusher)
	if !ok {
		return nil, newError(responses.ErrorGeneric, "streaming unsupported")
	}
	user, _ := request.UserFrom(r.Context())
	hub := connect.GetHub()
	conn, done, err := hub.Connect(user.ID, user.UserName, deviceID, name, p.StringOr("kind", "web"))
	if err != nil {
		return nil, connectError(err)
	}
	defer done()

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("X-Accel-Buffering", "no")
	send := func(event string, data any) bool {
		b, err := json.Marshal(data)
		if err != nil {
			return false
		}
		if _, err = fmt.Fprintf(w, "event: %s\ndata: %s\n\n", event, b); err != nil {
			return false
		}
		flusher.Flush()
		return true
	}

	ticker := time.NewTicker(connectKeepAlive)
	defer ticker.Stop()
	for {
		var alive bool
		select {
		case <-r.Context().Done():
			return nil, nil
		case <-conn.Changed:
			alive = send("devices", hub.Snapshot(user.ID, user.UserName, deviceID))
		case cmd := <-conn.Commands:
			alive = send("command", cmd)
		case <-ticker.C:
			alive = send("ping", struct{}{})
		}
		if !alive {
			return nil, nil
		}
	}
}

// ConnectState records what one of the user's devices is playing.
func (api *Router) ConnectState(r *http.Request) (*responses.Subsonic, error) {
	p := req.Params(r)
	deviceID, err := p.String("deviceId")
	if err != nil {
		return nil, err
	}
	var st connect.State
	if err := json.Unmarshal([]byte(p.StringOr("state", "")), &st); err != nil {
		return nil, newError(responses.ErrorGeneric, "invalid state")
	}
	user, _ := request.UserFrom(r.Context())
	if err := connect.GetHub().SetState(user.ID, deviceID, st); err != nil {
		return nil, connectError(err)
	}
	return newResponse(), nil
}

// ConnectCommand controls another of the user's devices, or the session host when target is "session".
func (api *Router) ConnectCommand(r *http.Request) (*responses.Subsonic, error) {
	p := req.Params(r)
	target, err := p.String("target")
	if err != nil {
		return nil, err
	}
	var cmd connect.Command
	if err := json.Unmarshal([]byte(p.StringOr("command", "")), &cmd); err != nil {
		return nil, newError(responses.ErrorGeneric, "invalid command")
	}
	user, _ := request.UserFrom(r.Context())
	if target == "session" {
		err = connect.GetHub().SessionSend(user.ID, p.StringOr("deviceId", ""), cmd)
	} else {
		err = connect.GetHub().Send(user.ID, target, cmd)
	}
	if err != nil {
		return nil, connectError(err)
	}
	return newResponse(), nil
}

// ConnectSession creates, joins, leaves and manages listening sessions.
func (api *Router) ConnectSession(r *http.Request) (*responses.Subsonic, error) {
	p := req.Params(r)
	deviceID, err := p.String("deviceId")
	if err != nil {
		return nil, err
	}
	action, err := p.String("action")
	if err != nil {
		return nil, err
	}
	user, _ := request.UserFrom(r.Context())
	hub := connect.GetHub()
	switch action {
	case "create":
		_, err = hub.CreateSession(user.ID, deviceID)
	case "join":
		err = hub.Join(user.ID, deviceID, p.StringOr("code", ""))
	case "leave":
		hub.Leave(user.ID, deviceID)
	case "invite":
		err = hub.Invite(user.ID, deviceID, p.StringOr("username", ""))
	case "guestControl":
		err = hub.SetGuestControl(user.ID, deviceID, p.BoolOr("enabled", false))
	default:
		return nil, newError(responses.ErrorGeneric, "unknown action")
	}
	if err != nil {
		return nil, connectError(err)
	}
	return newResponse(), nil
}

func connectError(err error) error {
	switch {
	case errors.Is(err, connect.ErrNotFound):
		return newError(responses.ErrorDataNotFound, "not found")
	case errors.Is(err, connect.ErrForbidden):
		return newError(responses.ErrorAuthorizationFail, "not allowed")
	default:
		return newError(responses.ErrorGeneric, "%s", err.Error())
	}
}
