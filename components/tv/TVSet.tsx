'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { flushSync } from 'react-dom'
import * as Sentry from '@sentry/nextjs'
import { motion, AnimatePresence } from 'framer-motion'
import { useLiveStatus } from '@/hooks/useLiveStatus'
import TVStatic from './TVStatic'
import { useAuth } from '@/context/AuthContext'
import { screenStateVariants } from '@/lib/animation/tv'
import LivePlayer from './LivePlayer'
import TeletextShowInfo from './TeletextShowInfo'
import TeletextSchedule from './TeletextSchedule'
import SubscribeGate from './SubscribeGate'
import ImmersivePlayer from './ImmersivePlayer'
import type { ScheduleItem } from '@/lib/broadcaster/types'
import { safeGet, safeSet } from '@/lib/safe-storage'
import { useTvTracking } from '@/hooks/useTvTracking'

export type TVOverlayState = 'none' | 'show-info' | 'schedule'

function breadcrumb(message: string, data?: Record<string, unknown>) {
  Sentry.addBreadcrumb({ category: 'tv-immersive', message, level: 'debug', data })
}

interface TVSetProps {
  onSubscribe: () => void
  offlineLabel?: string
  offlineMessage?: string
  subscribeHeading?: string
  subscribeBody?: string
  /** Whether the freeview timer is active. false = unrestricted for all guests. */
  previewEnabled?: boolean
  /** Seconds a guest may watch before the gate appears. Omit or 0 = gate immediately. */
  previewSeconds?: number
}

function formatCountdown(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function TVSet({
  onSubscribe,
  offlineLabel = 'OFFLINE',
  offlineMessage = 'Tune in later',
  subscribeHeading,
  subscribeBody,
  previewEnabled = true,
  previewSeconds = 600,
}: TVSetProps) {
  const { user } = useAuth()
  const { isLive, isLoading: statusLoading } = useLiveStatus()
  const [overlay, setOverlay] = useState<TVOverlayState>('none')
  const [previewExpired, setPreviewExpired] = useState(false)
  const [previewSecondsLeft, setPreviewSecondsLeft] = useState(previewSeconds)
  const [volume, setVolume] = useState(0.7)
  // Desktop in-set player's mute state, lifted here (LivePlayer runs in
  // controlled mode) so the set's volume slider can unmute it. Starts muted
  // because browsers block unmuted autoplay. The hover button inside
  // LivePlayer still toggles it via onMutedChange. (There used to be a "Tap
  // to unmute" pill too; removed once the slider could unmute.)
  const [desktopMuted, setDesktopMuted] = useState(true)
  const desktopVideoRef = useRef<HTMLVideoElement | null>(null)
  const handleDesktopVideoEl = useCallback((el: HTMLVideoElement | null) => {
    desktopVideoRef.current = el
  }, [])
  const [isFullscreen, setIsFullscreen] = useState(false)
  // Mobile (<768) watching: the ornate set can't be operated at phone size, so
  // it becomes a "tap to watch" poster that opens an immersive full-bleed video.
  // null until measured on the client, so the live cutout renders neither the
  // desktop player nor the mobile poster until we know which — avoids a flash of
  // the desktop HLS player mounting on phones before the breakpoint settles.
  const [isMobile, setIsMobile] = useState<boolean | null>(null)
  const [immersive, setImmersive] = useState(false)
  const [isPortrait, setIsPortrait] = useState(false)
  // Whether the browser supports element fullscreen (Android/desktop). iPhone
  // Safari does not, so it uses native <video> fullscreen instead. null until
  // measured on the client. Drives which fullscreen path + whether the custom
  // Schedule/Info controls can overlay the video (only when element FS is used).
  const [supportsElementFs, setSupportsElementFs] = useState<boolean | null>(null)
  const [schedule, setSchedule] = useState<ScheduleItem[]>([])
  // Authoritative now-playing (what the streamer is ACTUALLY playing). Preferred over
  // the time-based schedule pointer for the "On now / Up next" readout so it matches
  // the live stream.
  const [nowPlaying, setNowPlaying] = useState<{ current: ScheduleItem | null; next: ScheduleItem | null }>({ current: null, next: null })
  const containerRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const volumeMeterRef = useRef<HTMLDivElement>(null)
  const isDraggingVolume = useRef(false)
  const sfxOn = useRef<HTMLAudioElement | null>(null)
  const sfxOff = useRef<HTMLAudioElement | null>(null)

  // Preload the button SFX so the first click isn't delayed by a network fetch.
  useEffect(() => {
    sfxOn.current = new Audio('/sfx/tv_button_on.m4a')
    sfxOff.current = new Audio('/sfx/tv_button_off.m4a')
  }, [])

  // Track fullscreen state so the Fullscreen button can stay 'on' while active.
  // The native fullscreen API can change state outside our click handler (Esc
  // key, browser UI, OS), so we listen to fullscreenchange rather than only
  // toggling on click.
  useEffect(() => {
    function onChange() {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Decide "mobile" ONCE at mount — never re-derive it from the live viewport
  // width. Rotating a phone to landscape widens it past 767px on almost every
  // device (iPhone 15: 852px, Pixel 8: 915px); recomputing on resize used to
  // flip isMobile to false mid-immersive-session, which closed the player —
  // exactly what the "Rotate your device" prompt was asking the user to do.
  // Orientation is tracked separately below and still updates live (it only
  // drives the rotate hint, not the mobile/desktop classification).
  //
  // WIDTH only for the small-screen test, never height. The set is sized by
  // the page width (max-w-5xl) and the page scrolls, so a short window doesn't
  // shrink the on-TV controls. Height used to be in here via
  // min(innerWidth, innerHeight) < 768, which put 13" laptops on the line:
  // a MacBook Air in Chrome has ~830px of page height, and a visible Dock, a
  // bookmarks bar or 110% zoom each drop it under 768 — so the same laptop
  // autoplayed for one person and showed "tap to watch" for another. Phones
  // in landscape (the case the height check was covering) are coarse-pointer
  // and are still caught by the first test.
  useEffect(() => {
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches
    const narrowWindow = window.innerWidth < 768
    setIsMobile(coarsePointer || narrowWindow)
    setSupportsElementFs(Boolean(document.fullscreenEnabled))

    const mqPortrait = window.matchMedia('(orientation: portrait)')
    const syncPortrait = () => setIsPortrait(mqPortrait.matches)
    syncPortrait()
    mqPortrait.addEventListener('change', syncPortrait)
    return () => mqPortrait.removeEventListener('change', syncPortrait)
  }, [])

  function enterImmersive() {
    trackTv('tap_to_watch')
    setOverlay('none')
    // Mount the overlay + video synchronously so fullscreen can trigger within
    // this tap gesture (both APIs require a user gesture; flushSync also flushes
    // ImmersivePlayer's effects, so its iPhone native-FS attempt runs in-gesture
    // too).
    flushSync(() => setImmersive(true))

    if (supportsElementFs) {
      // TRUE device fullscreen on the overlay element → the custom Schedule/
      // Info/Mute controls sit inside it and render over the video.
      const el = overlayRef.current as
        | (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> })
        | null
      const req = el?.requestFullscreen ?? el?.webkitRequestFullscreen
      if (el && req) {
        req.call(el).catch((err) => {
          breadcrumb('requestFullscreen rejected', { message: String(err) })
        })
      }
    }
    // iPhone native <video> fullscreen is handled inside ImmersivePlayer (it
    // can also fire once the stream resolves if the video wasn't ready at tap).
  }

  function exitImmersive() {
    const doc = document as Document & {
      webkitExitFullscreen?: () => void
      webkitFullscreenElement?: Element | null
    }
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      ;(doc.exitFullscreen ?? doc.webkitExitFullscreen)?.call(document)
    }
    setImmersive(false)
    setOverlay('none')
    trackTv('immersive_exit')
  }

  function playSfx(state: 'on' | 'off') {
    const audio = state === 'on' ? sfxOn.current : sfxOff.current
    if (!audio) return
    audio.currentTime = 0
    audio.play().catch(() => {})
  }

  useEffect(() => {
    const stored = safeGet('ralph-tv-volume')
    if (stored) {
      const n = Number(stored)
      if (Number.isFinite(n) && n >= 0 && n <= 1) setVolume(n)
    }
  }, [])

  useEffect(() => {
    safeSet('ralph-tv-volume', String(volume))
  }, [volume])

  // Guest countdown preview — starts once the stream goes live.
  // A ref prevents the timer restarting if isLive flickers.
  // Uses setInterval (not setTimeout) so we can track seconds remaining for the
  // on-screen countdown badge. When previewEnabled is false the timer never runs.
  //
  // PERSISTENCE: writes the expiry timestamp to localStorage so a page refresh
  // (or a new tab) cannot reset the countdown. The stored value survives
  // until the user signs in or clears site data.
  //   ralph-tv-preview-expires-at = epoch ms when the gate should activate
  const PREVIEW_KEY = 'ralph-tv-preview-expires-at'
  const timerStartedRef = useRef(false)
  const isGuest = !user

  useEffect(() => {
    // Anyone signed in clears the stored expiry — no need to penalise a
    // returning guest who upgraded mid-session.
    if (!isGuest) {
      try {
        if (typeof window !== 'undefined') window.localStorage.removeItem(PREVIEW_KEY)
      } catch {
        /* private mode etc — ignore */
      }
      return
    }
    if (!previewEnabled || !isLive || timerStartedRef.current) return
    timerStartedRef.current = true

    if (previewSeconds <= 0) {
      setPreviewExpired(true)
      setPreviewSecondsLeft(0)
      return
    }

    // Resolve expiry timestamp:
    //   - if a valid future timestamp exists in storage, RESUME from it
    //   - if a past timestamp exists, the gate already fired — flip now
    //   - otherwise, this is the first watch session — write a fresh one
    let expiresAt = 0
    try {
      const stored = safeGet(PREVIEW_KEY)
      if (stored) {
        const n = Number(stored)
        if (Number.isFinite(n) && n > 0) expiresAt = n
      }
    } catch {
      /* ignore */
    }
    const now = Date.now()
    if (!expiresAt) {
      expiresAt = now + previewSeconds * 1_000
      safeSet(PREVIEW_KEY, String(expiresAt))
    }

    if (expiresAt <= now) {
      // Refresh after countdown already expired — stay gated.
      setPreviewExpired(true)
      setPreviewSecondsLeft(0)
      return
    }

    const initialSecondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1_000))
    setPreviewSecondsLeft(initialSecondsLeft)

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1_000))
      setPreviewSecondsLeft(remaining)
      if (remaining <= 0) {
        clearInterval(interval)
        setPreviewExpired(true)
      }
    }, 1_000)

    return () => clearInterval(interval)
  }, [isLive, isGuest, previewEnabled, previewSeconds])

  // Poll schedule continuously — Show Info, Schedule overlay, and the
  // "On now / Up next" status bar all read from this single state. The
  // broadcaster pointer advances in real time, so a one-shot fetch goes
  // stale fast (one show ends, the overlay keeps showing the old one).
  useEffect(() => {
    let mounted = true

    async function fetchSchedule() {
      try {
        // Timestamp query param defeats any intermediate cache (browser,
        // proxy, Railway edge) regardless of Cache-Control headers.
        const res = await fetch(`/api/broadcaster/schedule?t=${Date.now()}`, {
          cache: 'no-store',
        })
        const data = await res.json()
        if (mounted) setSchedule(Array.isArray(data) ? data : [])
      } catch {
        if (mounted) setSchedule([])
      }
    }

    fetchSchedule()
    // Poll every 15s (was 30s). Halves the worst-case gap between "show
    // just ended, next one on the stream" and "Schedule strip updates".
    // Endpoint is lightweight (no DB — hits broadcaster + returns JSON)
    // so 2× request rate is trivial.
    const interval = setInterval(fetchSchedule, 15_000)

    // Refetch immediately when the tab becomes visible — otherwise a user
    // who switches tabs for a minute comes back to the show that was on
    // when they left, even though the pointer has moved.
    function onVisible() {
      if (document.visibilityState === 'visible') fetchSchedule()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      mounted = false
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // Poll the authoritative now-playing (streamer's real current clip). Faster than the
  // schedule poll because clips can be short and this must track the live stream.
  useEffect(() => {
    let mounted = true
    async function fetchNowPlaying() {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      try {
        const res = await fetch(`/api/broadcaster/now-playing?t=${Date.now()}`, { cache: 'no-store' })
        if (!res.ok) return
        const data = await res.json()
        if (mounted) setNowPlaying({ current: data?.current ?? null, next: data?.next ?? null })
      } catch {
        /* keep last known — the schedule fallback covers gaps */
      }
    }
    fetchNowPlaying()
    const interval = setInterval(fetchNowPlaying, 10_000)
    function onVisible() {
      if (document.visibilityState === 'visible') fetchNowPlaying()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      mounted = false
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  function handleFullscreen() {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen()
    } else {
      el.requestFullscreen?.()
    }
  }

  function updateVolumeFromPointer(clientY: number): number | null {
    const rect = volumeMeterRef.current?.getBoundingClientRect()
    if (!rect) return null
    const y = clientY - rect.top
    const next = Math.max(0, Math.min(1, 1 - y / rect.height))
    setVolume(next)
    return next
  }

  // Touching the volume slider means "I want sound", so it unmutes the
  // desktop player. Done synchronously inside the pointerdown gesture —
  // Safari only lets a muted video gain sound during a user gesture, so
  // leaving it to LivePlayer's sync effect (which runs after render) could
  // be refused. Setting volume to 0 still silences it via the existing
  // `muted || volume === 0` rule.
  function unmuteDesktopForVolume(nextVolume: number) {
    if (!desktopMuted || nextVolume <= 0) return
    const v = desktopVideoRef.current
    if (v) {
      v.muted = false
      if (v.paused) v.play().catch(() => {})
    }
    setDesktopMuted(false)
  }

  // Prefer the authoritative now-playing; fall back to the schedule pointer only if
  // the streamer status is unavailable.
  const currentShow = nowPlaying.current ?? schedule[0]
  const nextShow = nowPlaying.next ?? schedule[1]

  // Sync the Schedule strip's "ON NOW" line to the same nowPlaying source
  // Show Info reads. Otherwise the two panels can transiently disagree
  // during clip transitions (they poll different endpoints on different
  // cadences). Finding the streamer's current assetId inside the schedule
  // array gives us the accurate slot regardless of which fetch is fresher.
  const scheduleCurrentIndex = (() => {
    const id = nowPlaying.current?.assetId
    if (!id) return 0
    const idx = schedule.findIndex((s) => s.assetId === id)
    return idx >= 0 ? idx : 0
  })()

  // Determine screen state.
  // When previewEnabled is false, guests watch freely with no expiry.
  // When previewEnabled is true, guests are gated once previewExpired flips.
  const gateActive = previewEnabled && isGuest && previewExpired
  // 'loading' covers the first status check, so the screen doesn't flash
  // OFFLINE / "Tune in later" before we know whether the stream is up.
  let screenState: 'live' | 'subscribe-gate' | 'offline' | 'loading' = 'offline'
  if (isLive && !gateActive) {
    screenState = 'live'
  } else if (isLive && gateActive) {
    screenState = 'subscribe-gate'
  } else if (statusLoading) {
    screenState = 'loading'
  }

  // ── Analytics (anonymous, see lib/analytics/tv-tracker.ts) ──
  const trackTv = useTvTracking({ surface: 'tv', current: nowPlaying.current, isGuest, isLive })
  const mountedAt = useRef(0)
  useEffect(() => { mountedAt.current = Date.now() }, [])
  useEffect(() => {
    if (overlay !== 'none') trackTv('overlay_open', { props: { kind: overlay === 'show-info' ? 'info' : 'schedule' } })
  }, [overlay, trackTv])
  useEffect(() => {
    if (isFullscreen && !immersive) trackTv('fullscreen_enter')
  }, [isFullscreen, immersive, trackTv])
  // "On arrival" = the gate was up within a few seconds of the page opening, i.e.
  // a returning guest whose stored free-view expiry had already passed.
  useEffect(() => {
    if (screenState !== 'subscribe-gate') return
    trackTv('gate_shown', { props: { on_arrival: Date.now() - mountedAt.current < 8_000 } })
  }, [screenState, trackTv])
  const handleSubscribe = useCallback(() => {
    trackTv('subscribe_click')
    onSubscribe()
  }, [trackTv, onSubscribe])

  // Immersive mode only makes sense while live — if the stream drops or the
  // preview gate closes, drop back to the poster/cutout so those states show.
  const notLive = screenState !== 'live'
  useEffect(() => {
    if (immersive && notLive) setImmersive(false)
  }, [immersive, notLive])

  // The desktop LivePlayer unmounts whenever we leave 'live' (offline, gate).
  // It used to own its mute flag, so coming back always started muted, which
  // browsers require for autoplay. Keep that behaviour now the flag lives here.
  useEffect(() => {
    if (notLive) setDesktopMuted(true)
  }, [notLive])

  // iPhone path: no element fullscreen, so immersive uses native <video>
  // fullscreen (Apple's player) instead — handled inside ImmersivePlayer.
  const isIphone = isMobile === true && supportsElementFs === false

  return (
    <div className="flex flex-col items-center gap-4 max-w-5xl mx-auto">
      {/* TV SET — graphic from public/imgs with the live screen positioned over its cutout */}
      <div
        ref={containerRef}
        className={`relative w-full ${
          isFullscreen ? 'flex items-center justify-center bg-black' : ''
        }`}
      >
        <div
          className="relative w-full mx-auto"
          style={{
            aspectRatio: '976.297 / 676.934',
            // In fullscreen the container fills the screen; size the fixed-aspect
            // TV to the binding dimension (min of screen width vs the width that
            // fills screen height) so the whole set stays visible, centered both
            // axes by the flex parent. R = 976.297 / 676.934.
            ...(isFullscreen
              ? {
                  width: 'min(100vw, calc(100vh * 976.297 / 676.934))',
                  maxWidth: 'none',
                }
              : {}),
          }}
        >
          {/* Ground — sits behind the TV, centered, slightly wider than the chrome
              so it extends past the TV's left/right edges (ground SVG viewBox is
              1198.409 wide vs 976.297 for the TV, hence ~122.7%). */}
          <img
            src="/imgs/tv_set_ground.svg"
            alt=""
            aria-hidden
            className="absolute left-1/2 -translate-x-1/2 pointer-events-none select-none"
            style={{ bottom: '-5.5%', width: '124%', maxWidth: 'none' }}
          />

          {/* Screen — sits behind the SVG; the SVG's screen cutout reveals it */}
          <div
            className="absolute bg-black overflow-hidden"
            style={{
              // Bounds derived from the screen cutout in tv_set_cropped.svg
              // (viewBox 976.297 × 676.934). Pin to the cutout so the video
              // lines up exactly with the painted bezel.
              left: '9.3%',
              top: '14.0%',
              width: '63.9%',
              height: '69.6%',
            }}
          >
            {/* Live: desktop plays inline in the cutout; mobile shows a
                tap-to-watch poster that opens the immersive full-bleed view
                (the set's tiny on-TV controls can't be operated at phone size).
                LivePlayer stays mounted so HLS isn't torn down on overlay/status
                blips. */}
            {screenState === 'live' && isMobile === false && (
              <div className="absolute inset-0">
                <LivePlayer
                  volume={volume}
                  onVolumeChange={setVolume}
                  offlineLabel={offlineLabel}
                  offlineMessage={offlineMessage}
                  muted={desktopMuted}
                  onMutedChange={setDesktopMuted}
                  onVideoEl={handleDesktopVideoEl}
                />
              </div>
            )}

            {screenState === 'live' && isMobile === true && (
              <button
                type="button"
                onClick={enterImmersive}
                className="absolute inset-0 bg-black flex flex-col items-center justify-center gap-2 text-white"
                aria-label="Tap to watch Ralph TV"
              >
                <span
                  className="flex items-center justify-center rounded-full bg-white"
                  style={{ width: '18%', aspectRatio: '1', minWidth: 36 }}
                >
                  <svg viewBox="0 0 24 24" fill="black" style={{ width: '45%' }}>
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-intro, "Gooper Trial"), serif',
                    fontWeight: 600,
                    fontSize: 'clamp(13px, 4.2vw, 20px)',
                    lineHeight: 1.1,
                  }}
                >
                  Tap to watch
                </span>
              </button>
            )}

            {/* Subscribe gate also stays mounted when active */}
            {screenState === 'subscribe-gate' && (
              <div className="absolute inset-0">
                <SubscribeGate
                  onSubscribe={handleSubscribe}
                  heading={subscribeHeading}
                  body={subscribeBody}
                />
              </div>
            )}

            {/* Still checking whether the stream is up: static, not OFFLINE. */}
            {screenState === 'loading' && (
              <div className="absolute inset-0 bg-black" role="status">
                <div className="absolute inset-0">
                  <TVStatic />
                </div>
                <div className="absolute inset-0 bg-black/40" />
                <div className="relative z-10 h-full flex items-center justify-center">
                  <div
                    className="text-white text-xl md:text-2xl tracking-widest font-mono font-bold animate-pulse"
                    style={{ textShadow: '0 2px 8px rgba(0,0,0,0.9)' }}
                  >
                    TUNING IN…
                  </div>
                </div>
              </div>
            )}

            {/* Offline fallback */}
            {screenState === 'offline' && (
              <div className="absolute inset-0 bg-black">
                {/* SMPTE test-card GIF fills the screen */}
                <img
                  src="/offline.gif"
                  alt=""
                  aria-hidden
                  className="absolute inset-0 w-full h-full object-cover"
                />
                {/* Dark scrim so the OFFLINE label stays readable */}
                <div className="absolute inset-0 bg-black/55" />
                <div className="relative z-10 h-full flex items-center justify-center">
                  <div className="text-center">
                    <div
                      className="text-ralph-pink text-2xl md:text-3xl mb-2 tracking-widest font-mono font-bold"
                      style={{ textShadow: '0 2px 8px rgba(0,0,0,0.9)' }}
                    >
                      {offlineLabel}
                    </div>
                    <p
                      className="text-white text-xs md:text-sm"
                      style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}
                    >
                      {offlineMessage}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Freeview countdown badge — top-left, guests only, pre-expiry.
                Visible badge is aria-hidden (its per-second text would otherwise
                spam SR users); a sibling live region announces at milestones. */}
            {previewEnabled && isGuest && isLive && !previewExpired && (
              <>
                <div
                  className="absolute top-2 left-2 z-20 pointer-events-none select-none"
                  aria-hidden="true"
                >
                  <div className="bg-black/75 backdrop-blur-sm rounded-md px-2.5 py-1.5 border border-white/10">
                    <p className="text-white font-mono font-bold leading-none" style={{ fontSize: '0.65em' }}>
                      Free view ends in{' '}
                      <span className={previewSecondsLeft <= 60 ? 'text-ralph-pink' : 'text-white'}>
                        {formatCountdown(previewSecondsLeft)}
                      </span>
                    </p>
                    <p className="text-white/60 mt-0.5 leading-none" style={{ fontSize: '0.55em' }}>
                      Subscribe to unlock →
                    </p>
                  </div>
                </div>
                {/* Coarse announcements only (1 min / 30s / 10s left). */}
                <div className="sr-only" role="status" aria-live="polite">
                  {previewSecondsLeft === 60
                    ? 'One minute of free viewing left'
                    : previewSecondsLeft === 30
                      ? '30 seconds of free viewing left'
                      : previewSecondsLeft === 10
                        ? '10 seconds of free viewing left'
                        : ''}
                </div>
              </>
            )}

            {/* Overlays render ON TOP of the player — don't replace it. In
                immersive mode they render in the overlay instead (see below). */}
            <AnimatePresence>
              {!immersive && overlay === 'show-info' && (
                <motion.div
                  key="show-info"
                  variants={screenStateVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute inset-0 z-10"
                >
                  <TeletextShowInfo current={currentShow} />
                </motion.div>
              )}

              {!immersive && overlay === 'schedule' && (
                <motion.div
                  key="schedule"
                  variants={screenStateVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="absolute inset-0 z-10"
                >
                  <TeletextSchedule schedule={schedule} currentIndex={scheduleCurrentIndex} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* TV chrome — the SVG sits on top so its painted bezel frames the screen.
              pointer-events disabled so overlay/screen interactions still pass through. */}
          <img
            src="/imgs/tv_set_cropped.svg"
            alt=""
            aria-hidden
            className="absolute inset-0 w-full h-full pointer-events-none select-none"
          />

          {/* TV side panel — sits inside the TV's right-hand decorative area
              (the speaker/control zone between ~73% and ~99% of the TV width).
              Panel SVG viewBox is 169 × 380; rendered at ~17.3% of TV width
              to match the TV's natural scale. Buttons overlay on top of it.
              Interactive on every breakpoint: Show Info / Schedule toggle their
              teletext overlay on the TV screen; Fullscreen opens the immersive
              view on mobile (same as "Tap to watch") or native fullscreen on
              desktop. */}
          <div
            className="absolute [container-type:inline-size]"
            style={{
              right: '2%',
              top: '5.4%',
              width: '17.3%',
            }}
          >
            <div className="relative">
              <img
                src="/imgs/tv_panel_cropped.svg"
                alt=""
                aria-hidden
                className="w-full h-auto select-none pointer-events-none"
              />

              {/* Buttons overlay — Show Info / Schedule / Full Screen,
                  stacked in a column, each row = [toggle image] [label].
                  Position is %-based so it scales with the panel. */}
              <div
                className="absolute flex flex-col gap-1 min-[768px]:gap-3"
                style={{ left: '7%', top: '20%' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    const next = overlay === 'show-info' ? 'none' : 'show-info'
                    playSfx(next === 'show-info' ? 'on' : 'off')
                    setOverlay(next)
                  }}
                  className="flex items-center gap-1 group"
                >
                  <img
                    src={
                      overlay === 'show-info'
                        ? '/imgs/tv_button_on.svg'
                        : '/imgs/tv_button_off.svg'
                    }
                    alt=""
                    aria-hidden
                    className="object-contain object-left select-none"
                    style={{ width: '27.2cqi', height: '24.85cqi' }}
                  />
                  <span
                    className="text-black"
                    style={{
                      fontFamily: 'var(--font-intro, "Gooper Trial"), serif',
                      fontWeight: 700,
                      fontSize: '9cqi',
                      lineHeight: 1.1875,
                      letterSpacing: 0,
                    }}
                  >
                    Show info
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = overlay === 'schedule' ? 'none' : 'schedule'
                    playSfx(next === 'schedule' ? 'on' : 'off')
                    setOverlay(next)
                  }}
                  className="flex items-center gap-1 group"
                >
                  <img
                    src={
                      overlay === 'schedule'
                        ? '/imgs/tv_button_on.svg'
                        : '/imgs/tv_button_off.svg'
                    }
                    alt=""
                    aria-hidden
                    className="object-contain object-left select-none"
                    style={{ width: '27.2cqi', height: '24.85cqi' }}
                  />
                  <span
                    className="text-black"
                    style={{
                      fontFamily: 'var(--font-intro, "Gooper Trial"), serif',
                      fontWeight: 700,
                      fontSize: '9cqi',
                      lineHeight: 1.1875,
                      letterSpacing: 0,
                    }}
                  >
                    Schedule
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('on')
                    // Mobile: same as "Tap to watch" — open the immersive
                    // (true-fullscreen) player. Desktop: native fullscreen set.
                    if (isMobile) enterImmersive()
                    else handleFullscreen()
                  }}
                  className="flex items-center gap-1 group"
                >
                  <img
                    src={
                      isFullscreen
                        ? '/imgs/tv_button_on.svg'
                        : '/imgs/tv_button_off.svg'
                    }
                    alt=""
                    aria-hidden
                    className="object-contain object-left select-none"
                    style={{ width: '27.2cqi', height: '24.85cqi' }}
                  />
                  <span
                    className="text-black"
                    style={{
                      fontFamily: 'var(--font-intro, "Gooper Trial"), serif',
                      fontWeight: 700,
                      fontSize: '9cqi',
                      lineHeight: 1.1875,
                      letterSpacing: 0,
                    }}
                  >
                    Fullscreen
                  </span>
                </button>
              </div>

              {/* Volume slider — meter is the housing; the bar acts as a CSS
                  mask over a black fill that grows up with volume; the switch
                  is the knob that travels vertically. Sizes are %-of-panel. */}
              <div
                ref={volumeMeterRef}
                className="absolute cursor-pointer select-none"
                style={{
                  left: '50%',
                  top: '60%',
                  transform: 'translateX(-50%)',
                  width: '20.05cqi',
                  height: '65.69cqi',
                  touchAction: 'none',
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  isDraggingVolume.current = true
                  const next = updateVolumeFromPointer(e.clientY)
                  if (next != null) unmuteDesktopForVolume(next)
                }}
                onPointerMove={(e) => {
                  if (!isDraggingVolume.current) return
                  updateVolumeFromPointer(e.clientY)
                }}
                onPointerUp={(e) => {
                  isDraggingVolume.current = false
                  e.currentTarget.releasePointerCapture(e.pointerId)
                  // A drag that started at the bottom (volume 0) and was pulled
                  // up didn't unmute on pointerdown; pointerup is also a user
                  // gesture, so catch it here.
                  const next = updateVolumeFromPointer(e.clientY)
                  if (next != null) unmuteDesktopForVolume(next)
                }}
                onPointerCancel={() => {
                  isDraggingVolume.current = false
                }}
              >
                {/* Bar: positioned inside the meter, narrower than it.
                    Used as a CSS mask — the bar's shape carves out the visible
                    area of the black volume fill underneath. */}
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: '51%',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: `calc(${(8.443 / 33.882) * 100}% + 2px)`,
                    height: `${(104.545 / 111.022) * 100}%`,
                    maskImage: 'url(/imgs/tv_volume_bar.svg)',
                    maskSize: '100% 100%',
                    maskRepeat: 'no-repeat',
                    WebkitMaskImage: 'url(/imgs/tv_volume_bar.svg)',
                    WebkitMaskSize: '100% 100%',
                    WebkitMaskRepeat: 'no-repeat',
                  }}
                >
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-black"
                    style={{ height: `${volume * 100}%` }}
                  />
                </div>

                {/* Meter — the housing chrome, sits above the bar/fill */}
                <img
                  src="/imgs/tv_volume_meter.svg"
                  alt=""
                  aria-hidden
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />

                {/* Switch — the knob, slides up/down with volume.
                    Switch is wider than the meter (overhangs sides). Height is
                    24% of meter height; travel range is (100% − 24%) = 76%. */}
                <img
                  src="/imgs/tv_volume_switch.svg"
                  alt=""
                  aria-hidden
                  className="absolute pointer-events-none"
                  style={{
                    width: `${(38.308 / 33.882) * 100}%`,
                    left: '50%',
                    top: `${(1 - volume) * (100 - (26.619 / 111.022) * 100)}%`,
                    transform: 'translateX(-50%)',
                  }}
                  draggable={false}
                />
              </div>

              {/* Volume label — sits below the meter, centered horizontally
                  with it. Font size in cqi so it scales with the panel. */}
              <div
                className="absolute text-black text-center"
                style={{
                  left: '50%',
                  top: '90%',
                  transform: 'translateX(-50%)',
                  fontFamily: 'var(--font-intro, "Gooper Trial"), serif',
                  fontWeight: 700,
                  fontSize: '9cqi',
                  lineHeight: 1.1875,
                  letterSpacing: 0,
                }}
              >
                Volume
              </div>
            </div>
          </div>

          {/* TV junkies flanking the set's base — coloured in dark mode,
              monochrome (grayscale) in light mode. Decorative + non-interactive.
              Positions are %-based so they scale with the TV; nudge to taste.
              Hidden in fullscreen so only the TV set shows. */}
          {!isFullscreen && (
            <>
              <img
                src="/animations/tv-junkie-2.png"
                alt=""
                aria-hidden
                className="absolute z-20 pointer-events-none select-none light:grayscale"
                style={{ left: '-4%', bottom: '-2%', width: '15%', maxWidth: 'none' }}
              />
              <img
                src="/animations/tv-junkie.png"
                alt=""
                aria-hidden
                className="absolute z-20 pointer-events-none select-none light:grayscale"
                style={{ right: '-4%', bottom: '-2%', width: '12%', maxWidth: 'none' }}
              />
            </>
          )}
        </div>
      </div>

      {/* Controls + status — sit below the TV on every breakpoint */}
      <div className="w-full flex flex-col gap-3">
        {/* "On now / Up next" status bar hidden per request. */}
      </div>

      {/* ── Mobile immersive view ────────────────────────────────────────────
          Full-bleed video + minimal touch controls + rotate hint. On Android
          this element is put into TRUE device fullscreen (see enterImmersive),
          so the controls/overlay screens sit inside the fullscreen element and
          render over the video. iPhone Safari can't element-fullscreen, so it
          degrades to a CSS fixed overlay filling the browser viewport instead. */}
      {immersive && (
        <ImmersivePlayer
          containerRef={overlayRef}
          volume={volume}
          onVolumeChange={setVolume}
          offlineLabel={offlineLabel}
          offlineMessage={offlineMessage}
          isIphone={isIphone}
          initialMuted={Boolean(supportsElementFs)}
          isPortrait={isPortrait}
          overlay={overlay}
          setOverlay={setOverlay}
          currentShow={currentShow}
          schedule={schedule}
          scheduleCurrentIndex={scheduleCurrentIndex}
          portraitBehavior="letterbox"
          contentAspect={nowPlaying.current?.aspect ?? null}
          contentDims={
            nowPlaying.current?.srcWidth && nowPlaying.current?.srcHeight
              ? { width: nowPlaying.current.srcWidth, height: nowPlaying.current.srcHeight }
              : null
          }
          onExit={exitImmersive}
        />
      )}
    </div>
  )
}
