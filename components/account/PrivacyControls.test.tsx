import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import PrivacyControls from './PrivacyControls'

vi.mock('@/lib/gtm-client-init', () => ({ trackEvent: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('PrivacyControls newsletter', () => {
  it('links to the Substack sign-up page in a new tab, with no opt-in switch', () => {
    render(<PrivacyControls initialMarketingOptIn={false} />)
    const link = screen.getByRole('link', { name: /get the newsletter on substack/i })
    expect(link.getAttribute('href')).toBe(
      'https://ralphworld.substack.com/subscribe?utm_source=ralph.world&utm_medium=website&utm_content=account'
    )
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.queryByRole('button', { name: /withdraw/i })).toBeNull()
  })

  it('lets a member who opted in on ralph.world withdraw it', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    render(<PrivacyControls initialMarketingOptIn />)

    fireEvent.click(screen.getByRole('button', { name: /withdraw that request/i }))

    await waitFor(() => expect(screen.getByText(/^Withdrawn/)).toBeTruthy())
    expect(fetchMock).toHaveBeenCalledWith('/api/account/marketing-opt-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ granted: false }),
    })
    expect(screen.queryByRole('button', { name: /withdraw that request/i })).toBeNull()
  })

  it('keeps the withdraw button and shows an error if saving fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    render(<PrivacyControls initialMarketingOptIn />)

    fireEvent.click(screen.getByRole('button', { name: /withdraw that request/i }))

    await waitFor(() => expect(screen.getByText(/could not save/i)).toBeTruthy())
    expect(screen.getByRole('button', { name: /withdraw that request/i })).toBeTruthy()
  })
})
