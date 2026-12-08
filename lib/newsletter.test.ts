import { describe, it, expect } from 'vitest'
import { NEWSLETTER_URL, newsletterHref } from './newsletter'

describe('newsletterHref', () => {
  it('points at the Substack sign-up page over https', () => {
    expect(NEWSLETTER_URL).toBe('https://ralphworld.substack.com/subscribe')
    expect(newsletterHref('subscribe').startsWith(`${NEWSLETTER_URL}?`)).toBe(true)
  })

  it('tags the link with the page it came from', () => {
    const url = new URL(newsletterHref('account'))
    expect(url.searchParams.get('utm_source')).toBe('ralph.world')
    expect(url.searchParams.get('utm_medium')).toBe('website')
    expect(url.searchParams.get('utm_content')).toBe('account')
  })
})
