// Package connect tracks each user's players, relays commands between them and runs listening sessions.
package connect

import (
	"crypto/rand"
	"errors"
	"slices"
	"sort"
	"strings"
	"sync"
	"time"
)

const (
	// DefaultGrace keeps a device listed while its event stream reconnects.
	DefaultGrace = 10 * time.Second
	maxDevices   = 20
	maxQueue     = 1000
)

var (
	ErrNotFound  = errors.New("not found")
	ErrForbidden = errors.New("not allowed")
	ErrLimit     = errors.New("too many")
)

type State struct {
	SongID   string   `json:"songId,omitempty"`
	Title    string   `json:"title,omitempty"`
	Artist   string   `json:"artist,omitempty"`
	CoverArt string   `json:"coverArt,omitempty"`
	Duration float64  `json:"duration"`
	Position float64  `json:"position"`
	Volume   float64  `json:"volume"`
	Playing  bool     `json:"playing"`
	Blocked  bool     `json:"blocked,omitempty"`
	Queue    []string `json:"queue,omitempty"`
	Index    int      `json:"index"`
	// Shuffle and Repeat are missing when the device cannot be told to change them.
	Shuffle *bool  `json:"shuffle,omitempty"`
	Repeat  string `json:"repeat,omitempty"`
	// Jump is set by a device that takes the "jump" command; others need a transfer instead.
	Jump bool `json:"jump,omitempty"`
}

type Command struct {
	Action   string  `json:"action"`
	Position float64 `json:"position,omitempty"`
	Volume   float64 `json:"volume,omitempty"`
	// Index is always sent: the web player does not read a missing one as the first song.
	Index int `json:"index"`
	// SongID lets a device find the song of a "jump" when its queue has changed since.
	SongID  string   `json:"songId,omitempty"`
	Queue   []string `json:"queue,omitempty"`
	Playing bool     `json:"playing,omitempty"`
	// Shuffle and Repeat are missing in a transfer from a device that does not tell them.
	Shuffle *bool  `json:"shuffle,omitempty"`
	Repeat  string `json:"repeat,omitempty"`
}

type Device struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Kind  string `json:"kind"`
	State *State `json:"state,omitempty"`
	// Age of State in milliseconds, so clients need no synchronized clocks.
	Age int64 `json:"age"`
}

type Session struct {
	Code         string   `json:"code"`
	Host         string   `json:"host"`
	IsHost       bool     `json:"isHost"`
	GuestControl bool     `json:"guestControl"`
	Members      []string `json:"members"`
	State        *State   `json:"state,omitempty"`
	Age          int64    `json:"age"`
}

type Invite struct {
	Code string `json:"code"`
	Host string `json:"host"`
}

type Snapshot struct {
	Devices []Device `json:"devices"`
	Session *Session `json:"session,omitempty"`
	Invites []Invite `json:"invites,omitempty"`
}

// Conn is one open event stream.
type Conn struct {
	Changed  chan struct{}
	Commands chan Command
}

type key struct{ user, device string }

type device struct {
	name, kind, username string
	state                *State
	stateAt              time.Time
	conns                []*Conn
	expiry               *time.Timer
}

type session struct {
	code         string
	host         key
	guestControl bool
	members      map[key]bool
	invited      map[string]bool
}

type Hub struct {
	mu       sync.Mutex
	grace    time.Duration
	devices  map[key]*device
	sessions map[string]*session
}

func NewHub(grace time.Duration) *Hub {
	return &Hub{grace: grace, devices: map[key]*device{}, sessions: map[string]*session{}}
}

var GetHub = sync.OnceValue(func() *Hub { return NewHub(DefaultGrace) })

// Connect registers the device while the returned close function has not been called.
func (h *Hub) Connect(userID, username, deviceID, name, kind string) (*Conn, func(), error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	d := h.devices[k]
	if d == nil {
		count := 0
		for other := range h.devices {
			if other.user == userID {
				count++
			}
		}
		if count >= maxDevices {
			return nil, nil, ErrLimit
		}
		d = &device{}
		h.devices[k] = d
	}
	if d.expiry != nil {
		d.expiry.Stop()
		d.expiry = nil
	}
	d.name, d.kind, d.username = name, kind, username
	c := &Conn{Changed: make(chan struct{}, 1), Commands: make(chan Command, 16)}
	d.conns = append(d.conns, c)
	h.notify(userID)
	return c, func() { h.disconnect(k, c) }, nil
}

func (h *Hub) disconnect(k key, c *Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()
	d := h.devices[k]
	if d == nil {
		return
	}
	d.conns = slices.DeleteFunc(d.conns, func(o *Conn) bool { return o == c })
	if len(d.conns) > 0 {
		return
	}
	d.expiry = time.AfterFunc(h.grace, func() {
		h.mu.Lock()
		defer h.mu.Unlock()
		if h.devices[k] != d || len(d.conns) > 0 {
			return
		}
		left := h.leave(k)
		delete(h.devices, k)
		h.notify(k.user, left...)
	})
}

// notify wakes the user's devices and everyone in or invited to the sessions.
func (h *Hub) notify(userID string, sessions ...*session) {
	h.wake(func(k key, d *device) bool {
		return k.user == userID || slices.ContainsFunc(sessions, func(s *session) bool {
			return s.members[k] || s.invited[strings.ToLower(d.username)]
		})
	})
}

// wake tells the matching devices' streams to send a new snapshot.
func (h *Hub) wake(concerned func(key, *device) bool) {
	for k, d := range h.devices {
		if !concerned(k, d) {
			continue
		}
		for _, c := range d.conns {
			select {
			case c.Changed <- struct{}{}:
			default:
			}
		}
	}
}

func age(d *device) int64 {
	if d.state == nil {
		return 0
	}
	return time.Since(d.stateAt).Milliseconds()
}

func (h *Hub) Snapshot(userID, username, deviceID string) Snapshot {
	h.mu.Lock()
	defer h.mu.Unlock()
	res := Snapshot{Devices: []Device{}}
	for k, d := range h.devices {
		if k.user == userID {
			res.Devices = append(res.Devices, Device{ID: k.device, Name: d.name, Kind: d.kind, State: d.state, Age: age(d)})
		}
	}
	sort.Slice(res.Devices, func(i, j int) bool { return res.Devices[i].ID < res.Devices[j].ID })
	me := key{userID, deviceID}
	for _, s := range h.sessions {
		host := h.devices[s.host]
		if host == nil {
			continue
		}
		if !s.members[me] {
			if s.invited[strings.ToLower(username)] {
				res.Invites = append(res.Invites, Invite{Code: s.code, Host: host.username})
			}
			continue
		}
		view := &Session{
			Code: s.code, Host: host.username, IsHost: s.host == me,
			GuestControl: s.guestControl, Age: age(host),
		}
		if host.state != nil {
			// Guests follow the current song; the rest of the host's queue stays private.
			st := *host.state
			st.Queue = nil
			view.State = &st
		}
		for m := range s.members {
			if d := h.devices[m]; d != nil && !slices.Contains(view.Members, d.username) {
				view.Members = append(view.Members, d.username)
			}
		}
		slices.Sort(view.Members)
		res.Session = view
	}
	return res
}

func (h *Hub) SetState(userID, deviceID string, st State) error {
	if len(st.Queue) > maxQueue {
		return ErrLimit
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	d := h.devices[k]
	if d == nil {
		return ErrNotFound
	}
	d.state, d.stateAt = &st, time.Now()
	var left []*session
	// A session follows its host when they move playback to another of their devices.
	for _, s := range h.sessions {
		if s.host.user != userID || s.host == k || !st.Playing {
			continue
		}
		if old := h.devices[s.host]; old == nil || old.state == nil || !old.state.Playing {
			left = append(left, h.leave(k)...)
			delete(s.members, s.host)
			s.host = k
			s.members[k] = true
		}
	}
	h.notify(userID, left...)
	if s := h.hosted(k); s != nil {
		h.wake(func(o key, _ *device) bool { return o.user != userID && s.members[o] })
	}
	return nil
}

// Send delivers a command to one of the same user's devices.
func (h *Hub) Send(userID, target string, cmd Command) error {
	if len(cmd.Queue) > maxQueue {
		return ErrLimit
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	return h.deliver(key{userID, target}, cmd)
}

func (h *Hub) deliver(k key, cmd Command) error {
	d := h.devices[k]
	if d == nil || len(d.conns) == 0 {
		return ErrNotFound
	}
	select {
	case d.conns[len(d.conns)-1].Commands <- cmd:
		return nil
	default:
		return ErrLimit
	}
}

func newCode() string {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 8)
	_, _ = rand.Read(b)
	for i, v := range b {
		b[i] = alphabet[int(v)%len(alphabet)]
	}
	return string(b)
}

func (h *Hub) CreateSession(userID, deviceID string) (string, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	if h.devices[k] == nil {
		return "", ErrNotFound
	}
	left := h.leave(k)
	s := &session{code: newCode(), host: k, guestControl: true, members: map[key]bool{k: true}, invited: map[string]bool{}}
	h.sessions[s.code] = s
	h.notify(userID, left...)
	return s.code, nil
}

func (h *Hub) Join(userID, deviceID, code string) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	s := h.sessions[strings.ToUpper(strings.TrimSpace(code))]
	if s == nil || h.devices[k] == nil {
		return ErrNotFound
	}
	if s.members[k] {
		return nil
	}
	left := h.leave(k)
	s.members[k] = true
	h.notify(userID, append(left, s)...)
	return nil
}

func (h *Hub) Leave(userID, deviceID string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.notify(userID, h.leave(key{userID, deviceID})...)
}

// leave ends the session when the host leaves it, and returns the sessions that changed.
func (h *Hub) leave(k key) []*session {
	var left []*session
	for code, s := range h.sessions {
		if !s.members[k] {
			continue
		}
		left = append(left, s)
		if s.host == k {
			delete(h.sessions, code)
			continue
		}
		delete(s.members, k)
	}
	return left
}

func (h *Hub) hosted(k key) *session {
	for _, s := range h.sessions {
		if s.host == k {
			return s
		}
	}
	return nil
}

// Invite never reports whether the user exists.
func (h *Hub) Invite(userID, deviceID, username string) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	s := h.hosted(key{userID, deviceID})
	if s == nil {
		return ErrForbidden
	}
	if len(s.invited) >= maxDevices {
		return ErrLimit
	}
	s.invited[strings.ToLower(strings.TrimSpace(username))] = true
	h.notify(userID, s)
	return nil
}

func (h *Hub) SetGuestControl(userID, deviceID string, on bool) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	s := h.hosted(key{userID, deviceID})
	if s == nil {
		return ErrForbidden
	}
	s.guestControl = on
	h.notify(userID, s)
	return nil
}

var guestActions = []string{"play", "pause", "next", "prev", "seek"}

// SessionSend passes a guest's command to the host, if the host allows it.
func (h *Hub) SessionSend(userID, deviceID string, cmd Command) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	me := key{userID, deviceID}
	for _, s := range h.sessions {
		if s.members[me] {
			if !s.guestControl || !slices.Contains(guestActions, cmd.Action) {
				return ErrForbidden
			}
			return h.deliver(s.host, Command{Action: cmd.Action, Position: cmd.Position})
		}
	}
	return ErrNotFound
}
