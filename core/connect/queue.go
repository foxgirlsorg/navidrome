package connect

import (
	"errors"
	"slices"
	"time"
)

const (
	// maxShared is the longest shared queue; maxQueue is the longest one version 1 carries.
	maxShared = 10000
	// windowSize is the part of a shared queue that version 1 and session members are shown, with windowPast songs before the current one.
	windowSize = 500
	windowPast = 50
	// resumeGap tells a player that stalled for a moment from one that was started again.
	resumeGap = 3 * time.Second
)

// ErrStale means that the sender acted on an older queue or an older main device.
var ErrStale = errors.New("out of date")

// QueueEntry is one place in a shared queue. The same song can be in several.
type QueueEntry struct {
	Key string `json:"key"`
	ID  string `json:"id"`
	// Order is the place before shuffling, for the device that turns shuffle off.
	Order float64 `json:"order"`
	// Tag is "next", "queue", "smart", "endless" or empty. Only the apps give it a meaning.
	Tag string `json:"tag,omitempty"`
}

// Source is the album or playlist that a queue came from.
type Source struct {
	Type string `json:"type"`
	ID   string `json:"id"`
	Name string `json:"name,omitempty"`
}

// Queue is the main device's queue. Entries are never changed in place, so a copy can be read unlocked.
type Queue struct {
	Version int64        `json:"version"`
	Source  *Source      `json:"source,omitempty"`
	Entries []QueueEntry `json:"entries"`
}

// Splice removes entries at a place and puts others there.
type Splice struct {
	At     int          `json:"at"`
	Remove int          `json:"remove,omitempty"`
	Insert []QueueEntry `json:"insert,omitempty"`
}

// QueueEdit turns the queue of version Base into the one of Version, one splice after another.
type QueueEdit struct {
	// Number is the main device's, set by the server.
	Number  int64    `json:"number"`
	Base    int64    `json:"base"`
	Version int64    `json:"version"`
	Splices []Splice `json:"splices"`
}

// Active names the one device that the user's other devices show and control.
type Active struct {
	DeviceID string `json:"deviceId"`
	// Number grows whenever another device becomes the main one. Commands carry it back.
	Number       int64 `json:"number"`
	QueueVersion int64 `json:"queueVersion,omitempty"`
}

type account struct {
	active string
	number int64
	queue  *Queue
}

func validEntries(entries []QueueEntry) bool {
	if len(entries) > maxShared {
		return false
	}
	keys := make(map[string]struct{}, len(entries))
	for _, e := range entries {
		if e.Key == "" || e.ID == "" {
			return false
		}
		keys[e.Key] = struct{}{}
	}
	return len(keys) == len(entries)
}

// owned returns the account when the device is its main one.
func (h *Hub) owned(k key) *account {
	if a := h.accounts[k.user]; a != nil && a.active == k.device {
		return a
	}
	return nil
}

// SetQueue replaces the shared queue, which only the main device may do.
func (h *Hub) SetQueue(userID, deviceID string, q Queue) error {
	if !validEntries(q.Entries) {
		return ErrLimit
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	a := h.owned(k)
	if a == nil {
		return ErrStale
	}
	a.queue = &q
	h.notifyPlayback(k)
	return nil
}

// EditQueue applies an edit by the main device and passes it on. After ErrStale the device sends its whole queue.
func (h *Hub) EditQueue(userID, deviceID string, edit QueueEdit) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	k := key{userID, deviceID}
	a := h.owned(k)
	if a == nil || a.queue == nil || a.queue.Version != edit.Base || edit.Version <= edit.Base {
		return ErrStale
	}
	entries := slices.Clone(a.queue.Entries)
	for _, s := range edit.Splices {
		if s.At < 0 || s.At > len(entries) || s.Remove < 0 || s.Remove > len(entries)-s.At {
			return ErrStale
		}
		entries = slices.Replace(entries, s.At, s.At+s.Remove, s.Insert...)
	}
	if !validEntries(entries) {
		return ErrLimit
	}
	a.queue = &Queue{Version: edit.Version, Source: a.queue.Source, Entries: entries}
	edit.Number = a.number
	for other, d := range h.devices {
		if other.user != userID || other == k || d.protocol < 2 {
			continue
		}
		for _, c := range d.conns {
			// A device that misses an edit sees it by the version and loads the queue again.
			select {
			case c.Edits <- edit:
			default:
			}
		}
	}
	h.notifyPlayback(k)
	return nil
}

// SharedQueue returns the main device and its queue, which is nil until it was sent.
func (h *Hub) SharedQueue(userID string) (Active, *Queue, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	a := h.accounts[userID]
	if a == nil {
		return Active{}, nil, ErrNotFound
	}
	return a.view(), a.queue, nil
}

func (a *account) view() Active {
	res := Active{DeviceID: a.active, Number: a.number}
	if a.queue != nil {
		res.QueueVersion = a.queue.Version
	}
	return res
}

func (d *device) audible() bool {
	return d.state != nil && d.state.SongID != "" && (d.state.Playing || d.state.Held && !d.since.IsZero())
}

// sounds records what a new state means for who plays, and reports whether the user started the device.
func (d *device) sounds(st State, now time.Time) bool {
	before, known := d.audible(), d.state != nil
	// Waiting goes on with the music, but does not start it.
	after := st.SongID != "" && (st.Playing || st.Held && before)
	switch {
	case after && !known:
		// It was playing already when it connected, which stops nobody.
		d.since = now.Add(-time.Duration(max(0, st.PlayingFor)) * time.Millisecond)
	case after && !before:
		d.since = now
		return now.Sub(d.stopped) > resumeGap
	case !after:
		if before {
			d.stopped = now
		}
		d.since = time.Time{}
	}
	return false
}

// takeOver makes the device the main one and stops the user's others. Session guests follow their host instead.
func (h *Hub) takeOver(k key) {
	for other, d := range h.devices {
		if other.user != k.user || other == k || h.guestOf(other) != nil || d.since.IsZero() {
			continue
		}
		d.since = time.Time{}
		_ = h.deliver(other, Command{Action: "pause"})
	}
	h.activate(k)
}

func (h *Hub) activate(k key) {
	if h.owned(k) != nil {
		return
	}
	// Starting from the clock keeps numbers apart across restarts.
	h.number = max(h.number+1, time.Now().UnixMilli())
	h.accounts[k.user] = &account{active: k.device, number: h.number}
}

// elect makes the device that has been playing longest the main one. A paused one stays until another plays.
func (h *Hub) elect(userID string) {
	var best key
	var since time.Time
	for k, d := range h.devices {
		if k.user != userID || d.since.IsZero() || h.guestOf(k) != nil {
			continue
		}
		if since.IsZero() || d.since.Before(since) || d.since.Equal(since) && k.device < best.device {
			best, since = k, d.since
		}
	}
	if !since.IsZero() {
		h.activate(best)
		return
	}
	a := h.accounts[userID]
	if a == nil {
		return
	}
	k := key{userID, a.active}
	d := h.devices[k]
	if d == nil || d.state == nil || d.state.SongID == "" || h.guestOf(k) != nil {
		delete(h.accounts, userID)
	}
}

// shared returns the whole queue of a device that keeps it here instead of in its state, and its current place.
func (h *Hub) shared(k key) ([]QueueEntry, int) {
	d, a := h.devices[k], h.owned(k)
	if d == nil || d.state == nil || a == nil || a.queue == nil || len(d.state.Queue) > 0 {
		return nil, 0
	}
	entries := a.queue.Entries
	at := slices.IndexFunc(entries, func(e QueueEntry) bool { return e.Key == d.state.Entry })
	if at < 0 || entries[at].ID != d.state.SongID {
		// The state and the queue arrive apart, so one can be ahead for a moment.
		return nil, 0
	}
	return entries, at
}

func windowStart(size, at int) int {
	return max(0, min(at-windowPast, size-windowSize))
}

// windowed is the device's state with the queue as version 1 tells it: some ids around the current song.
func (h *Hub) windowed(k key) *State {
	d := h.devices[k]
	if d == nil || d.state == nil {
		return nil
	}
	entries, at := h.shared(k)
	if entries == nil {
		return d.state
	}
	st := *d.state
	from := windowStart(len(entries), at)
	part := entries[from:min(len(entries), from+windowSize)]
	st.Queue = make([]string, len(part))
	for i, e := range part {
		st.Queue[i] = e.ID
	}
	st.Index = at - from
	return &st
}

// placed turns a place in the part of the queue that was shown into one in the whole queue.
func (h *Hub) placed(k key, cmd Command) Command {
	if cmd.Entry != "" || !slices.Contains([]string{"jump", "remove", "move"}, cmd.Action) {
		return cmd
	}
	entries, at := h.shared(k)
	if entries == nil {
		return cmd
	}
	from := windowStart(len(entries), at)
	cmd.Index += from
	if cmd.Action == "move" {
		cmd.To += from
	}
	best := -1
	for i, e := range entries {
		if e.ID == cmd.SongID && (best < 0 || distance(i, cmd.Index) < distance(best, cmd.Index)) {
			best = i
		}
	}
	if best >= 0 {
		cmd.Entry = entries[best].Key
	}
	return cmd
}

func distance(a, b int) int { return max(a-b, b-a) }
