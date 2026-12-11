'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { joinRalphHref } from '@/lib/join-intent'

/**
 * Returns a function for members-only "Sign up" / "Upgrade" buttons.
 * Replaces the old SubscribeModal pop-up: guests go to /join-ralph,
 * signed-in members go to the paid checkout. Pass a magazine article path
 * as `next` to bring a new member back to it after signing up.
 */
export function useJoinRalph() {
  const router = useRouter()
  const { user } = useAuth()
  return useCallback(
    (next?: string | null) => {
      const href = joinRalphHref({ signedIn: !!user, next })
      // The upgrade route redirects to Stripe, so it needs a full load.
      if (href.startsWith('/api/')) window.location.assign(href)
      else router.push(href)
    },
    [router, user]
  )
}
