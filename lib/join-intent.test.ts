import { describe, it, expect } from 'vitest'
import { parseJoinIntent, parseReturnPath, PAID_CHECKOUT_PATH, joinRalphHref } from './join-intent'

describe('parseReturnPath', () => {
  it('accepts magazine article paths', () => {
    expect(parseReturnPath('/magazine/dressing-and-impressing')).toBe('/magazine/dressing-and-impressing')
  })

  it('rejects anything else', () => {
    for (const bad of [
      'https://evil.com/magazine/x',
      '//evil.com',
      '/magazine',
      '/magazine/',
      '/magazine/x/y',
      '/magazine/x?y=1',
      '/magazine/-x',
      '/account',
      '/magazine/x\\evil',
      null,
      undefined,
      42,
    ]) {
      expect(parseReturnPath(bad)).toBeNull()
    }
  })
})

describe('parseJoinIntent', () => {
  it('accepts only "paid"', () => {
    expect(parseJoinIntent('paid')).toBe('paid')
    expect(parseJoinIntent('free')).toBeNull()
    expect(parseJoinIntent('/evil')).toBeNull()
    expect(parseJoinIntent(null)).toBeNull()
    expect(parseJoinIntent(undefined)).toBeNull()
  })

  it('points at the /account upgrade hand-off', () => {
    expect(PAID_CHECKOUT_PATH).toBe('/account?upgrade=paid')
  })
})

describe('joinRalphHref', () => {
  it('sends guests to /join-ralph with the article to come back to as next=', () => {
    const href = joinRalphHref({ signedIn: false, next: '/magazine/cover-story' })
    expect(href).toBe('/join-ralph?next=%2Fmagazine%2Fcover-story')
    expect(new URLSearchParams(href.split('?')[1]).get('next')).toBe('/magazine/cover-story')
  })

  it('drops next= that is not a magazine article (no open redirect)', () => {
    expect(joinRalphHref({ signedIn: false, next: 'https://evil.example' })).toBe('/join-ralph')
    expect(joinRalphHref({ signedIn: false, next: '/magazine' })).toBe('/join-ralph')
    expect(joinRalphHref({ signedIn: false })).toBe('/join-ralph')
  })

  it('sends signed-in members straight to the paid checkout', () => {
    expect(joinRalphHref({ signedIn: true, next: '/magazine/cover-story' })).toBe('/api/account/upgrade')
  })
})
