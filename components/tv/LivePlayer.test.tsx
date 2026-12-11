import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import LivePlayer from './LivePlayer'

// hls.js needs MediaSource, which jsdom lacks; the player's own states are what's under test.
vi.mock('@/hooks/useHls', () => ({
  useHls: () => ({ videoRef: { current: null }, isReady: false, error: null }),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderPlayer() {
  return render(<LivePlayer volume={0.5} onVolumeChange={() => {}} />)
}

describe('LivePlayer loading state', () => {
  it('shows "tuning in", not OFFLINE, while the stream address is still loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    renderPlayer()
    expect(screen.getByText('TUNING IN...')).toBeTruthy()
    expect(screen.queryByText('OFFLINE')).toBeNull()
  })

  it('shows OFFLINE once it knows there is no stream', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ url: null }) })
    )
    renderPlayer()
    await waitFor(() => expect(screen.getByText('OFFLINE')).toBeTruthy())
    expect(screen.queryByText('TUNING IN...')).toBeNull()
  })

  it('mounts the video (still tuning in) once the stream address arrives', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ url: 'https://cdn.example/stream.m3u8' }) })
    )
    const { container } = renderPlayer()
    await waitFor(() => expect(container.querySelector('video')).toBeTruthy())
    expect(screen.queryByText('OFFLINE')).toBeNull()
    expect(screen.getByText('TUNING IN...')).toBeTruthy()
  })
})
