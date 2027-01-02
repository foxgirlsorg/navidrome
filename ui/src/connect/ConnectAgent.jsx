import React, { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { useDataProvider, useNotify } from 'react-admin'
import { ThemeProvider, createMuiTheme } from '@material-ui/core/styles'
import { addTracks, playNext, setShuffle } from '../actions'
import { getLayoutPreference, getShellAccent } from '../layout/layoutPreference'
import spotifyTheme from '../themes/spotifyLayout'
import useCurrentTheme from '../themes/useCurrentTheme'
import {
  deviceId,
  eventsUrl,
  sendCommand,
  sendState,
  sessionAction,
} from './client'
import {
  followedSession,
  jumpTarget,
  moveTarget,
  positionNow,
  queueWindow,
  remoteDevice,
  transferAction,
} from './logic'
import { connectSnapshot, connectUi } from './reducer'
import ConnectPanel from './ConnectPanel'
import RemoteBar from './RemoteBar'
import { repeatOf, setRepeat } from '../playerbar/modes'
import { toGain, toPosition } from '../playerbar/volume'

const REPORT_MS = 10000
const DRIFT_S = 2

// The classic layout has no shuffle or repeat buttons to report or hand over.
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
  const localPlaying = useRef(false)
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

  const report = useCallback(() => {
    const audio = audioRef.current
    const player = store.getState().player
    const current = player.current || {}
    const song = current.isRadio ? undefined : current.song
    if (song) reported.current = current.uuid
    sendState({
      ...(song && {
        songId: current.trackId,
        title: song.title,
        artist: song.artist,
        coverArt: `mf-${current.trackId}`,
        duration: song.duration,
        ...queueWindow(player.queue, current.uuid),
      }),
      position: audio?.currentTime || 0,
      volume: toPosition(audio?.volume ?? 1),
      playing: !!song && !!audio && !audio.paused,
      blocked: blocked.current,
      jump: true,
      edit: true,
      ...modesOf(player),
    }).catch(() => {}) // The stream may not be up yet; the next report follows.
  }, [store])

  const start = useCallback(() => {
    audioRef.current?.play()?.catch((e) => {
      if (e.name !== 'NotAllowedError') return
      blocked.current = true
      notify('connect.blocked', 'warning')
      report()
    })
  }, [notify, report])

  const load = useCallback(
    async (command) => {
      const { queue, index, position, playing: play, repeat } = command
      const id = queue?.[index || 0]
      if (!id) return
      // The items playing now, to tell them from the reloaded ones.
      const before = new Set(store.getState().player.queue.map((i) => i.uuid))
      const next = { id, position, play, before, until: Date.now() + 15000 }
      pending.current = next
      try {
        const { data } = await dataProvider.getMany('song', { ids: queue })
        const songs = Object.fromEntries(data.map((s) => [s.id, s]))
        const action = transferAction(
          songs,
          command,
          store.getState().player.shuffled,
        )
        if (!action.data[id]) throw new Error('unavailable')
        if (repeat) dispatch(setRepeat(repeat))
        dispatch(action)
        next.loadedAt = Date.now()
      } catch (e) {
        pending.current = null
        notify('connect.unavailable', 'warning')
      }
    },
    [dataProvider, dispatch, notify, store],
  )

  useEffect(() => {
    const timer = setInterval(() => {
      const p = pending.current
      const audio = audioRef.current
      if (!p || !audio) return
      const current = store.getState().player.current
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
        if (!p.play) audio.pause()
        else if (audio.paused) start()
      }
      pending.current = null
    }, 200)
    return () => clearInterval(timer)
  }, [store, start])

  // Plays another song of the queue in place.
  const jump = useCallback(
    ({ index, songId }) => {
      const player = store.getState().player
      const at = jumpTarget(player.queue, reported.current, index, songId)
      if (at < 0) return
      const item = player.queue[at]
      const loaded =
        player.current?.uuid || player.queue[player.savedPlayIndex]?.uuid
      pending.current = null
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
    [start, store],
  )

  // Changes the queue for another device or a session guest.
  const edit = useCallback(
    async (cmd) => {
      if (cmd.action === 'add') {
        try {
          const ids = cmd.queue
          const { data } = await dataProvider.getMany('song', { ids })
          const songs = Object.fromEntries(data.map((s) => [s.id, s]))
          const add = cmd.next ? playNext : addTracks
          dispatch({ ...add(songs, ids), here: true })
        } catch {
          notify('connect.unavailable', 'warning')
        }
        return
      }
      const { queue, current } = store.getState().player
      const at = jumpTarget(queue, reported.current, cmd.index, cmd.songId)
      if (at < 0) return
      if (cmd.action === 'move') {
        const to = moveTarget(queue, reported.current, cmd.to)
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
    [dataProvider, dispatch, notify, playerRef, store],
  )

  const run = useCallback(
    (cmd) => {
      const audio = audioRef.current
      if (cmd.action === 'transfer') return load(cmd)
      if (cmd.action === 'shuffle') return dispatch(setShuffle(!!cmd.shuffle))
      if (cmd.action === 'repeat') return dispatch(setRepeat(cmd.repeat))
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
      localPlaying.current = !audio.paused
      setPlaying(!audio.paused)
      if (!audio.paused) {
        blocked.current = false
        // Playing here ends the remote control of another device.
        dispatch(connectUi({ chosen: null }))
      }
      soon()
    }
    const events = ['seeked', 'volumechange', 'loadedmetadata', 'ended']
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
  const queue = useSelector((s) => s.player.queue)
  useEffect(() => {
    if (!currentUuid) return
    const timer = setTimeout(report, 300)
    return () => clearTimeout(timer)
  }, [currentUuid, mode, queue, shuffled, report])

  const { devices, session, chosen } = connect
  const guest = session && !session.isHost ? session : null
  const remote = guest
    ? undefined
    : remoteDevice(devices, deviceId, chosen, playing)

  const followed = followedSession(connect, remote)

  // Keep controlling the same device after it is paused.
  useEffect(() => {
    if (remote && remote.id !== chosen) {
      dispatch(connectUi({ chosen: remote.id }))
    }
  }, [remote, chosen, dispatch])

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
    } else if (state?.songId === move.songId && state.playing === move.play) {
      handover.current = null
      if (move.source === deviceId) audioRef.current?.pause()
      else sendCommand(move.source, { action: 'pause' }).catch(() => {})
      dispatch(
        connectUi({ chosen: move.target === deviceId ? null : move.target }),
      )
    }
  }, [devices, dispatch, notify])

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
        const s = remote.state
        from = {
          queue: s.queue,
          index: s.index || 0,
          shuffle: s.shuffle,
          repeat: s.repeat,
          playing: s.playing,
          position: positionNow(s, remote.age, connect.receivedAt, Date.now()),
        }
      } else if (player.current?.uuid && !player.current.isRadio) {
        from = {
          ...queueWindow(player.queue, player.current.uuid),
          ...modesOf(player),
          playing: !!audio && !audio.paused,
          position: audio?.currentTime || 0,
        }
      }
      if (source === target) return
      if (!from?.queue?.length) {
        dispatch(connectUi({ chosen: target === deviceId ? null : target }))
        return
      }
      handover.current = {
        source,
        target,
        songId: from.queue[from.index],
        play: from.playing,
        until: Date.now() + 20000,
      }
      const command = { action: 'transfer', ...from }
      if (target === deviceId) load(command)
      else {
        sendCommand(target, command).catch(() => {
          handover.current = null
          notify('connect.unreachable', 'warning')
        })
      }
    },
    [followed, remote, connect.receivedAt, store, dispatch, load, notify],
  )

  const barVisible = !!remote || !!guest
  useEffect(() => {
    dispatch(connectUi({ barVisible }))
  }, [barVisible, dispatch])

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
      <ConnectPanel remote={remote} playing={playing} onTransfer={transfer} />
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
