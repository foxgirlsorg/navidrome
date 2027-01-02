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
	// Smart tells whether smart shuffle is on. It is missing when the device does not offer it.
	Smart *bool `json:"smart,omitempty"`
	// Endless tells whether similar songs keep the queue going. It is missing when that cannot be changed.
	Endless *bool `json:"endless,omitempty"`
	// Jump is set by a device that takes the "jump" command; others need a transfer instead.
	Jump bool `json:"jump,omitempty"`
	// Edit is set by a device that takes the "add", "remove" and "move" commands.
	Edit bool `json:"edit,omitempty"`
	// Entry is the current place in the shared queue, whose index is then Index. Version 2 only.
	Entry string `json:"entry,omitempty"`
	// Held is set while the music waits, for data or for a call to end. That is no pause.
	Held bool `json:"held,omitempty"`
	// PlayingFor is how long ago the user started the music, in milliseconds.
	PlayingFor int64 `json:"playingFor,omitempty"`
}

type Command struct {
	Action   string  `json:"action"`
	Position float64 `json:"position,omitempty"`
	Volume   float64 `json:"volume,omitempty"`
	// Index is always sent: the web player does not read a missing one as the first song.
	Index int `json:"index"`
	// SongID lets a device find the song of a "jump", "remove" or "move" when its queue has changed since.
	SongID  string   `json:"songId,omitempty"`
	Queue   []string `json:"queue,omitempty"`
	Playing bool     `json:"playing,omitempty"`
	// Shuffle and Repeat are missing in a transfer from a device that does not tell them.
	Shuffle *bool  `json:"shuffle,omitempty"`
	Repeat  string `json:"repeat,omitempty"`
	Smart   *bool  `json:"smart,omitempty"`
	Endless *bool  `json:"endless,omitempty"`
	// Entries and Source hand a whole queue to a device of version 2, which starts at Entry.
	Entries []QueueEntry `json:"entries,omitempty"`
	Source  *Source      `json:"source,omitempty"`
	// To is where a "move" ends, counted without the moved song. A missing one is the first place.
	To int `json:"to,omitempty"`
	// Next puts the songs of an "add" after the current one instead of at the end.
	Next bool `json:"next,omitempty"`
	// Entry names a place in a shared queue exactly, unlike Index.
	Entry string `json:"entry,omitempty"`
	// Number is that of the main device the sender saw. The command fails if there is another one by now.
	Number int64 `json:"number,omitempty"`
	// By is the session member who sent the command, set by the server.
	By string `json:"by,omitempty"`
}

type Device struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Kind string `json:"kind"`
	// Protocol is the newest version that the device understands.
	Protocol int    `json:"protocol"`
	State    *State `json:"state,omitempty"`
	// Age of State in milliseconds, so clients need no synchronized clocks.
	Age int64 `json:"age"`
}

type Session struct {
	Code         string   `json:"code"`
	Host         string   `json:"host"`
	IsHost       bool     `json:"isHost"`
	GuestControl bool     `json:"guestControl"`
	GuestQueue   bool     `json:"guestQueue"`
	Members      []string `json:"members"`
	State        *State   `json:"state,omitempty"`
	Age          int64    `json:"age"`
	// DeviceID is the user's device that takes part, when it is not the one this is sent to.
	DeviceID string `json:"deviceId,omitempty"`
}

type Invite struct {
	Code string `json:"code"`
	Host string `json:"host"`
}

type Snapshot struct {
	Devices []Device `json:"devices"`
	Active  *Active  `json:"active,omitempty"`
	// Session is the one this device is in. AccountSession is one that only another of the user's devices is in.
	Session        *Session `json:"session,omitempty"`
	AccountSession *Session `json:"accountSession,omitempty"`
	Invites        []Invite `json:"invites,omitempty"`
}

// Conn is one open event stream.
type Conn struct {
	Changed  chan struct{}
	Commands chan Command
	Edits    chan QueueEdit
}

type key struct{ user, device string }

type device struct {
	name, kind, username string
	state                *State
	stateAt              time.Time
	conns                []*Conn
	expiry               *time.Timer
	// since is when it started to play. It is zero for one that is silent or was told to be.
	since, stopped time.Time
	// protocol is the newest version of the protocol that the device understands.
	protocol int
	// handed is the song of a paused queue on its way here, which makes the device the main one.
	handed string
}

type session struct {
	code         string
	host         key
	guestControl bool
	guestQueue   bool
	members      map[key]bool
	invited      map[string]bool
}

type Hub struct {
	mu       sync.Mutex
	grace    time.Duration
	devices  map[key]*device
	sessions map[string]*session
	accounts map[string]*account
	// number is the last one given to a main device.
	number int64
}

func NewHub(grace time.Duration) *Hub {
	return &Hub{grace: grace, devices: map[key]*device{}, sessions: map[string]*session{}, accounts: map[string]*account{}}
}

var GetHub = sync.OnceValue(func() *Hub { return NewHub(DefaultGrace) })

// Connect registers the device while the returned close function has not been called.
func (h *Hub) Connect(userID, username, deviceID, name, kind string, protocol int) (*Conn, func(), error) {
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
	d.name, d.kind, d.username, d.protocol = name, kind, username, protocol
	c := &Conn{Changed: make(chan struct{}, 1), Commands: make(chan Command, 16), Edits: make(chan QueueEdit, 16)}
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
		h.recount(k.user, left...)
		h.notify(k.user, left...)
	})
}

// notify wakes the user's devices and everyone in or invited to the sessions.
func (h *Hub) notify(userID string, sessions ...*session) {
	h.wake(func(k key, d *device) bool {
		return k.user == userID || slices.ContainsFunc(sessions, func(s *session) bool {
			return s.has(k.user) || s.invited[strings.ToLower(d.username)]
		})
	})
}

// notifyPlayback wakes everyone who is shown what the device plays.
func (h *Hub) notifyPlayback(k key) {
	s := h.hosted(k)
	h.wake(func(o key, _ *device) bool { return o.user == k.user || s != nil && s.has(o.user) })
}

// has tells whether one of the user's devices is in the session.
func (s *session) has(userID string) bool {
	for m := range s.members {
		if m.user == userID {
			return true
		}
	}
	return false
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
	me := key{userID, deviceID}
	protocol := 1
	if d := h.devices[me]; d != nil {
		protocol = d.protocol
	}
	res := Snapshot{Devices: []Device{}}
	for k, d := range h.devices {
		if k.user != userID {
			continue
		}
		state := d.state
		if protocol < 2 {
			state = h.windowed(k)
		}
		res.Devices = append(res.Devices, Device{ID: k.device, Name: d.name, Kind: d.kind, Protocol: d.protocol, State: state, Age: age(d)})
	}
	sort.Slice(res.Devices, func(i, j int) bool { return res.Devices[i].ID < res.Devices[j].ID })
	if a := h.accounts[userID]; a != nil {
		active := a.view()
		res.Active = &active
	}
	for _, s := range h.sessions {
		host := h.devices[s.host]
		if host == nil {
			continue
		}
		if s.members[me] {
			res.Session = h.view(s, me)
		} else if s.invited[strings.ToLower(username)] && !s.has(userID) {
			res.Invites = append(res.Invites, Invite{Code: s.code, Host: host.username})
		}
	}
	if res.Session == nil {
		if s, member := h.joined(userID); s != nil {
			res.AccountSession = h.view(s, member)
			res.AccountSession.DeviceID = member.device
		}
	}
	return res
}

// view is the session as its member sees it.
func (h *Hub) view(s *session, member key) *Session {
	host := h.devices[s.host]
	if host == nil {
		return &Session{Code: s.code}
	}
	res := &Session{
		Code: s.code, Host: host.username, IsHost: s.host == member,
		GuestControl: s.guestControl, GuestQueue: s.guestQueue,
		State: h.windowed(s.host), Age: age(host),
	}
	for m := range s.members {
		if d := h.devices[m]; d != nil && !slices.Contains(res.Members, d.username) {
			res.Members = append(res.Members, d.username)
		}
	}
	slices.Sort(res.Members)
	return res
}

// joined finds the session that one of the user's devices is in, one they host before others.
func (h *Hub) joined(userID string) (*session, key) {
	var found *session
	var member key
	for _, s := range h.sessions {
		for m := range s.members {
			if m.user != userID || h.devices[s.host] == nil {
				continue
			}
			hosts, hosted := s.host == m, found != nil && found.host == member
			better := found == nil || hosts && !hosted ||
				hosts == hosted && (s.code < found.code || s == found && m.device < member.device)
			if better {
				found, member = s, m
			}
		}
	}
	return found, member
}

// guestOf returns the session in which the device follows a host.
func (h *Hub) guestOf(k key) *session {
	for _, s := range h.sessions {
		if s.members[k] && s.host != k {
			return s
		}
	}
	return nil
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
	now := time.Now()
	started := d.sounds(st, now)
	d.state, d.stateAt = &st, now
	guest := h.guestOf(k) != nil
	if guest {
		d.since = time.Time{}
	} else if started {
		h.takeOver(k)
	}
	if st.SongID != "" && st.SongID == d.handed {
		d.handed = ""
		if !guest {
			h.activate(k)
		}
	}
	var left []*session
	// A session follows its host when they move playback to another of their devices.
	for _, s := range h.sessions {
		if guest || s.host.user != userID || s.host == k || !st.Playing {
			continue
		}
		if old := h.devices[s.host]; started || old == nil || !old.audible() {
			left = append(left, h.leave(k)...)
			delete(s.members, s.host)
			s.host = k
			s.members[k] = true
		}
	}
	h.recount(userID, left...)
	h.notify(userID, left...)
	h.notifyPlayback(k)
	return nil
}

// Send delivers a command to one of the same user's devices, or to the main one when target is "active".
func (h *Hub) Send(userID, target string, cmd Command) error {
	if !validEntries(cmd.Entries) {
		return ErrLimit
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	a := h.accounts[userID]
	if target == "active" {
		if a == nil {
			return ErrNotFound
		}
		target = a.active
	}
	if cmd.Number != 0 && (a == nil || a.number != cmd.Number || a.active != target) {
		// The sender's view is wrong, so send it the right one.
		h.notify(userID)
		return ErrStale
	}
	cmd.Number, cmd.By = 0, ""
	k := key{userID, target}
	if len(cmd.Queue) > h.longest(k) {
		return ErrLimit
	}
	if s := h.guestOf(k); s != nil && cmd.Action == "transfer" {
		if s.host.user != userID {
			return ErrForbidden
		}
		// It would go back to following the host instead of taking over from it.
		delete(s.members, k)
		h.notify(userID, s)
	}
	err := h.deliver(k, h.placed(k, cmd))
	if err == nil && cmd.Action == "transfer" {
		h.devices[k].handed = cmd.pausedSong()
	}
	return err
}

// pausedSong is the song that a transfer leaves paused, or empty if it is to play.
func (c Command) pausedSong() string {
	if c.Playing {
		return ""
	}
	if at := slices.IndexFunc(c.Entries, func(e QueueEntry) bool { return e.Key == c.Entry }); at >= 0 {
		return c.Entries[at].ID
	}
	if c.Index >= 0 && c.Index < len(c.Queue) {
		return c.Queue[c.Index]
	}
	return ""
}

// longest is how many songs the device takes at once.
func (h *Hub) longest(k key) int {
	if d := h.devices[k]; d != nil && d.protocol >= 2 {
		return maxShared
	}
	return maxQueue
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
	s := &session{code: newCode(), host: k, guestControl: true, guestQueue: true, members: map[key]bool{k: true}, invited: map[string]bool{}}
	h.sessions[s.code] = s
	h.recount(userID, left...)
	h.notify(userID, left...)
	return s.code, nil
}

// Join adds the device to a session. With move, it takes the place of the user's other devices there.
func (h *Hub) Join(userID, deviceID, code string, move bool) error {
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
	left := append(h.leave(k), s)
	s.members[k] = true
	if move {
		for m := range s.members {
			if m.user == userID && m != k && m != s.host {
				delete(s.members, m)
				// It would play on by itself otherwise.
				_ = h.deliver(m, Command{Action: "pause"})
			}
		}
	}
	h.recount(userID, left...)
	h.notify(userID, left...)
	return nil
}

// Leave takes the device out of its session, or else the user's device that is in one.
func (h *Hub) Leave(userID, deviceID string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	if h.memberOf(k) == nil {
		if s, member := h.joined(userID); s != nil {
			k = member
		}
	}
	left := h.leave(k)
	h.recount(userID, left...)
	h.notify(userID, left...)
}

// recount finds the main devices again, also of everyone in the sessions that changed.
func (h *Hub) recount(userID string, sessions ...*session) {
	users := map[string]bool{userID: true}
	for _, s := range sessions {
		for m := range s.members {
			users[m.user] = true
		}
	}
	for k, d := range h.devices {
		if users[k.user] && h.guestOf(k) != nil {
			d.since = time.Time{}
		}
	}
	for user := range users {
		h.elect(user)
	}
}

func (h *Hub) memberOf(k key) *session {
	for _, s := range h.sessions {
		if s.members[k] {
			return s
		}
	}
	return nil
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
			for m := range s.members {
				h.release(m)
			}
			continue
		}
		delete(s.members, k)
		h.release(k)
	}
	return left
}

// release counts a device that followed a host as a player of its own, since its song plays on.
func (h *Hub) release(k key) {
	if d := h.devices[k]; d != nil && d.audible() && d.since.IsZero() && h.guestOf(k) == nil {
		d.since = time.Now()
	}
}

func (h *Hub) hosted(k key) *session {
	for _, s := range h.sessions {
		if s.host == k {
			return s
		}
	}
	return nil
}

// managed returns the session that the user hosts, from any of their devices.
func (h *Hub) managed(k key) *session {
	if s := h.hosted(k); s != nil {
		return s
	}
	if s, member := h.joined(k.user); s != nil && s.host == member {
		return s
	}
	return nil
}

// Invite never reports whether the user exists.
func (h *Hub) Invite(userID, deviceID, username string) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	s := h.managed(key{userID, deviceID})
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
	return h.allow(userID, deviceID, func(s *session) { s.guestControl = on })
}

// SetGuestQueue decides whether guests may add, remove and move songs.
func (h *Hub) SetGuestQueue(userID, deviceID string, on bool) error {
	return h.allow(userID, deviceID, func(s *session) { s.guestQueue = on })
}

func (h *Hub) allow(userID, deviceID string, change func(*session)) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	s := h.managed(key{userID, deviceID})
	if s == nil {
		return ErrForbidden
	}
	change(s)
	h.notify(userID, s)
	return nil
}

var (
	guestActions = []string{"play", "pause", "next", "prev", "seek", "jump"}
	queueActions = []string{"add", "remove", "move"}
)

// SessionSend passes a command from a member, or from another device of theirs, to the host if the host allows it.
func (h *Hub) SessionSend(userID, deviceID string, cmd Command) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	me := key{userID, deviceID}
	s := h.memberOf(me)
	if s == nil {
		s, me = h.joined(userID)
	}
	if s == nil {
		return ErrNotFound
	}
	if len(cmd.Queue) > h.longest(s.host) {
		return ErrLimit
	}
	host, member := h.devices[s.host], h.devices[me]
	if host == nil || member == nil {
		return ErrNotFound
	}
	edits := slices.Contains(queueActions, cmd.Action)
	if !edits && !slices.Contains(guestActions, cmd.Action) {
		return ErrForbidden
	}
	allowed := s.guestControl
	if edits {
		allowed = s.guestQueue
	}
	if !allowed && s.host.user != userID {
		return ErrForbidden
	}
	// A host with an older app would ignore these without a word.
	if edits && (host.state == nil || !host.state.Edit) || cmd.Action == "jump" && (host.state == nil || !host.state.Jump) {
		return ErrNotFound
	}
	res := Command{Action: cmd.Action, Position: cmd.Position, Index: cmd.Index, SongID: cmd.SongID, To: cmd.To, Next: cmd.Next}
	if edits {
		res.By = member.username
	}
	if cmd.Action == "add" {
		if len(cmd.Queue) == 0 {
			return ErrNotFound
		}
		res.Queue = cmd.Queue
	}
	return h.deliver(s.host, h.placed(s.host, res))
}
