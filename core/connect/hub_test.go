package connect

import (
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
		phone, closePhone, _ = h.Connect("1", "ana", "phone", "Phone", "phone")
		desktop, closeDesktop, _ = h.Connect("1", "ana", "desktop", "Desktop", "web")
		other, _, _ = h.Connect("2", "ben", "laptop", "Laptop", "web")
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
			Expect(h.Join("2", "laptop", code)).To(Succeed())
			s := h.Snapshot("2", "ben", "laptop").Session
			Expect(s.State.SongID).To(Equal("s1"))
			Expect(s.Members).To(Equal([]string{"ana", "ben"}))
		})

		It("shows an invitation to the invited user", func() {
			Expect(h.Invite("1", "phone", "Ben")).To(Succeed())
			Expect(h.Snapshot("2", "ben", "laptop").Invites).To(Equal([]Invite{{Code: code, Host: "ana"}}))
		})

		It("lets only the host invite", func() {
			Expect(h.Join("2", "laptop", code)).To(Succeed())
			Expect(h.Invite("2", "laptop", "cleo")).To(MatchError(ErrForbidden))
		})

		It("relays guest controls to the host only while allowed", func() {
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(MatchError(ErrNotFound))
			Expect(h.Join("2", "laptop", code)).To(Succeed())
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(Succeed())
			Expect(phone.Commands).To(Receive(Equal(Command{Action: "next"})))
			Expect(h.SessionSend("2", "laptop", Command{Action: "volume"})).To(MatchError(ErrForbidden))
			Expect(h.SetGuestControl("1", "phone", false)).To(Succeed())
			Expect(h.SessionSend("2", "laptop", Command{Action: "next"})).To(MatchError(ErrForbidden))
		})

		It("moves with the host to their other device", func() {
			Expect(h.SetState("1", "phone", State{SongID: "s1"})).To(Succeed())
			Expect(h.SetState("1", "desktop", State{SongID: "s2", Playing: true})).To(Succeed())
			Expect(h.Snapshot("1", "ana", "desktop").Session.IsHost).To(BeTrue())
		})

		It("ends when the host is gone", func() {
			Expect(h.Join("2", "laptop", code)).To(Succeed())
			closePhone()
			Eventually(func() *Session { return h.Snapshot("2", "ben", "laptop").Session }).Should(BeNil())
		})
	})

	AfterEach(func() { closeDesktop() })
})
