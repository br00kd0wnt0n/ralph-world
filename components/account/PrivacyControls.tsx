'use client'

import { useState, useTransition } from 'react'
import { newsletterHref } from '@/lib/newsletter'
import { trackEvent } from '@/lib/gtm-client-init'

interface PrivacyControlsProps {
  initialMarketingOptIn: boolean
}

/**
 * Member-portal privacy controls — Task 3.10.
 *
 * - Ralph newsletter: a link to Substack, where the newsletter now lives.
 *   Members who ticked the old ralph.world opt-in can still withdraw it
 *   (POST /api/account/marketing-opt-in { granted: false }), so the stored
 *   consent never outlives their wishes. There's no way to opt in here any
 *   more: sign-up happens on Substack.
 * - Download my data button (GET /api/account/export — browser saves JSON)
 * - Delete account button with two-step confirmation
 *
 * All three are GDPR / UK GDPR rights endpoints. The component is
 * deliberately separate from AccountPreferences so the rights surface
 * is visually grouped (and discoverable) rather than buried.
 */
export default function PrivacyControls({
  initialMarketingOptIn,
}: PrivacyControlsProps) {
  const [marketingOptIn, setMarketingOptIn] = useState(initialMarketingOptIn)
  const [marketingBusy, setMarketingBusy] = useState(false)
  const [marketingError, setMarketingError] = useState<string | null>(null)
  const [marketingSavedAt, setMarketingSavedAt] = useState<Date | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deletePending, startDelete] = useTransition()
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function withdrawMarketing() {
    if (marketingBusy) return
    setMarketingBusy(true)
    setMarketingError(null)
    try {
      const res = await fetch('/api/account/marketing-opt-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ granted: false }),
      })
      if (!res.ok) {
        setMarketingError('Could not save your preference. Try again.')
      } else {
        setMarketingOptIn(false)
        setMarketingSavedAt(new Date())
      }
    } catch {
      setMarketingError('Network error. Try again.')
    } finally {
      setMarketingBusy(false)
    }
  }

  function downloadData() {
    // Plain anchor navigation triggers the Content-Disposition download.
    window.location.assign('/api/account/export')
  }

  function deleteAccount() {
    if (!confirmDelete) return
    startDelete(async () => {
      setDeleteError(null)
      try {
        const res = await fetch('/api/account/delete', { method: 'POST' })
        if (!res.ok) {
          setDeleteError('Deletion failed. Email hello@ralph.world for help.')
          return
        }
        // Hard navigation so the now-invalid session cookie is forgotten
        // and the next render goes through the unauthenticated tree.
        window.location.assign('/')
      } catch {
        setDeleteError('Network error. Try again or email hello@ralph.world.')
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* Ralph newsletter: on Substack, so this is a link out. */}
      <div>
        <p className="text-black light:text-white text-sm font-bold">Ralph newsletter</p>
        <p className="text-black/70 light:text-white/70 text-xs font-semibold mt-0.5">
          Pop culture in your inbox twice a week. It&apos;s on Substack, separate from your
          Ralph account, so you sign up and unsubscribe there.
        </p>
        <a
          href={newsletterHref('account')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('newsletter_click', { placement: 'account' })}
          className="inline-block mt-2 text-sm font-bold text-ralph-pink underline hover:opacity-70 transition-opacity"
        >
          Get the newsletter on Substack
          <span className="sr-only"> (opens in a new tab)</span>
        </a>

        {/* Only for members who ticked the old ralph.world opt-in. */}
        {marketingOptIn && (
          <p className="text-black/70 light:text-white/70 text-xs font-semibold mt-3">
            You asked for Ralph emails here before the newsletter moved to Substack.{' '}
            <button
              type="button"
              onClick={withdrawMarketing}
              disabled={marketingBusy}
              className="underline hover:text-ralph-pink transition-colors disabled:opacity-60"
            >
              Withdraw that request
            </button>
          </p>
        )}
        <p className="text-xs font-semibold mt-2 min-h-[1rem]" aria-live="polite">
          {marketingError ? (
            <span className="text-red-600">{marketingError}</span>
          ) : marketingSavedAt ? (
            <span className="text-black/60 light:text-white/60">
              Withdrawn{' '}
              {marketingSavedAt.toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          ) : null}
        </p>
      </div>

      {/* Your data — collapsed by default so it doesn't dominate the page,
          but discoverable so we still satisfy UK GDPR Art. 15 transparency. */}
      <details className="pt-5 border-t border-black/10 light:border-white/10 group">
        <summary className="text-black light:text-white text-sm font-bold cursor-pointer list-none flex items-center gap-2 hover:text-ralph-pink transition-colors">
          <span className="inline-block transition-transform group-open:rotate-90">
            ›
          </span>
          Your data
        </summary>
        <div className="mt-2 pl-4">
          <p className="text-black/70 light:text-white/70 text-xs font-semibold mb-2">
            Export a JSON file with the personal data Ralph holds about you (UK
            GDPR Art. 15). For data held by Stripe / Shopify / Sentry / Resend,{' '}
            <a
              href="mailto:hello@ralph.world?subject=Data%20export%20request"
              className="underline text-ralph-pink light:text-white hover:opacity-80"
            >
              email us
            </a>
            .
          </p>
          <button
            type="button"
            onClick={downloadData}
            className="rounded-full border-2 border-black/30 light:border-white/30 px-4 py-1.5 text-sm text-black light:text-white hover:border-black light:hover:border-white transition-colors"
            style={{ fontFamily: "'Gooper Trial', serif", fontWeight: 600 }}
          >
            Download as JSON
          </button>
        </div>
      </details>

      {/* Delete account */}
      <div className="pt-5 border-t border-black/10 light:border-white/10">
        <p className="text-red-600 text-sm font-bold">Delete account</p>
        <p className="text-black/70 light:text-white/70 text-xs font-semibold mt-0.5 mb-3">
          Removes your account, profile, and most associated data. Records we
          must keep for legal/financial reasons (consent log,
          subscription/order history) are retained but unlinked from your
          identity. This action cannot be undone.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="rounded-full border-2 border-red-300 px-4 py-1.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
            style={{ fontFamily: "'Gooper Trial', serif", fontWeight: 600 }}
          >
            Delete my account…
          </button>
        ) : (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3">
            <p className="text-red-700 text-xs font-semibold mb-3">
              Are you sure? This is permanent.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={deleteAccount}
                disabled={deletePending}
                className="rounded-full bg-red-600 text-white px-4 py-1.5 text-sm hover:bg-red-700 transition-colors disabled:opacity-60"
                style={{ fontFamily: "'Gooper Trial', serif", fontWeight: 600 }}
              >
                {deletePending ? 'Deleting…' : 'Yes, delete my account'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deletePending}
                className="rounded-full border-2 border-black/30 light:border-white/30 px-4 py-1.5 text-sm text-black light:text-white hover:border-black light:hover:border-white"
                style={{ fontFamily: "'Gooper Trial', serif", fontWeight: 600 }}
              >
                Cancel
              </button>
            </div>
            {deleteError && (
              <p className="text-red-600 text-xs font-semibold mt-2">{deleteError}</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
