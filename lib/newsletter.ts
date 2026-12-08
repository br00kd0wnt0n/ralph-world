/**
 * The Ralph newsletter lives on Substack (sent twice a week by Josh). We
 * link out to Substack's own sign-up page rather than embedding its form:
 * the embed is an iframe our CSP frame-src blocks, and it would set
 * Substack cookies before the visitor has consented.
 *
 * Sign-ups happen on Substack, so ralph.world stores nothing. The utm_*
 * tags let Substack's stats show which page sent the reader.
 */
export const NEWSLETTER_URL = 'https://ralphworld.substack.com/subscribe'

export type NewsletterPlacement = 'subscribe' | 'account'

export function newsletterHref(placement: NewsletterPlacement): string {
  const params = new URLSearchParams({
    utm_source: 'ralph.world',
    utm_medium: 'website',
    utm_content: placement,
  })
  return `${NEWSLETTER_URL}?${params.toString()}`
}
