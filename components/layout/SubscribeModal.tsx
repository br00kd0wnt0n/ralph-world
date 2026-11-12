'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { resolveSectionTheme } from '@/lib/section-themes'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { useSiteCopy } from './SiteCopyContext'

interface SubscribeModalProps {
  isOpen: boolean
  onClose: () => void
  themeKey?: string
  /** Where to send the user after OAuth completes (in-site path). Defaults
   * to /account so they land on their new subscription page. Pass the
   * current path from gated surfaces (article overlays, paid content) so
   * users return to what they were reading. */
  returnTo?: string
}

// The modal is now a lightweight upsell shortcut — buttons route the
// user to /join-ralph (the canonical signup flow) with their chosen
// tier pre-selected, rather than triggering OAuth directly.

export default function SubscribeModal({
  isOpen,
  onClose,
  themeKey,
  returnTo,
}: SubscribeModalProps) {
  const router = useRouter()
  const copy = useSiteCopy()
  // Fallbacks match the pre-CMS on-screen strings so any missing key
  // (context outside the provider, DB missing, etc.) renders the same
  // thing users saw before this component became CMS-driven.
  const heading = copy?.subscribe_heading ?? 'JOIN RALPH'
  const freeHeading =
    copy?.subscribe_free_heading ?? 'Experience pop culture for the fun of it.'
  const freeBody =
    copy?.subscribe_free_body ??
    "For the princely sum of just your email address, you can enjoy access to all our editorial content, buy tickets to one of our amazing IRL events and much more. Sounds good, right? Then what's stopping you?"
  const freeCta = copy?.subscribe_free_cta ?? 'Hook me up for free'
  const paidHeading =
    copy?.subscribe_paid_heading ?? 'Prefer your culture more hands-on?'
  const paidBody =
    copy?.subscribe_paid_body ??
    "Then you need a bit of The Ralph™ in your life. For just £3 a month you'll get our quarterly fun, glossy mag straight through your letterbox, plus everything else Ralph World has to offer."
  const paidCta = copy?.subscribe_paid_cta ?? 'Join for £3 per month'
  const smallprint =
    copy?.subscribe_paid_smallprint ??
    'Billed monthly at £3. Includes VAT and UK postage for the quarterly magazine.'

  // Render "JOIN RALPH"-style two-word headings with a line break between
  // the words for the poster feel. Single-word or multi-word headings
  // render flat.
  const headingWords = heading.trim().split(/\s+/)
  const headingLines =
    headingWords.length === 2 ? headingWords : [heading]

  // Theme comes from Site Copy → Subscribe Modal → Theme (a `themeKey`
  // prop still wins, for one-off overrides). Default (ralph-purple) keeps
  // the hard-coded #0F0420 palette the embedded SVG illustrations are
  // matched to. Any other theme recolours the top canvas: background, arch
  // fill, close button and placeholders all follow it, so the light
  // swatches (Ivory, Cream) don't leave a white close button on white.
  const theme = resolveSectionTheme(
    'subscribe_modal',
    themeKey ?? copy?.subscribe_modal_theme
  )
  const isDefault = theme.key === 'ralph-purple'
  const canvasBg = isDefault ? '#0F0420' : theme.bg
  const canvasText = isDefault ? '#FFFFFF' : theme.text
  const trapRef = useFocusTrap<HTMLDivElement>(isOpen)

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleEsc)
      return () => window.removeEventListener('keydown', handleEsc)
    }
  }, [isOpen, onClose])

  function goToJoinRalph(tier: 'free' | 'paid') {
    onClose()
    const sp = new URLSearchParams()
    sp.set('step', '2')
    sp.set('tier', tier)
    if (returnTo) sp.set('returnTo', returnTo)
    router.push(`/join-ralph?${sp.toString()}`)
  }

  if (!isOpen || typeof document === 'undefined') return null

  // Portal to <body> so the modal escapes whatever stacking context it's
  // rendered from: inside Nav it tied with the header (z-50) and lost to the
  // nav bar (z-[70]); inside Lab/TV/Shop it was trapped under PageShift's
  // z-10. z-[150] clears the nav, dropdowns and ArticleOverlay (z-100) while
  // staying under the cookie banner (z-200) and cart drawer (z-300).
  return createPortal(
    <div
      ref={trapRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      className="fixed inset-0 z-[150] overflow-y-auto"
      style={{ backgroundColor: canvasBg, color: canvasText }}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="fixed top-5 right-6 text-2xl opacity-70 hover:opacity-100 transition-opacity z-20"
        style={{ color: canvasText }}
        aria-label="Close"
      >
        &#10005;
      </button>

      {/* Top dark section with characters on the arch */}
      <div className="relative h-[220px] md:h-[280px] overflow-hidden">
        {/* Character placeholders sitting on the arch */}
        <div className="absolute left-[5%] bottom-4 w-20 h-14 bg-current/5 border border-current/20 rounded flex items-center justify-center text-[8px] text-current/40">
          satellite
        </div>
        <div className="absolute left-[25%] bottom-8 w-12 h-20 bg-current/5 border border-current/20 rounded flex items-center justify-center text-[8px] text-current/40">
          alien
        </div>
        <div className="absolute left-[42%] bottom-6 w-20 h-24 bg-current/5 border border-current/20 rounded flex items-center justify-center text-[8px] text-current/40">
          ralph-flag
        </div>
        <div className="absolute right-[22%] bottom-6 w-14 h-20 bg-current/5 border border-current/20 rounded flex items-center justify-center text-[8px] text-current/40">
          char
        </div>
        <div className="absolute right-[5%] bottom-4 w-20 h-12 bg-current/5 border border-current/20 rounded flex items-center justify-center text-[8px] text-current/40">
          ufo
        </div>

        {/* Pink arch at the bottom of the dark section */}
        <svg
          viewBox="0 0 1440 120"
          className="absolute bottom-0 left-0 right-0 w-full"
          preserveAspectRatio="none"
          style={{ height: '100px' }}
        >
          <path
            d="M0,120 L0,80 Q720,-20 1440,80 L1440,120 Z"
            fill={canvasBg}
            stroke="#FF2098"
            strokeWidth="4"
          />
        </svg>
      </div>

      {/* White content area below the arch */}
      <div className="bg-white min-h-[calc(100vh-220px)] md:min-h-[calc(100vh-280px)] px-6 pb-20 relative">
        {/* London globe placeholder bottom-left */}
        <div className="absolute bottom-6 left-6 w-14 h-14 border border-black rounded-full flex items-center justify-center text-[8px] text-gray-500 bg-white">
          london
        </div>

        <div className="max-w-5xl mx-auto pt-10 md:pt-14 grid md:grid-cols-[1fr_1fr] gap-8 md:gap-16 items-start">
          {/* Left: JOIN RALPH + magazine covers */}
          <div className="relative">
            {/* Magazine cover placeholder (left of title) */}
            <div className="absolute -left-2 top-32 hidden md:block pointer-events-none">
              <div className="w-36 h-52 bg-ralph-yellow/40 border border-black rounded flex items-center justify-center text-[10px] text-gray-500 -rotate-6">
                mag cover
              </div>
            </div>

            <h1
              id="subscribe-modal-title"
              className="relative text-6xl md:text-[7rem] font-bold text-black mb-4 z-10 font-[family-name:var(--font-display)] leading-[0.9]"
              style={{ transform: 'rotate(-3deg)' }}
            >
              {headingLines.map((word, i) => (
                <span key={i}>
                  {word}
                  {i < headingLines.length - 1 && <br />}
                </span>
              ))}
            </h1>

            {/* Astronaut/character placeholder */}
            <div className="relative z-10 w-28 h-36 bg-black/5 border border-black/30 rounded flex items-center justify-center text-[10px] text-gray-500 mt-6 ml-auto">
              astronaut
            </div>
          </div>

          {/* Right: tiers */}
          <div className="flex flex-col gap-8 relative pt-4">
            {/* Magazine cover placeholder (right of tiers) */}
            <div className="absolute -right-6 top-2 hidden md:block pointer-events-none">
              <div className="w-28 h-40 bg-ralph-pink/40 border border-black rounded flex items-center justify-center text-[10px] text-gray-500 rotate-6">
                mag cover
              </div>
            </div>

            {/* Free tier */}
            <div className="relative z-10 max-w-md">
              <h3 className="text-lg md:text-xl font-bold text-black mb-2">
                {freeHeading}
              </h3>
              <p className="text-sm text-gray-700 mb-4 leading-relaxed whitespace-pre-line">
                {freeBody}
              </p>
              <button
                onClick={() => goToJoinRalph('free')}
                className="border border-black rounded-md px-5 py-2 text-black font-medium text-sm hover:bg-black hover:text-white transition-colors"
              >
                {freeCta}
              </button>
            </div>

            {/* Paid tier */}
            <div className="relative z-10 max-w-md">
              <h3 className="text-lg md:text-xl font-bold text-black mb-2">
                {paidHeading}
              </h3>
              <p className="text-sm text-gray-700 mb-4 leading-relaxed whitespace-pre-line">
                {paidBody}
              </p>
              <button
                onClick={() => goToJoinRalph('paid')}
                className="border border-black rounded-md px-5 py-2 text-black font-medium text-sm hover:bg-black hover:text-white transition-colors"
              >
                {paidCta}
              </button>
            </div>
          </div>
        </div>

        {/* Fine print */}
        <p className="max-w-5xl mx-auto text-xs text-gray-500 mt-12 md:pl-[55%]">
          {smallprint}
        </p>
      </div>
    </div>,
    document.body
  )
}
