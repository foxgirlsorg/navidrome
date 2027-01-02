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
	conn, done, err := hub.Connect(user.ID, user.UserName, deviceID, name, p.StringOr("kind", "web"), p.IntOr("protocol", 1))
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
			// Edits go first, or the snapshot would name a queue that the device does not have yet.
			alive = sendEdits(conn, send) && send("devices", hub.Snapshot(user.ID, user.UserName, deviceID))
		case edit := <-conn.Edits:
			alive = send("queue", edit)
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

func sendEdits(conn *connect.Conn, send func(string, any) bool) bool {
	for {
		select {
		case edit := <-conn.Edits:
			if !send("queue", edit) {
				return false
			}
		default:
			return true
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

// ConnectCommand controls another of the user's devices, the main one when target is "active", or the session host when it is "session".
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
		err = hub.Join(user.ID, deviceID, p.StringOr("code", ""), p.BoolOr("move", false))
	case "leave":
		hub.Leave(user.ID, deviceID)
	case "invite":
		err = hub.Invite(user.ID, deviceID, p.StringOr("username", ""))
	case "guestControl":
		err = hub.SetGuestControl(user.ID, deviceID, p.BoolOr("enabled", false))
	case "guestQueue":
		err = hub.SetGuestQueue(user.ID, deviceID, p.BoolOr("enabled", false))
	default:
		return nil, newError(responses.ErrorGeneric, "unknown action")
	}
	if err != nil {
		return nil, connectError(err)
	}
	return newResponse(), nil
}

// ConnectQueue returns the shared queue. The main device sends it here, whole as "queue" or changed as "edit".
func (api *Router) ConnectQueue(r *http.Request) (*responses.Subsonic, error) {
	p := req.Params(r)
	user, _ := request.UserFrom(r.Context())
	hub := connect.GetHub()
	queue, edit := p.StringOr("queue", ""), p.StringOr("edit", "")
	if queue != "" || edit != "" {
		deviceID, err := p.String("deviceId")
		if err != nil {
			return nil, err
		}
		if queue != "" {
			var q connect.Queue
			if err := json.Unmarshal([]byte(queue), &q); err != nil {
				return nil, newError(responses.ErrorGeneric, "invalid queue")
			}
			err = hub.SetQueue(user.ID, deviceID, q)
		} else {
			var e connect.QueueEdit
			if err := json.Unmarshal([]byte(edit), &e); err != nil {
				return nil, newError(responses.ErrorGeneric, "invalid edit")
			}
			err = hub.EditQueue(user.ID, deviceID, e)
		}
		if err != nil {
			return nil, connectError(err)
		}
		return newResponse(), nil
	}
	active, q, err := hub.SharedQueue(user.ID)
	if err != nil {
		return nil, connectError(err)
	}
	res := &responses.ConnectQueue{DeviceId: active.DeviceID, Number: active.Number}
	if q != nil {
		res.Version = q.Version
		if q.Source != nil {
			res.Source = &responses.ConnectSource{Type: q.Source.Type, Id: q.Source.ID, Name: q.Source.Name}
		}
		res.Entries = make([]responses.ConnectEntry, len(q.Entries))
		for i, e := range q.Entries {
			res.Entries[i] = responses.ConnectEntry{Key: e.Key, Id: e.ID, Order: e.Order, Tag: e.Tag}
		}
	}
	response := newResponse()
	response.ConnectQueue = res
	return response, nil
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
