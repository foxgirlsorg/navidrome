package connect

import (
	"strconv"
	"time"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("Shared queue", func() {
	var h *Hub
	var phone, desktop, tablet *Conn
	var closePhone func()

	BeforeEach(func() {
		h = NewHub(20 * time.Millisecond)
		phone, closePhone, _ = h.Connect("1", "ana", "phone", "Phone", "phone", 2)
		desktop, _, _ = h.Connect("1", "ana", "desktop", "Desktop", "desktop", 2)
		tablet, _, _ = h.Connect("1", "ana", "tablet", "Tablet", "tablet", 1)
	})

	play := func(device, song string) {
		Expect(h.SetState("1", device, State{SongID: song, Entry: "k" + song, Playing: true})).To(Succeed())
	}
	pause := func(device, song string) {
		Expect(h.SetState("1", device, State{SongID: song, Entry: "k" + song})).To(Succeed())
	}
	active := func() *Active { return h.Snapshot("1", "ana", "tablet").Active }
	queue := func(version int64, songs ...string) Queue {
		q := Queue{Version: version}
		for i, id := range songs {
			q.Entries = append(q.Entries, QueueEntry{Key: "k" + id, ID: id, Order: float64(i)})
		}
		return q
	}
	songs := func() []string {
		_, q, err := h.SharedQueue("1")
		Expect(err).ToNot(HaveOccurred())
		ids := []string{}
		for _, e := range q.Entries {
			ids = append(ids, e.ID)
		}
		return ids
	}

	Describe("the main device", func() {
		It("is none until something plays", func() {
			pause("phone", "a")
			Expect(active()).To(BeNil())
		})

		It("stays the same while it is paused", func() {
			play("phone", "a")
			pause("phone", "a")
			Expect(active().DeviceID).To(Equal("phone"))
		})

		It("is the one started last, which stops the other", func() {
			play("phone", "a")
			before := active().Number
			pause("desktop", "b")
			play("desktop", "b")
			Expect(active().DeviceID).To(Equal("desktop"))
			Expect(active().Number).To(BeNumerically(">", before))
			Expect(phone.Commands).To(Receive(Equal(Command{Action: "pause"})))
			Expect(desktop.Commands).ToNot(Receive())
		})

		It("is the one that plays longer when both play as they connect, and then the other", func() {
			play("phone", "a")
			Expect(h.SetState("1", "desktop", State{SongID: "b", Playing: true, PlayingFor: 60000})).To(Succeed())
			Expect(phone.Commands).ToNot(Receive())
			Expect(active().DeviceID).To(Equal("desktop"))
			pause("desktop", "b")
			Expect(active().DeviceID).To(Equal("phone"))
		})

		It("does not stop another after a short stall", func() {
			play("phone", "a")
			play("desktop", "b")
			pause("desktop", "b")
			play("desktop", "b")
			Expect(phone.Commands).ToNot(Receive())
		})

		It("stays the same while it waits for a call to end", func() {
			play("phone", "a")
			Expect(h.SetState("1", "desktop", State{SongID: "b", Playing: true})).To(Succeed())
			Expect(h.SetState("1", "phone", State{SongID: "a", Held: true})).To(Succeed())
			Expect(active().DeviceID).To(Equal("phone"))
			play("phone", "a")
			Expect(desktop.Commands).ToNot(Receive())
		})

		It("is not one that only waits to start", func() {
			play("phone", "a")
			pause("desktop", "b")
			Expect(h.SetState("1", "desktop", State{SongID: "b", Held: true})).To(Succeed())
			Expect(active().DeviceID).To(Equal("phone"))
			Expect(phone.Commands).ToNot(Receive())
		})

		It("changes when a paused queue is handed over", func() {
			play("phone", "a")
			pause("phone", "a")
			handed := Command{Action: "transfer", Entries: queue(1, "z", "a").Entries, Entry: "ka"}
			Expect(h.Send("1", "desktop", handed)).To(Succeed())
			Expect(desktop.Commands).To(Receive(Equal(handed)))
			Expect(active().DeviceID).To(Equal("phone"), "until the desktop has it")
			pause("desktop", "a")
			Expect(active().DeviceID).To(Equal("desktop"))
		})

		It("is forgotten with its queue when it is gone", func() {
			play("phone", "a")
			Expect(h.SetQueue("1", "phone", queue(1, "a"))).To(Succeed())
			closePhone()
			Eventually(active).Should(BeNil())
			_, _, err := h.SharedQueue("1")
			Expect(err).To(MatchError(ErrNotFound))
		})
	})

	It("takes a queue from the main device only", func() {
		play("phone", "a")
		Expect(h.SetQueue("1", "desktop", queue(1, "b"))).To(MatchError(ErrStale))
		Expect(h.SetQueue("1", "phone", queue(1, "a"))).To(Succeed())
		Expect(songs()).To(Equal([]string{"a"}))
	})

	It("refuses two entries with one key", func() {
		play("phone", "a")
		Expect(h.SetQueue("1", "phone", queue(1, "a", "a"))).To(MatchError(ErrLimit))
	})

	Describe("edits", func() {
		BeforeEach(func() {
			play("phone", "a")
			Expect(h.SetQueue("1", "phone", queue(1, "a", "b", "c"))).To(Succeed())
		})

		It("are applied in order and passed on to devices that know them", func() {
			edit := QueueEdit{Base: 1, Version: 2, Splices: []Splice{
				{At: 1, Remove: 1},
				{At: 2, Insert: []QueueEntry{{Key: "x", ID: "d", Tag: "next"}}},
			}}
			Expect(h.EditQueue("1", "phone", edit)).To(Succeed())
			Expect(songs()).To(Equal([]string{"a", "c", "d"}))
			edit.Number = active().Number
			Expect(desktop.Edits).To(Receive(Equal(edit)))
			Expect(phone.Edits).ToNot(Receive())
			Expect(tablet.Edits).ToNot(Receive())
			Expect(active().QueueVersion).To(Equal(int64(2)))
		})

		It("are refused on another version or outside the queue, and leave it as it is", func() {
			Expect(h.EditQueue("1", "phone", QueueEdit{Base: 7, Version: 8})).To(MatchError(ErrStale))
			Expect(h.EditQueue("1", "phone", QueueEdit{Base: 1, Version: 2, Splices: []Splice{{At: 2, Remove: 5}}})).To(MatchError(ErrStale))
			Expect(songs()).To(Equal([]string{"a", "b", "c"}))
		})
	})

	It("refuses a command meant for an earlier main device", func() {
		play("phone", "a")
		seen := active().Number
		Expect(h.Send("1", "active", Command{Action: "next", Number: seen})).To(Succeed())
		Expect(phone.Commands).To(Receive(Equal(Command{Action: "next"})))
		pause("desktop", "b")
		play("desktop", "b")
		Expect(h.Send("1", "active", Command{Action: "next", Number: seen})).To(MatchError(ErrStale))
		Expect(desktop.Commands).ToNot(Receive())
	})

	It("shows older apps a part of the queue and understands their places in it", func() {
		ids := make([]string, 700)
		for i := range ids {
			ids[i] = strconv.Itoa(i)
		}
		play("phone", "200")
		Expect(h.SetQueue("1", "phone", queue(1, ids...))).To(Succeed())
		shown := func(device string) *State {
			for _, d := range h.Snapshot("1", "ana", device).Devices {
				if d.ID == "phone" {
					return d.State
				}
			}
			return nil
		}
		st := shown("tablet")
		Expect(st.Queue).To(HaveLen(500))
		Expect(st.Queue[st.Index]).To(Equal("200"))
		Expect(shown("desktop").Queue).To(BeEmpty())
		Expect(h.Send("1", "phone", Command{Action: "jump", Index: 60, SongID: st.Queue[60]})).To(Succeed())
		Expect(phone.Commands).To(Receive(Equal(Command{Action: "jump", Index: 210, SongID: "210", Entry: "k210"})))
	})
})
