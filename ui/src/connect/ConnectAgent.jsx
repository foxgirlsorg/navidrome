import React, { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { useDataProvider, useNotify } from 'react-admin'
import { ThemeProvider, createMuiTheme } from '@material-ui/core/styles'
import {
  addTracks,
  currentPlaying,
  fillSongs,
  loadQueue,
  playNext,
  setEndless,
  setShuffle,
} from '../actions'
import { getLayoutPreference, getShellAccent } from '../layout/layoutPreference'
import spotifyTheme from '../themes/spotifyLayout'
import useCurrentTheme from '../themes/useCurrentTheme'
import {
  deviceId,
  eventsUrl,
  fetchQueue,
  sendCommand,
  sendQueue,
  sendState,
  sessionAction,
} from './client'
import {
  QUEUE_LIMIT,
  commandTarget,
  followedSession,
  handOver,
  handedQueue,
  isOn,
  moveTarget,
  playbackOf,
  positionNow,
  queueWindow,
  remoteDevice,
  sharedQueue,
  windowStart,
} from './logic'
import {
  connectEdit,
  connectQueue,
  connectSnapshot,
  connectUi,
} from './reducer'
import { keepsQueue, numbered, splices } from './shared'
import ConnectPanel from './ConnectPanel'
import RemoteBar from './RemoteBar'
import { repeatOf, setRepeat } from '../playerbar/modes'
import { toGain, toPosition } from '../playerbar/volume'

const REPORT_MS = 10000
const DRIFT_S = 2
// How long the main device may be gone before this one goes on with its queue.
const GONE_MS = 3000
const RETRY_MS = 3000
// A shorter pause is a change of songs, not a new start.
const RESUME_MS = 3000

// The classic layout has no buttons for the modes, so it does not report or hand them over.
const modesOf = (player) =>
  getLayoutPreference() === 'classic'
    ? {}
    : { shuffle: !!player.shuffled, repeat: repeatOf(player.mode) }

// `playerRef` is the old player, asked to change the queue it owns.
const ConnectAgent = ({ audioInstance, playerRef }) => {
  const dispatch = useDispatch()
  const store = useStore()
  const dataProvider = useDataProvider()
  const notify = useNotify()
  const connect = useSelector((s) => s.connect)
  const [playing, setPlaying] = React.useState(false)
  const audioRef = useRef(audioInstance)
  audioRef.current = audioInstance
  const blocked = useRef(false)
  // A song being loaded for another device or session, to seek once it runs.
  const pending = useRef(null)
  // The current item of the last reported queue, which a "jump" index counts from.
  const reported = useRef(null)
  // A source to pause once the target of a transfer plays.
  const handover = useRef(null)
  // The shared queue as the server has it from this device.
  const sent = useRef(null)
  // When the user started the music, and when it last stopped.
  const since = useRef(null)
  const stopped = useRef(0)
  // What the main device last played, to go on with once it is gone.
  const kept = useRef(null)
  const filling = useRef(false)
  const reports = useRef(Promise.resolve())
  const reportDue = useRef(false)

  // Brings the server's copy of the queue up to date, with an edit where that is enough.
  const share = useCallback(async (player, number) => {
    const { entries, index } = sharedQueue(player.queue, player.current.uuid)
    const { source } = player
    const last = sent.current
    sent.current = null
    const next = Math.max(Date.now(), (last?.version || 0) + 1)
    let version
    const changes =
      last?.number === number &&
      last.source === source &&
      splices(last.entries, entries)
    if (changes && !changes.length) version = last.version
    else if (changes) {
      const edit = { base: last.version, version: next, splices: changes }
      // Refused when the server has another queue, which then takes the whole one.
      version = await sendQueue({ edit }).then(
        () => next,
        () => undefined,
      )
    }
    if (!version) {
      await sendQueue({ queue: { version: next, source, entries } })
      version = next
    }
    sent.current = { number, version, source, entries }
    return { queue: [], index, entry: entries[index].key }
  }, [])

  const tell = useCallback(async () => {
    const { connect, player } = store.getState()
    const shares = keepsQueue(connect.devices, deviceId)
    const current = player.current || {}
    const song = current.isRadio ? undefined : current.song
    let queue = song && queueWindow(player.queue, current.uuid)
    if (song && shares && connect.active?.deviceId === deviceId) {
      queue = await share(player, connect.active.number).catch(() => queue)
    }
    if (song) reported.current = current.uuid
    const audio = audioRef.current
    const on = !!song && !!audio && !audio.paused
    const waits =
      shares && on && audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
    await sendState({
      ...(song && {
        songId: current.trackId,
        title: song.title,
        artist: song.artist,
        coverArt: `mf-${current.trackId}`,
        duration: song.duration,
        ...queue,
      }),
      position: audio?.currentTime || 0,
      volume: toPosition(audio?.volume ?? 1),
      playing: on && !waits,
      held: on && waits,
      playingFor: since.current ? Date.now() - since.current : 0,
      blocked: blocked.current,
      jump: true,
      edit: true,
      ...modesOf(player),
      ...(getLayoutPreference() !== 'classic' && { endless: !!player.endless }),
    })
  }, [share, store])

  // One report at a time, as a state counts in the queue that was sent before it.
  const report = useCallback(() => {
    // A queue that is to arrive paused plays muted for a moment, which is nobody's business.
    if (reportDue.current || pending.current?.play === false) return
    reportDue.current = true
    reports.current = reports.current
      .then(() => {
        reportDue.current = false
        return tell()
      })
      .catch(() => {}) // The stream may not be up yet; the next report follows.
  }, [tell])

  const start = useCallback(() => {
    audioRef.current?.play()?.catch((e) => {
      if (e.name !== 'NotAllowedError') return
      blocked.current = true
      notify('connect.blocked', 'warning')
      report()
    })
  }, [notify, report])

  // Songs by id, with null for one that is not available.
  const read = useCallback(
    async (ids) => {
      const { data } = await dataProvider.getMany('song', { ids })
      const songs = Object.fromEntries(ids.map((id) => [id, null]))
      data.forEach((s) => {
        if (!s.missing) songs[s.id] = s
      })
      return songs
    },
    [dataProvider],
  )

  // Reads the songs of a long queue that it was loaded without.
  const fill = useCallback(async () => {
    if (filling.current) return
    filling.current = true
    try {
      for (;;) {
        const { queue } = store.getState().player
        const ids = new Set(queue.filter((i) => i.bare).map((i) => i.trackId))
        if (!ids.size) break
        const songs = {}
        for (let at = 0; at < ids.size; at += QUEUE_LIMIT) {
          const part = [...ids].slice(at, at + QUEUE_LIMIT)
          Object.assign(songs, await read(part))
        }
        // A new queue in the middle of a load would start that again.
        while (pending.current) {
          await new Promise((resolve) => setTimeout(resolve, 200))
        }
        dispatch(fillSongs(songs))
      }
    } catch {
      // They still play, and the next song tries again.
    } finally {
      filling.current = false
    }
  }, [dispatch, read, store])

  const settle = useCallback(() => {
    const p = pending.current
    pending.current = null
    if (p?.muted !== undefined) audioRef.current.muted = p.muted
  }, [])

  const load = useCallback(
    async (command) => {
      const { position, playing: play, repeat, shuffle, source } = command
      const { entries, index } = handedQueue(command)
      const id = entries[index]?.id
      if (!id) return
      settle()
      // The items playing now, to tell them from the reloaded ones.
      const before = new Set(store.getState().player.queue.map((i) => i.uuid))
      const next = {
        id,
        position,
        play: !!play,
        before,
        until: Date.now() + 15000,
      }
      pending.current = next
      try {
        const from = windowStart(entries.length, index)
        const near = entries.slice(from, from + QUEUE_LIMIT).map((e) => e.id)
        const songs = await read([...new Set(near)])
        if (pending.current !== next) return
        if (!songs[id]) throw new Error('unavailable')
        const audio = audioRef.current
        // The old player can only load a song by playing it.
        if (!play && audio) {
          next.muted = audio.muted
          audio.muted = true
        }
        if (repeat) dispatch(setRepeat(repeat))
        const shuffled = shuffle ?? store.getState().player.shuffled
        dispatch(loadQueue({ entries, index, songs, shuffled, source }))
        next.loadedAt = Date.now()
        fill()
      } catch (e) {
        if (pending.current !== next) return
        settle()
        notify('connect.unavailable', 'warning')
      }
    },
    [dispatch, fill, notify, read, settle, store],
  )

  useEffect(() => {
    const timer = setInterval(() => {
      const p = pending.current
      const audio = audioRef.current
      if (!p || !audio) return
      const player = store.getState().player
      const current = player.current
      // Seeking before the new item runs would be undone by its load. Where the
      // browser refuses to start it, give up waiting for that after a while.
      const started = p.uuid
        ? current?.uuid === p.uuid
        : current?.uuid &&
          !p.before.has(current.uuid) &&
          current.trackId === p.id
      const stuck = p.loadedAt && Date.now() - p.loadedAt > 4000
      const ready = (started || stuck) && audio.readyState > 0
      const late = Date.now() > p.until
      if (!ready && !late) return
      if (ready) {
        audio.currentTime = p.position || 0
        if (!p.play && !started) {
          // The browser refused, so the old player never named the song.
          const item = player.queue[player.playIndex ?? player.savedPlayIndex]
          if (item) {
            dispatch(currentPlaying({ ...item, volume: player.volume }))
          }
        }
        if (p.play && audio.paused) start()
      }
      if (!p.play) audio.pause()
      settle()
      if (!p.play) report()
    }, 200)
    return () => clearInterval(timer)
  }, [dispatch, report, settle, store, start])

  // Plays another song of the queue in place.
  const jump = useCallback(
    (cmd) => {
      const player = store.getState().player
      const at = commandTarget(player.queue, reported.current, cmd)
      if (at < 0) return
      const item = player.queue[at]
      const loaded =
        player.current?.uuid || player.queue[player.savedPlayIndex]?.uuid
      settle()
      // The old player ignores an index it is already on.
      if (item.uuid === loaded) return start()
      // Start it through `start` if the browser refuses, to report that.
      pending.current = {
        uuid: item.uuid,
        position: 0,
        play: true,
        loadedAt: Date.now(),
        until: Date.now() + 15000,
      }
      audioRef.current.playByIndex(at)
    },
    [settle, start, store],
  )

  // Changes the queue for another device or a session guest.
  const edit = useCallback(
    async (cmd) => {
      if (cmd.action === 'add') {
        try {
          const ids = cmd.queue
          const found = {}
          for (let at = 0; at < ids.length; at += QUEUE_LIMIT) {
            Object.assign(found, await read(ids.slice(at, at + QUEUE_LIMIT)))
          }
          const songs = Object.fromEntries(
            Object.entries(found).filter(([, song]) => song),
          )
          const add = cmd.next ? playNext : addTracks
          dispatch({ ...add(songs, ids), here: true })
        } catch {
          notify('connect.unavailable', 'warning')
        }
        return
      }
      const { queue, current } = store.getState().player
      const at = commandTarget(queue, reported.current, cmd)
      if (at < 0) return
      if (cmd.action === 'move') {
        const to = moveTarget(queue, reported.current, cmd.to, !!cmd.entry)
        if (to >= 0 && to !== at) {
          playerRef.current?.onAudioListsSortEnd({ oldIndex: at, newIndex: to })
        }
        return
      }
      // The playing song is skipped, not removed.
      if (queue[at].uuid === current?.uuid) return
      // The old player has its own keys, and clears everything without one.
      const key = playerRef.current?.state.audioLists.find(
        (a) => a.uuid === queue[at].uuid,
      )?.__PLAYER_KEY__
      if (key) {
        playerRef.current.onDeleteAudioLists(key)({ stopPropagation() {} })
      }
    },
    [dispatch, notify, playerRef, read, store],
  )

  const run = useCallback(
    (cmd) => {
      const audio = audioRef.current
      if (cmd.action === 'transfer') return load(cmd)
      if (cmd.action === 'shuffle') return dispatch(setShuffle(!!cmd.shuffle))
      if (cmd.action === 'repeat') return dispatch(setRepeat(cmd.repeat))
      if (cmd.action === 'endless') return dispatch(setEndless(!!cmd.endless))
      if (['add', 'remove', 'move'].includes(cmd.action)) return edit(cmd)
      if (!audio) return
      if (cmd.action === 'jump') jump(cmd)
      else if (cmd.action === 'play') start()
      else if (cmd.action === 'pause') audio.pause()
      else if (cmd.action === 'next') audio.playNext()
      else if (cmd.action === 'prev') audio.playPrev()
      else if (cmd.action === 'seek') audio.currentTime = cmd.position || 0
      else if (cmd.action === 'volume') audio.volume = toGain(cmd.volume || 0)
    },
    [dispatch, edit, jump, load, start],
  )
  const runRef = useRef(run)
  runRef.current = run

  useEffect(() => {
    let source
    let retry
    const open = () => {
      const url = eventsUrl()
      if (!url) {
        retry = setTimeout(open, 2000)
        return
      }
      source = new EventSource(url)
      source.addEventListener('open', () => report())
      source.addEventListener('devices', (e) =>
        dispatch(connectSnapshot(JSON.parse(e.data))),
      )
      source.addEventListener('queue', (e) =>
        dispatch(connectEdit(JSON.parse(e.data))),
      )
      source.addEventListener('command', (e) =>
        runRef.current(JSON.parse(e.data)),
      )
      source.onerror = () => {
        // The browser retries on its own unless the server refused.
        if (source.readyState === EventSource.CLOSED) {
          retry = setTimeout(open, 10000)
        }
      }
    }
    open()
    return () => {
      clearTimeout(retry)
      source?.close()
    }
  }, [dispatch, report])

  useEffect(() => {
    const audio = audioInstance
    if (!audio) return
    let timer
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(report, 300)
    }
    const onPlayState = () => {
      if (pending.current?.play === false) return
      setPlaying(!audio.paused)
      if (audio.paused) stopped.current = Date.now()
      else {
        blocked.current = false
        kept.current = null
        if (!since.current || Date.now() - stopped.current > RESUME_MS) {
          since.current = Date.now()
        }
        // Playing here ends the remote control of another device.
        dispatch(connectUi({ chosen: null }))
      }
      soon()
    }
    const events = [
      'seeked',
      'volumechange',
      'loadedmetadata',
      'ended',
      'waiting',
      'playing',
    ]
    events.forEach((e) => audio.addEventListener(e, soon))
    audio.addEventListener('play', onPlayState)
    audio.addEventListener('pause', onPlayState)
    const heartbeat = setInterval(() => !audio.paused && report(), REPORT_MS)
    return () => {
      clearTimeout(timer)
      clearInterval(heartbeat)
      events.forEach((e) => audio.removeEventListener(e, soon))
      audio.removeEventListener('play', onPlayState)
      audio.removeEventListener('pause', onPlayState)
    }
  }, [audioInstance, report, dispatch])

  // The store learns of a new song after the audio events, so report again.
  const currentUuid = useSelector((s) => s.player.current?.uuid)
  const mode = useSelector((s) => s.player.mode)
  const shuffled = useSelector((s) => s.player.shuffled)
  const endless = useSelector((s) => s.player.endless)
  const queue = useSelector((s) => s.player.queue)
  useEffect(() => {
    if (!currentUuid) return
    const timer = setTimeout(report, 300)
    return () => clearTimeout(timer)
  }, [currentUuid, endless, mode, queue, shuffled, report])
  useEffect(() => {
    fill()
  }, [currentUuid, fill])

  const { active, devices, session, shared, chosen } = connect
  const shares = keepsQueue(devices, deviceId)
  const mine = active?.deviceId === deviceId
  const guest = session && !session.isHost ? session : null
  const remote = guest
    ? undefined
    : remoteDevice(devices, deviceId, chosen, playing, active?.deviceId)

  const followed = followedSession(connect, remote)

  // The server asks for the queue by making this the main device.
  const number = active?.number
  useEffect(() => {
    if (mine && sent.current?.number !== number) report()
  }, [mine, number, report])

  // Reads the main device's queue, unless the edits have kept it up to date.
  const [tries, setTries] = React.useState(0)
  const wanted = mine ? 0 : active?.queueVersion || 0
  const known = shared?.number === number ? shared.version : 0
  useEffect(() => {
    if (known >= wanted) return
    let stale = false
    let retry
    fetchQueue()
      .then((data) => !stale && dispatch(connectQueue(data)))
      .catch(() => {
        if (stale) return
        retry = setTimeout(() => setTries((n) => n + 1), RETRY_MS)
      })
    return () => {
      stale = true
      clearTimeout(retry)
    }
  }, [dispatch, known, number, tries, wanted])

  const isGuest = !!guest
  useEffect(() => {
    if (!active) return
    const main = !mine && devices.find((d) => d.id === active.deviceId)
    kept.current = main?.state?.songId
      ? {
          ...playbackOf(connect, main, Date.now()),
          playing: false,
          of: main.id,
        }
      : null
  }, [active, connect, devices, mine])

  // Goes on with the queue of a main device that is gone, paused where it was.
  const orphaned = shares && !active && !isGuest && !playing
  useEffect(() => {
    if (!orphaned) return
    const timer = setTimeout(() => {
      const last = kept.current
      kept.current = null
      // A device that is still there has ended its queue itself.
      const { devices } = store.getState().connect
      if (last?.entries && !devices.some((d) => d.id === last.of)) load(last)
    }, GONE_MS)
    return () => clearTimeout(timer)
  }, [load, orphaned, store])

  // Keep controlling the same device after it is paused, which a main device does by itself.
  useEffect(() => {
    if (!shares && remote && remote.id !== chosen) {
      dispatch(connectUi({ chosen: remote.id }))
    }
  }, [remote, chosen, dispatch, shares])

  // Follow the host of the joined session.
  useEffect(() => {
    if (!guest?.state?.songId) return
    const sync = () => {
      const state = guest.state
      const audio = audioRef.current
      if (!audio || pending.current) return
      const expected = positionNow(
        state,
        guest.age,
        connect.receivedAt,
        Date.now(),
      )
      if (store.getState().player.current?.trackId !== state.songId) {
        load({
          queue: [state.songId],
          index: 0,
          position: expected,
          playing: state.playing,
        })
        return
      }
      if (Math.abs(audio.currentTime - expected) > DRIFT_S) {
        audio.currentTime = expected
      }
      if (!state.playing && !audio.paused) audio.pause()
      else if (state.playing && audio.paused && !blocked.current) start()
    }
    sync()
    const timer = setInterval(sync, 3000)
    return () => clearInterval(timer)
  }, [guest, connect.receivedAt, load, start, store])

  useEffect(() => {
    const move = handover.current
    if (!move) return
    if (Date.now() > move.until) {
      handover.current = null
      return
    }
    const target = devices.find((d) => d.id === move.target)
    const state = target?.state
    if (state?.blocked) {
      handover.current = null
      notify('connect.targetBlocked', 'warning')
    } else if (state?.songId === move.songId && isOn(state) === move.play) {
      handover.current = null
      // Such a server stops the other device itself.
      if (shares) return
      if (move.source === deviceId) audioRef.current?.pause()
      else sendCommand(move.source, { action: 'pause' }).catch(() => {})
      dispatch(
        connectUi({ chosen: move.target === deviceId ? null : move.target }),
      )
    }
  }, [devices, dispatch, notify, shares])

  // Moves what is playing to the target device.
  const transfer = useCallback(
    (target) => {
      if (followed) {
        // The music is the host's: only who listens along can change.
        if (target === deviceId) {
          sessionAction('join', { code: followed.code, move: true }).catch(() =>
            notify('connect.sessionFailed', 'warning'),
          )
        } else if (target !== remote.id) {
          notify('connect.moveThere', 'info')
        }
        return
      }
      const audio = audioRef.current
      const player = store.getState().player
      let source = deviceId
      let from
      if (remote) {
        source = remote.id
        from = playbackOf(connect, remote, Date.now())
      } else if (player.current?.uuid && !player.current.isRadio) {
        from = {
          ...sharedQueue(player.queue, player.current.uuid),
          source: player.source,
          songId: player.current.trackId,
          ...modesOf(player),
          playing: !!audio && !audio.paused,
          position: audio?.currentTime || 0,
        }
      }
      if (source === target) return
      if (!from?.entries?.length && !from?.queue?.length) {
        dispatch(connectUi({ chosen: target === deviceId ? null : target }))
        return
      }
      handover.current = {
        source,
        target,
        songId: from.songId,
        play: from.playing,
        until: Date.now() + 20000,
      }
      const { protocol } = devices.find((d) => d.id === target) || {}
      const command = handOver(from, protocol)
      // A paused queue makes its device the main one only if it comes by way of the server.
      if (target === deviceId && (from.playing || !shares)) load(command)
      else {
        sendCommand(target, numbered(connect, target, command)).catch(() => {
          handover.current = null
          notify('connect.unreachable', 'warning')
        })
      }
    },
    [followed, remote, connect, devices, shares, store, dispatch, load, notify],
  )

  const barVisible = !!remote || !!guest
  const shown = remote?.id || null
  useEffect(() => {
    dispatch(connectUi({ barVisible, shown }))
  }, [barVisible, dispatch, shown])

  const appTheme = useCurrentTheme()
  const theme = React.useMemo(
    () =>
      createMuiTheme(
        getLayoutPreference() === 'classic'
          ? appTheme
          : spotifyTheme(getShellAccent()),
      ),
    [appTheme],
  )

  return (
    <ThemeProvider theme={theme}>
      <ConnectPanel
        remote={remote}
        playing={playing || mine}
        onTransfer={transfer}
      />
      {barVisible && (
        <RemoteBar
          remote={remote}
          session={guest || followed}
          playing={playing}
          onListen={start}
        />
      )}
    </ThemeProvider>
  )
}

// Stores without the connect reducer (share page, tests) get no agent.
const ConnectWhenAvailable = (props) =>
  useSelector((s) => !!s.connect) ? <ConnectAgent {...props} /> : null

export default ConnectWhenAvailable
