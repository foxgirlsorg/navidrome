package connect

import (
	"encoding/json"
	"time"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("Hub", func() {
	var h *Hub
	var phone, desktop, other *Conn
	var closePhone, closeDesktop func()

	BeforeEach(func() {
		h = NewHub(20 * time.Millisecond)
		phone, closePhone, _ = h.Connect("1", "ana", "phone", "Phone", "phone", 1)
		desktop, closeDesktop, _ = h.Connect("1", "ana", "desktop", "Desktop", "web", 1)
		other, _, _ = h.Connect("2", "ben", "laptop", "Laptop", "web", 1)
	})

	It("lists only the user's own devices", func() {
		ids := []string{}
		for _, d := range h.Snapshot("1", "ana", "phone").Devices {
			ids = append(ids, d.ID)
		}
		Expect(ids).To(Equal([]string{"desktop", "phone"}))
	})

	It("delivers a command to the target only", func() {
		Expect(h.Send("1", "desktop", Command{Action: "pause"})).To(Succeed())
		Expect(desktop.Commands).To(Receive(Equal(Command{Action: "pause"})))
		Expect(phone.Commands).ToNot(Receive())
	})

	It("refuses to command another user's device", func() {
		Expect(h.Send("1", "laptop", Command{Action: "pause"})).To(MatchError(ErrNotFound))
		Expect(other.Commands).ToNot(Receive())
	})

	// Clients send and read commands as JSON, so a field the relay drops never arrives.
	relayed := func(sent string) string {
		var cmd Command
		Expect(json.Unmarshal([]byte(sent), &cmd)).To(Succeed())
		Expect(h.Send("1", "desktop", cmd)).To(Succeed())
		var got Command
		Expect(desktop.Commands).To(Receive(&got))
		b, err := json.Marshal(got)
		Expect(err).ToNot(HaveOccurred())
		return string(b)
	}

	It("relays a jump with its song, also to the first one", func() {
		jump := `{"action":"jump","index":0,"songId":"s1"}`
		Expect(relayed(jump)).To(MatchJSON(jump))
	})

	It("relays shuffle being off in a transfer", func() {
		transfer := `{"action":"transfer","index":1,"queue":["s1","s2"],"shuffle":false,"repeat":"all"}`
		Expect(relayed(transfer)).To(MatchJSON(transfer))
	})

	It("relays smart shuffle and the endless queue being off", func() {
		smart := `{"action":"shuffle","index":0,"shuffle":true,"smart":false}`
		Expect(relayed(smart)).To(MatchJSON(smart))
		endless := `{"action":"endless","index":0,"endless":false}`
		Expect(relayed(endless)).To(MatchJSON(endless))
	})

	It("leaves shuffle out of a transfer that does not tell it", func() {
		transfer := `{"action":"transfer","index":1,"queue":["s1","s2"]}`
		Expect(relayed(transfer)).To(MatchJSON(transfer))
	})

	It("wakes only the devices of the user whose playback changed", func() {
		drain(phone, desktop, other)
		Expect(h.SetState("1", "phone", State{SongID: "s1", Playing: true})).To(Succeed())
		Expect(phone.Changed).To(Receive())
		Expect(desktop.Changed).To(Receive())
		Expect(other.Changed).ToNot(Receive())
	})

	It("removes a device after the grace period, not before", func() {
		closePhone()
		Expect(h.Snapshot("1", "ana", "desktop").Devices).To(HaveLen(2))
		Eventually(func() []Device { return h.Snapshot("1", "ana", "desktop").Devices }).Should(HaveLen(1))
	})

	Describe("sessions", func() {
		var code string
		BeforeEach(func() {
			var err error
			code, err = h.CreateSession("1", "phone")
			Expect(err).ToNot(HaveOccurred())
			Expect(h.SetState("1", "phone", State{SongID: "s1", Playing: true})).To(Succeed())
		})

		It("shows the host's playback to members only", func() {
			Expect(h.Snapshot("2", "ben", "laptop").Session).To(BeNil())
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			s := h.Snapshot("2", "ben", "laptop").Session
			Expect(s.State.SongID).To(Equal("s1"))
			Expect(s.Members).To(Equal([]string{"ana", "ben"}))
		})

		It("shows an invitation to the invited user", func() {
			Expect(h.Invite("1", "phone", "Ben")).To(Succeed())
			Expect(h.Snapshot("2", "ben", "laptop").Invites).To(Equal([]Invite{{Code: code, Host: "ana"}}))
		})

		It("wakes the invited user", func() {
			drain(other)
			Expect(h.Invite("1", "phone", "Ben")).To(Succeed())
			Expect(other.Changed).To(Receive())
		})

		It("wakes guests when the host's playback changes", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			drain(other)
			Expect(h.SetState("1", "phone", State{SongID: "s2", Playing: true})).To(Succeed())
			Expect(other.Changed).To(Receive())
		})

		It("wakes the host when a guest joins and leaves", func() {
			drain(phone)
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			Expect(phone.Changed).To(Receive())
			h.Leave("2", "laptop")
			Expect(phone.Changed).To(Receive())
		})

		It("wakes guests when the host ends the session", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			drain(other)
			h.Leave("1", "phone")
			Expect(other.Changed).To(Receive())
		})

		It("wakes guests when the host is gone", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			drain(other)
			closePhone()
			Eventually(other.Changed).Should(Receive())
		})

		It("lets only the host invite", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			Expect(h.Invite("2", "laptop", "cleo")).To(MatchError(ErrForbidden))
		})

		It("relays guest controls to the host only while allowed", func() {
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(MatchError(ErrNotFound))
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(Succeed())
			Expect(phone.Commands).To(Receive(Equal(Command{Action: "next"})))
			Expect(h.SessionSend("2", "laptop", Command{Action: "volume"})).To(MatchError(ErrForbidden))
			Expect(h.SetGuestControl("1", "phone", false)).To(Succeed())
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(MatchError(ErrForbidden))
		})

		It("shows members the host's queue around the song", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			Expect(h.SetState("1", "phone", State{SongID: "s2", Playing: true, Queue: []string{"s1", "s2"}, Index: 1})).To(Succeed())
			s := h.Snapshot("2", "ben", "laptop").Session
			Expect(s.State.Queue).To(Equal([]string{"s1", "s2"}))
			Expect(s.State.Index).To(Equal(1))
		})

		It("relays guests' queue changes only while the host allows them", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			add := Command{Action: "add", Queue: []string{"s9"}, Next: true}
			Expect(h.SessionSend("2", "laptop", add)).To(MatchError(ErrNotFound), "the host's app takes no changes")
			Expect(h.SetState("1", "phone", State{SongID: "s1", Playing: true, Edit: true})).To(Succeed())
			Expect(h.SessionSend("2", "laptop", add)).To(Succeed())
			Expect(phone.Commands).To(Receive(Equal(Command{Action: "add", Queue: []string{"s9"}, Next: true, By: "ben"})))
			Expect(h.SetGuestQueue("1", "phone", false)).To(Succeed())
			Expect(h.SessionSend("2", "laptop", add)).To(MatchError(ErrForbidden))
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(Succeed(), "playback has a switch of its own")
		})

		It("lets no guest change what guests may do", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			Expect(h.SetGuestQueue("2", "laptop", false)).To(MatchError(ErrForbidden))
		})

		It("shows the session to the user's other devices, apart from one of their own", func() {
			s := h.Snapshot("1", "ana", "desktop")
			Expect(s.Session).To(BeNil(), "an older app would start to follow it")
			Expect(s.AccountSession.Code).To(Equal(code))
			Expect(s.AccountSession.DeviceID).To(Equal("phone"))
			Expect(s.AccountSession.IsHost).To(BeTrue())
			Expect(h.Snapshot("2", "ben", "laptop").AccountSession).To(BeNil())
		})

		It("lets the host manage the session from another device", func() {
			Expect(h.SetGuestControl("1", "desktop", false)).To(Succeed())
			Expect(h.Snapshot("1", "ana", "phone").Session.GuestControl).To(BeFalse())
			h.Leave("1", "desktop")
			Expect(h.Snapshot("1", "ana", "phone").Session).To(BeNil())
		})

		It("wakes and obeys a guest's other device", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			tablet, _, _ := h.Connect("2", "ben", "tablet", "Tablet", "tablet", 1)
			drain(tablet)
			Expect(h.SetState("1", "phone", State{SongID: "s2", Playing: true})).To(Succeed())
			Expect(tablet.Changed).To(Receive())
			Expect(h.SessionSend("2", "tablet", Command{Action: "pause"})).To(Succeed())
			Expect(phone.Commands).To(Receive(Equal(Command{Action: "pause"})))
		})

		It("moves a guest to another of their devices", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			_, _, _ = h.Connect("2", "ben", "tablet", "Tablet", "tablet", 1)
			Expect(h.Join("2", "tablet", code, true)).To(Succeed())
			Expect(h.Snapshot("2", "ben", "laptop").Session).To(BeNil())
			Expect(h.Snapshot("2", "ben", "tablet").Session.Code).To(Equal(code))
			Expect(other.Commands).To(Receive(Equal(Command{Action: "pause"})))
		})

		It("keeps the host and a guest of the same user playing together", func() {
			Expect(h.Join("1", "desktop", code, false)).To(Succeed())
			Expect(h.SetState("1", "desktop", State{SongID: "s1"})).To(Succeed())
			Expect(h.SetState("1", "desktop", State{SongID: "s1", Playing: true})).To(Succeed())
			Expect(phone.Commands).ToNot(Receive())
			Expect(h.Snapshot("1", "ana", "phone").Active.DeviceID).To(Equal("phone"))
			Expect(h.Snapshot("1", "ana", "phone").Session.IsHost).To(BeTrue())
		})

		It("moves with the host to their other device", func() {
			Expect(h.SetState("1", "phone", State{SongID: "s1"})).To(Succeed())
			Expect(h.SetState("1", "desktop", State{SongID: "s2", Playing: true})).To(Succeed())
			Expect(h.Snapshot("1", "ana", "desktop").Session.IsHost).To(BeTrue())
		})

		It("ends when the host is gone", func() {
			Expect(h.Join("2", "laptop", code, false)).To(Succeed())
			closePhone()
			Eventually(func() *Session { return h.Snapshot("2", "ben", "laptop").Session }).Should(BeNil())
		})
	})

	AfterEach(func() { closeDesktop() })
})

// drain forgets earlier changes, so that a spec sees only its own.
func drain(conns ...*Conn) {
	for _, c := range conns {
		select {
		case <-c.Changed:
		default:
		}
	}
}
