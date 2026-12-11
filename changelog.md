# Changelog: ralph-world

All notable changes documented here, organised by session. Most recent on top.

---

## 2026-12-11 — Members-only buttons go to /join-ralph; TV no longer flashes OFFLINE while loading; site styling sweep

**Join buttons (012b52d, live).** "Sign up to read" on the magazine cover
story opened `SubscribeModal`, a wireframe "JOIN RALPH" pop-up that was
never finished (grey placeholder boxes labelled satellite, alien, ufo,
mag cover and so on). It had gone live without a flag.
- `SubscribeModal.tsx` is deleted. Members-only buttons now go to
  /join-ralph instead.
- `joinRalphHref({ signedIn, next })` in `lib/join-intent.ts`: guests go to
  `/join-ralph?next=<path>`, signed-in users go straight to
  `/api/account/upgrade` (Stripe checkout). `next` goes through
  `parseReturnPath`, so only `/magazine/<slug>` is kept.
- `hooks/useJoinRalph.ts` wraps it for client components. Used by
  MagazineClient (the cover story passes its own path, so new members land
  back on the article), EventsClient, RalphTVClient, LabClient and
  ShopClient. Nav's `?subscribe=1` now redirects to /subscribe.
- Fixes the `returnTo` vs `next=` mismatch: the old pop-up sent a param
  /join-ralph never read.
- Still to tidy: comments mentioning SubscribeModal in
  `app/api/account/upgrade/route.ts`, `app/account/page.tsx`,
  `SiteCopyContext.tsx` and `hooks/useFocusTrap.ts`; the CMS Site Copy
  `subscribe_*` fields are now unused.

**TV loading state (54617c3, live).** /tv showed OFFLINE for a moment
before the stream started, for two reasons:
- The TV set showed its offline screen until the first relay-status check
  came back. `TVSet` now has a `loading` screen state: static with
  "TUNING IN…".
- `LivePlayer` showed OFFLINE while it fetched the stream address. New
  `useRelayUrlState()` returns `{ url, loading }` (`useRelayUrl()` still
  returns just the URL); the player shows "TUNING IN..." until it arrives.
- `useLiveStatus` stayed loading forever if relay-status returned an
  error. It now stops loading, so the TV settles on OFFLINE.
- Tests: `components/tv/LivePlayer.test.tsx` (loading, offline, stream
  found) and 3 `joinRalphHref` tests. 320 tests pass; tsc is clean.
- Live check: TUNING IN at 0.0s, playing by 0.8s, no OFFLINE.

**Styling sweep (live site, 1440px and 375px).** Checked for broken
images, failed requests, horizontal scroll and placeholder text across the
main pages, overlays, basket, mobile menu, cookie banner and 404. Nothing
else broken. Not checked: /issue9 (writes `page_visits`), /account and
signed-in states. Open:
- /events says "Check below for the latest events" but lists none (last
  event 6 Aug 2026). May be the date filter bug Josh is looking at.
- On mobile the TV artwork is cut off at the edges, with a large white gap
  above the footer. Needs a design look.
- `FloatingCharacter`, `MagazineHero` and `EventsHero` are placeholder
  components. Unused, but they must not go live without a flag.

---

## 2026-12-08 — Newsletter moves to Substack; privacy page updated; competition prize code

**Newsletter link (37fd24c, live).** The newsletter is now on Substack
(ralphworld.substack.com) and is sent twice a week by Josh. Vicky has
turned Mailchimp off in Shopify. ralph.world's Mailchimp code was always in
dry-run, so nothing was ever synced from the site.
- `lib/newsletter.ts`: `NEWSLETTER_URL` and `newsletterHref(placement)`,
  which adds `utm_source=ralph.world`, `utm_medium=website` and
  `utm_content=subscribe|account`. It links to Substack instead of embedding
  it, because CSP `frame-src` blocks the iframe and the embed would set
  Substack cookies before consent.
- /subscribe: a "The Ralph newsletter" section below the tier cards, shown
  in every member state. Clicks send a `newsletter_click` event.
- Account page (`PrivacyControls`): the marketing switch is replaced by a
  "Get the newsletter on Substack" link. People who opted in on ralph.world
  see "You asked for Ralph emails here before the newsletter moved to
  Substack" and a Withdraw link, which POSTs `granted:false` to
  `/api/account/marketing-opt-in`.
- Tests: `lib/newsletter.test.ts` and `PrivacyControls.test.tsx`. 314 tests
  pass; tsc and eslint are clean. Checked in preview at desktop and mobile
  widths, and on the live /subscribe after the deploy.

**Privacy page (production DB edit, `legal_pages` slug `privacy`).** Edited
directly in the database, like the 10 Nov edit. `legal_policy_version` was
not bumped, so the cookie banner doesn't ask everyone again. Last updated
now shows 8 December 2026 (`last_updated_override`). The old text was kept
in case it's needed.
- Data table: the opt-in row is now "Newsletter opt-in flag + consent log
  (if you opted in on ralph.world)". It says we record the request and add
  the email address to our Substack list.
- Processors and international transfers: Mailchimp replaced by Substack,
  with a link to substack.com/privacy.
- Withdrawing consent: unsubscribe link in any newsletter email, Withdraw
  on the account page for ralph.world opt-ins, or "Cookie preferences" in
  the footer.
- The `/api/revalidate` call returned 400, but the live page already showed
  the new text.

**ralph.world opt-ins for Substack.** 11 external accounts have opted in
(the "15" given before included 4 team accounts). All 11 have a consent log
grant and none have withdrawn. They agreed to "the Ralph newsletter", so
adding them to Substack is covered now that the privacy page names it. On
8 Dec the 11 were exported to a local CSV (email and name only) for Josh to
import. The list isn't stored in the repo.

**Getting new sign-ups to Substack.** Substack has no API for adding
subscribers.
- People who use the link sign up on Substack themselves.
- People who tick the box at Shopify checkout: Vicky exports them and Josh
  imports them. The export should include only customers whose email
  marketing status is "Subscribed".
- Josh found that Substack refuses to manually add anyone who unsubscribed
  from the publication. That doesn't cover Shopify or Mailchimp unsubscribes
  or ralph.world withdrawals, so those must be left out of each export.
- The ralph.world opt-in has never set Shopify email consent.
- Vicky has added a "Join Ralph World" card linking to /subscribe to the
  Shopify order confirmation email. People who unticked marketing at
  checkout can't be sent marketing emails (PECR).

**Not done yet**
- After Josh's import, the account page Withdraw link still only updates
  our database; it doesn't take anyone off Substack. Once the import is done,
  change the account page wording to "use the unsubscribe link in any
  newsletter email" and the privacy page's withdrawal line to match. Until
  then, check for withdrawals before any further export.
- Vicky's Shopify store privacy policy draft: name Ralph Creative Ltd, add a
  line about adding opt-ins to Substack, remove the SMS section.
- Check whether Substack's reports show the utm tags.

**Competition prize (Stripe dashboard, 2 Dec, no code change).** Coupon
"Competition prize – 12 months free print": 100% off for 12 months on the
Ralph Magazine Subscription only. It has one promotion code, which can be
used once and expires 5 Jan 2027. Vicky is sending the winner the code.
Checkout already accepts promotion codes (ac2720b).
- No card is needed at checkout. After 12 months the £3 charge fails, the
  account drops to free straight away (`handleSubscriptionUpdated`), and
  Stripe cancels the subscription after 15 days.
- Not checked: whether the billing portal lets the winner add a card.
  Redeeming a 100%-off code and the £0 receipt are untested.
- Reporting: the winner counts as a paid subscriber with £0 invoices. Sum
  `amount_paid`; don't count subscriptions × £3.

---

## 2026-11-30 — w/c 23 Nov report, dashboard update and formula fixes, corrections to the 24 Nov entry

**No code changes.** Reporting from `page_visits`, `profiles`, `audit_log`
and `stripe_events`. Orders, revenue and ad spend are from the dashboard.

**Issue 9 page visits, w/c 23 Nov: 706**, down 29% from 989. These are page
loads, not people.
- Paid: 660, down from 919 (Meta 441, TikTok 219).
- Organic: 21 (Meta 14, direct 6, Google 1). Untagged "internal": 21.
- Unfilled macros: 4 visits on 27 Nov from Instagram, with the literal text
  `{{ad.name}}` and `{{site_source_name}}`. The counter marks them paid
  (`utm_medium=paid_social`), but they're left out of the 660 because they
  can't be confirmed as ad clicks. Vicky to check where that link is used.

| Ad | Meta | TikTok |
|---|---|---|
| Static | 307 | 0 |
| Inside stop motion | 0 | 97 |
| Unboxing | 70 | 78 |
| No context | 61 | 3 |
| Inside from above | 3 | 40 |
| No usable name | 0 | 1 |

**Sign-ups, sales and spend**
- Registrations: 12 external, 0 team. 2 came from the Meta Static ad and 10
  came via /join-ralph with no UTMs. A 13th attributed sign-up has no
  account now, so it isn't counted.
- Stripe: 0 new subscriptions and 1 renewal, £3. 12 active at the end of
  Sunday (2 team). One more joined on Mon 30 Nov, which falls in the next
  week.
- Issue 9 orders: 8 (17 the week before), £73.32.
- Ad spend: £572.12 (£552.67 the week before). Cost per paid visit: £0.87
  (was £0.60). Return on ad spend: 0.13x (was 0.25x).
- The Ad log shows 0 orders from TikTok ads. Cookie acceptance among paid
  visitors who saw the banner: Meta 93 of 378 (25%), TikTok 1 of 218. The
  pixel may be missing TikTok sales, so check Shopify before deciding on
  spend.

**Not fixed**
- `utm_source=th` (Threads) is stored as "other", not Meta. Check "other"
  visits before leaving them out as scanners.
- One paying subscriber has no `subscription_current_period_end`. Their
  `invoice.paid` and `checkout.session.completed` events (18 Nov) arrived
  in the same minute, so event order may be the cause. They may also have
  missed the receipt email. Neither has been investigated.

**Dashboard inputs**, filled by Claude on the user's request and read back
afterwards. Only input cells were changed in this step. The formula fixes
below came later.

| Cell | Metric | Value |
|---|---|---|
| Tracking I6 | Registrations | 12 |
| Tracking I17 | New subscriptions | 0 |
| Tracking I18 | Subscription revenue | £3 |
| Tracking I19 | Active subscribers | 12 |
| Tracking I61 | Issue 9 page visits | 706 (was 985, the w/c 16 Nov figure) |
| Tracking H61 | Issue 9 page visits, w/c 16 Nov | 989 (was 985) |
| Ad log G25 | Meta Static registrations, w/c 16 Nov | 1 |
| Ad log G33 | Meta Static registrations, w/c 23 Nov | 2 |

H7 and I7 now calculate as 1 and 2, and I62 as 1.7%.

**Dashboard formulas**, fixed by Claude later the same day on the user's
request. The formulas and results were read back, with no errors.
- The Total column (J) left out w/c 23 Nov. Changed `SUM(D:H)` to
  `SUM(D:I)` in rows 6–10, 17–18, 25–27, 33–35, 41–43, 49–58, 61, 65 and
  71. Rows 65 (Ralph comments/DMs) and 71 (emails sent) weren't on the
  list given to the user first, but had the same problem. Their totals
  didn't change (26 and 0). Rows 13–16 were already right.
- I20:I22 were blank and now have formulas: total revenue £76.32, average
  order value £9.17, return on ad spend 0.13x.

| Total (column J) | Before | After |
|---|---|---|
| Registrations | 46 | 58 |
| Registrations from Meta ads | 3 | 5 |
| Subscription revenue | £42.00 | £45.00 |
| Total revenue | £741.97 | £744.97 |
| Meta spend | £1,810.16 | £2,172.25 |
| TikTok spend | £777.94 | £987.97 |
| Page visits | 1,429 | 2,135 |
| Visit-to-registration rate | 3.2% | 2.7% |
| Return on ad spend | 0.24x | 0.20x |

When a new week is added just before Total, check that the totals include
it and copy the formulas in rows 20–22 across.

**Dashboard, still open**
- TikTok's w/c 9 Nov Ad log rows still duplicate w/c 2 Nov. TikTok's
  spend, impressions and clicks to date, and the 0.20x total return on ad
  spend, are provisional until that's corrected.
- Total revenue leaves out £145.30 from other issues, as it did before
  the fix. Including it would make total return on ad spend about 0.24x.
  It may be deliberate, so check with Dave. Not changed.
- TikTok followers for w/c 23 Nov (846) match the week before exactly.
  Edie to check. Instagram matched too at first, but now shows 8,979 (was
  8,962). Claude didn't make that edit, and who did isn't known.

**Corrections to the 24 Nov entry** (edited in place below)
- Visits were 989, not 985. The 4 "other" visits were called scanners
  without being checked. 3 were tagged Threads ad clicks and 1 came from
  Reddit.
- The drop from 9.0% to 0.9% was wrongly put down to paid traffic only now
  being counted. The counter already counted everyone, but w/c 9 Nov was a
  part week.
- 81 TikTok visits had no usable ad name (the report sent to the user said
  "about 100"). For Meta it was 14, not 31, because 17 were also counted
  under Static.

---

## 2026-11-27 — Promotion codes at checkout (competition prize); Substack embed checked

### Promotion codes: ac2720b, live 27 Nov
**Why:** a competition prize of 12 months of the £3 subscription for one
winner (Josh's question, length and winner count confirmed by Vicky).
Checkout had promotion codes off, and the CMS can't grant paid access.

- `lib/stripe/checkout.ts`
  - `allow_promotion_codes: true`, reversing the v1 default in
    `docs/phase-2-plan.md`. Everyone now sees the promotion code option at
    the £3 checkout. Codes are only made by hand in the Stripe dashboard.
  - `payment_method_collection: 'if_required'`. Normal £3 sign-ups still pay
    by card. A 100%-off code should let the winner skip the card.
- Subscription receipt email (`lib/stripe/webhook-handlers.ts`,
  `lib/email/send.ts`, `components/emails/SubscriptionReceipt.tsx`)
  - It always said "£3.00/month". It now uses `invoice.amount_paid`.
  - When that is £0 (new `free` prop), it says the subscription is free with
    their code and leaves out the next billing date.
- A dashboard-created subscription was ruled out: the shipping address and
  the Shopify address sync come from `checkout.session.completed`, which
  only fires for Checkout.

**Checks**
- 309 tests pass (2 new, for the receipt amount and the free receipt; the
  checkout test was updated). Type check clean.
- No Stripe test keys locally, so there was no test-mode checkout.
- First live checkout after the deploy (30 Nov, 15:45): Stripe recorded
  `allow_promotion_codes: true` and `payment_method_collection:
  if_required`. £3.00 was paid, and both webhook events were processed.
- **Not tested:** redeeming a 100%-off code, checkout without a card, the
  £0 receipt as sent, and what happens when the 12 months end. With no card
  on file the first full-price invoice should fail and go through the
  existing payment-failed / subscription-deleted handling. When it's
  cancelled depends on the Stripe account's failed-payment settings, which
  haven't been checked. The team note says it "ends on its own", so check
  those settings before the competition terms are final. If the winner does
  save a card, the subscription will renew at £3.

**Still to do (in Stripe, by the team):** create the coupon (100% off,
repeating, 12 months, subscription product only) and a promotion code
(1 redemption, with an expiry date). Not created by Claude.

**Reporting:** £0 invoices also arrive as `invoice.paid`, so sum
`amount_paid` for subscription revenue. Don't count events × £3. The winner
will count as `tier='paid'` in active subscribers.

A note for the team was drafted (how the prize works, points for the terms).

### Substack embed: checked, nothing changed on the site
Josh sent the embed code for `ralphworld.substack.com`.
- The quote marks had been turned into curly quotes, which breaks the
  iframe. A clean copy was provided for Shopify.
- `/embed` returns `ab_experiment_sampled` and `ab_testing_id` (both one
  year) and Cloudflare's `__cf_bm` in its response, before any cookie
  choice. Checked with curl, not in a browser.
- Recommended for ralph.world: link to `ralphworld.substack.com/subscribe`
  instead of embedding. An embed would also need a CSP `frame-src` change
  and consent gating.
- **Waiting on the user's go-ahead:** the privacy policy wording (Mailchimp
  to Substack), newsletter links on /subscribe and the account page
  (replacing the opt-in toggle), and a CSV of the 15 opted-in profiles,
  minus team accounts, to import into Substack.

---

## 2026-11-24 — w/c 16 Nov visit report, dashboard update, ad names, Substack and prize questions

**No code changes.** Reporting and advice only, from `page_visits`,
`profiles`, `audit_log` and `stripe_events`.

**Corrected 30 Nov:** the visit total, the Meta/TikTok and ad breakdowns,
and the explanation for the drop in H62. See the 30 Nov entry.

**Issue 9 page visits, w/c 16 Nov: 989** (first reported as 985). The
w/c 9 Nov figure of 200 is a part week: the counter started on Tue 10 Nov
at 21:15.
- Paid: 919 (Meta 583, TikTok 336). Meta includes 3 tagged Threads clicks
  stored as "other", and 1 Meta-named ad visit stored as "internal".
- Organic: 39 (Meta 23, direct 12, Google 3, Reddit 1).
- Untagged "internal": 31, down from 154, so the ad-link leak is mostly
  closed.
- Busiest day: Thu 19 Nov, 195 paid visits. Weekends ran at about 100 a day.

**By ad (`utm_content`)**

| Platform | Ad | Visits |
|---|---|---|
| Meta | Static | 403 |
| Meta | No context (new) | 101 |
| Meta | Unboxing | 57 |
| Meta | "New Sales ad" (execution unknown) | 14 |
| Meta | Inside from above | 8 |
| TikTok | Inside stop motion | 100 |
| TikTok | Unboxing | 96 |
| TikTok | Inside from above | 57 |
| TikTok | No context | 2 |
| TikTok | No usable name | 81 |

Still unnamed or badly formatted:
- TikTok (81): 71 visits with the ad ID `1880849612183889`, 8 with no
  `utm_content`, and 2 with the literal text `__CID_NAME__` (the macro
  wasn't filled in).
- Meta: 14 "New Sales ad" visits can't be matched to an execution. Another
  17 arrived as pre-encoded "RM09_Sales ad – static" and are already
  counted under Static. (The first report double-counted those 17 as
  unnamed, giving 31.)

**Sign-ups and subscriptions, w/c 16 Nov**
- Registrations: 9 external, 0 team, 1 unverified.
  - 6 came via /join-ralph with no UTMs.
  - 2 came via /issue9 with no UTMs.
  - 1 came from a Facebook paid ad, the only one attributable to an ad.
- Stripe: 2 new £3 subscriptions (Mon 16, Wed 18) and 1 renewal (Sun 22).
  £9 in total.
- Active paid profiles: 12, including 2 team accounts.

**Cookie banner, paid visitors:**
- Meta: 23% accepted all (118 of 510 who saw the banner), up from 4% on 16
  Nov alone.
- TikTok: 4 of 335 (1%).

So GA and the TikTok pixel see almost none of the TikTok traffic. The visit
counter is the only reliable count for it.

**Dashboard** (Ralph Issue 9 Tracking, Tracking tab), filled by Claude on
the user's request. Someone had inserted two "Other issues" rows, so the
rows have shifted by 2 since 16 Nov.

| Cell | Metric | Value |
|---|---|---|
| H6 | Registrations | 9 |
| H10 | From email | 0 |
| H17 | New subscriptions | 2 |
| H18 | Subscription revenue | £9 |
| H19 | Active subscribers | 12 |
| H61 | Issue 9 page visits | 985 (corrected to 989 on 30 Nov) |

- The calculated H62 (visit-to-registration rate) reads 0.9%, against 9.0%
  the week before. The two aren't comparable: the 200 visits are a part
  week, but the 18 registrations cover the whole week, so 9.0% is too high.
  The 200 already included 154 untagged visits.
- H7 (Meta registrations) showed 0 because the Ad log had no w/c 16 Nov
  rows. It has read 1 since 30 Nov, when the Facebook sign-up was added.

**Ad naming note for Vicky (drafted, sent by the user):**
- The names don't need to match the sheet exactly.
- The real fixes: Meta URL parameters must use `{{ad.name}}` rather than
  typed text, and TikTok should use `__CID_NAME__`.
- Suggested consistent names with no apostrophes or dashes. Vicky has since
  renamed the ads, and the new names are arriving.

**Substack / Shopify Email (advice to Vicky):**
- /subscribe is live, with no newsletter sign-up.
- Shopify Email post-purchase automations only reach Shopify orders. £3
  subscribers pay through Stripe. Keep the automations to
  marketing-subscribed customers.
- The Substack embed is fine in Shopify. On ralph.world, link to Substack
  rather than embedding it: the CSP `frame-src` blocks it, and it may add
  third-party cookies.
- Before Substack goes live:
  - The privacy policy still names Mailchimp and doesn't mention Substack.
  - 15 profiles have `marketing_opt_in = true` (10 portal, 5 signup form).
    They have never been synced, because `MAILCHIMP_DRY_RUN=true` and
    `email_subscriptions` is empty. They need importing.
  - The account-page opt-in toggle still targets Mailchimp.
- Waiting on the user to confirm Substack as the newsletter tool and to
  send its URL.

**Competition prize question (Josh):** online membership is already free,
so the prize would have to be the £3 subscription. Not possible yet:
- Checkout has `allow_promotion_codes: false` (a v1 decision).
- The CMS can't grant paid access.

Suggested approach: enable promotion codes and use a single-use 100%-off
Stripe code for N months. The winner would probably still need to enter a
card, and the subscription renews at £3 unless cancelled, so the competition
terms must say so. Not built; waiting on Josh for the prize length and the
number of winners.

---

## 2026-11-16 — First full week of Issue 9 visit data; dashboard updated

**No code changes.** This is a reporting session using `page_visits`
(`scripts/page-visits-report.sql`) and the database.

**w/c 9 Nov visits** (counter live from Tue 10 Nov, 21:15): 211 views.
- 154 internal;
- 18 Meta organic;
- 13 Meta paid;
- 12 direct;
- 11 "other" (ad scanners such as `storage.googleapis.com` and
  `connect.themediatrust.com`, so not people);
- 2 email;
- 1 Google.

200 excluding scanners.

**The untagged "internal" traffic was ad clicks, and it stopped on 16
Nov.**
- Every internal view was a fresh page load at /issue9 (the counter
  never saw a click-around visit) with `document.referrer` =
  `ralph.world`, no UTMs, mostly in Facebook's in-app browser.
- It continued at a similar rate after the 12 Nov `/shop/ralph-mag-9`
  server redirect, so that fix didn't cover the route these clicks took.
  The exact URL the old ads used was not identified: Railway keeps HTTP
  logs only briefly, and no CMS content links to /issue9.
- It dropped to about zero from 16 Nov, 10:00, exactly when tagged paid
  visits began (Vicky updated the Meta ad URLs and UTMs; TikTok ads
  started arriving tagged). By 16:00: 64 Meta paid and 27 TikTok paid.
- The view counts for 12–16 Nov also include about 17 visits arriving
  untagged via `shop.ralph.world`, the Shopify product link, likely
  from Instagram product tags.

**Cookie banner answer rate, a new finding.**
- Last week, organic and other visitors who saw the banner: 46% chose
  "Accept all" (22 of 48).
- Paid visitors on 16 Nov: 3 of 77 (4%) accepted, 2 chose "Necessary
  only", and 72 didn't answer.
- So GA and the Meta pixel see about 1 in 20 paid visitors. UK buyers
  who never answer reach Shopify checkout with no consent, so Meta isn't
  sent their Purchase.
- This is now the main limit on ad measurement. It needs a product and
  legal decision (banner presentation versus relying on the counter and
  Shopify reports). Not changed.

**Ad name hygiene:** `utm_content` arrives in mixed forms, for example
"RM09_Sales ad _static" and "RM09_Sales+ad+%E2%80%93+static".
TikTok sends the ad ID (`__CID__`) rather than its name. Asked for
`__CID_NAME__`, with names matching the dashboard's Ad log "Execution"
column.

**Dashboard** (Ralph Issue 9 Tracking, Tracking tab), w/c 9 Nov column
updated by Claude on the user's request:
- G6 registrations: 18 (excluding 1 team sign-up);
- G10 from email: 2;
- G15 new subscriptions: 3;
- G16 subscription revenue: £21 (7 × £3, including 2 team renewals);
- G17 active subscribers: 10 (2 team);
- G59 Issue 9 page visits: 200.

C59 now reads "Google Analytics to w/c 2 Nov; Ralph visit counter from
w/c 9 Nov…", because the earlier weeks are GA figures and not like for
like. The ad registration rows stay at 0 for w/c 9 Nov, since there were
no tagged ad visits.

**Flagged:** on the Ad log tab, the three w/c 9 Nov TikTok rows are exact
copies of the w/c 2 Nov rows. Notes drafted for Dave (weekly numbers and
the banner finding) and for Tom (the TikTok rows, `__CID_NAME__`,
LinkedIn UTMs).

---

## 2026-11-12 — Subscribe pop-up now covers the nav

**Problem:** the site nav (logo, links, basket, account) showed on top
of the subscribe pop-up. There were two causes:
- **Opened from the nav** (`?subscribe=1`, the default trigger): the
  modal rendered inside `Nav`, so its `z-50` tied with the header and
  lost to the nav bar's `z-[70]`.
- **Opened from Lab, TV or Shop**: the modal rendered inside
  `PageShift`, whose `relative z-10` traps everything in the page under
  the nav, whatever z-index it has.

With the pale pop-up themes (Ivory, Cream), the nav's white icons almost
disappeared against the pop-up.

**Fix:** `components/layout/SubscribeModal.tsx` now portals to
`document.body`, as `ArticleOverlay` already does, at `z-[150]`. That is
above the nav (`z-[70]`), the dropdowns and the article overlay
(`z-[100]`), and below the cookie banner (`z-[200]`) and the cart drawer
(`z-[300]`). No change at the call sites.

**Verified locally:**
- Desktop (1300px) and mobile (375px).
- Every visible nav and header control hit-tests to the pop-up when
  opened from the nav, and when opened from a locked Lab item.
- The Ivory theme gives a pale background with a dark close button.
- ✕ and Escape both close the pop-up.
- tsc and lint are clean.

---

## 2026-11-12 — Old Issue 9 shop link kept dropping ad tracking

**Found in** the first 2 days of visit-counter data (10 Nov 21:15 to 12
Nov 15:33): 84 of 119 /issue9 visits arrived "internal". 53 of those
were in the Facebook or Instagram in-app browsers, with no UTMs.

**Cause:** `/shop/ralph-mag-9`, the Issue 9 product page, redirects to
/issue9 using `redirect()` inside `app/shop/[handle]/page.tsx`. That page
streams, so the redirect ran in the browser (meta refresh / client
navigation) and dropped the query string. Any ad, Instagram product tag,
catalog item or `shop.ralph.world/products/ralph-mag-9` link (the Shopify
theme meta-refreshes there, also dropping the query) therefore:
- lost its utm_* tags and Meta's fbclid, so neither GA, Meta nor the
  visit counter could credit the ad;
- looked like an internal visit from another ralph.world page.

**Fix:** a server-side redirect in `next.config.ts`, `/shop/<ISSUE9_PRODUCT_HANDLE
or ralph-mag-9>` → `/issue9`, temporary (307). Next carries the query
string over, so the tags and fbclid arrive on /issue9 and the browser
records /issue9 as the landing page. The in-page `redirect()` stays as a
fallback.

**Verified locally:** with tags and fbclid, a 307 to
`/issue9?utm_source=ig&…&fbclid=ABC123`; without a query, a 307 to /issue9;
other product handles return 200 as before. In the browser, the
navigation entry is /issue9, so the counter counts it as a landing.

**Not fixed here (Shopify side):** `shop.ralph.world/products/ralph-mag-9`
meta-refreshes to ralph.world without the query. Ads should point at
`https://ralph.world/issue9` directly. Ask Vicky/Tom to check ads,
Instagram product tags and catalog URLs.

**Follow-up (12 Nov):** drafted a note for Vicky asking her to switch
these to `https://ralph.world/issue9`:
- the website URL on every Issue 9 ad in Ads Manager;
- Instagram and Facebook product tags;
- any catalog or shop ads;
- link in bio, Linktree and emails.

The note includes the Meta URL parameters to paste under Tracking → URL
parameters, with ad names matching the "Execution" column in Dave's ad
log. It also asks her to flag anything that can only use the Shopify
product link. If something does, the `shop.ralph.world` theme redirect
would need to keep the query string too.

**Early visit numbers (about 2 days):** 119 visits:
- 84 internal, mostly from this leak;
- 11 Meta paid;
- 11 Meta organic;
- 9 "other" (ad-scanning and preview services);
- 3 direct;
- 1 email.

Of the 28 visitors who saw the cookie banner (excluding scanners), 11
chose "Accept all" (39%), 6 "Necessary only" and 11 no choice. So GA
sees about 4 in 10 visitors at best.

---

## 2026-11-12 — Editable SEO: per-item "Search & sharing" and Site Copy "Page SEO"

**Why:** the 12 Nov audit found that none of the site's titles, meta
descriptions or share images were editable. Every one was hard-coded or
derived from content.

**What (ralph-world side; the editors are in ralph-cms, same date):**
- **New columns** on `articles`, `events`, `case_studies`: `seo_title`,
  `seo_description`, `seo_image_url`, all optional.
  `scripts/add-seo-fields.sql` is idempotent and adds no tables. It also
  checks that `ralph_world` can SELECT the columns and `ralph_cms` can
  UPDATE them. Drizzle schema updated in both repos.
  - **Run it before deploying either service.** Both apps `select()` every
    column, so code that knows the columns fails against a database that
    doesn't have them. Articles, events and case studies would 404.
- **`lib/seo.ts`** holds all the metadata rules, with 19 unit tests:
  - Articles: SEO fields, else title / subtitle, else intro / lead
    image, else card image. The intro is now stripped of HTML. It used to
    be sliced raw, so descriptions could contain `<p>`.
  - Events: SEO fields, else title / short description, else location /
    thumbnail.
  - Case studies: SEO fields, else title / subtitle / thumbnail.
    **Fixed the double "Ralph" title:** `"X — Ralph"` plus the layout
    template gave "X — Ralph | Ralph". Now it's "X | Ralph".
  - Fixed pages use `buildPageMetadata()` with Site Copy keys
    `seo_{home,magazine,events,tv,shop,lab,work_with_us,subscribe,join_ralph,issue9,contact}_{title,description,image}`.
    Defaults are the old hard-coded values. Blank means the default.
    Issue 9 keeps its pre-order wording while the field is untouched.
  - Site-wide `seo_default_description` and `seo_default_image` feed the
    root layout, which is now `generateMetadata`.
  - Share images: the page's own image, then its automatic image
    (Subscribe: latest magazine cover; Issue 9: product image), then the
    default image, then `public/og-default.png`.
- **Default share card moved** from `app/opengraph-image.png` to
  `public/og-default.png`. File-based metadata outranks config, so the CMS
  default image could never have applied.
- **Every page that sets `openGraph` now includes `og:site_name`, locale
  and an image.** Next replaces `openGraph` per segment rather than
  merging it, so section pages had been shipping without `og:site_name`.
- **Small visible changes:**
  - Section-page share titles now match the page title ("Magazine",
    not "Ralph Magazine").
  - Share descriptions now match the meta description (they were
    slightly shorter variants).
  - The root `og:description` now equals the default description.
- **Revalidation (`/api/revalidate`):**
  - The allow-list was missing `/work-with-us`, so the CMS's case-study
    reorder and delete pings for it were silently dropped. Added it, plus
    `/subscribe`, `/join-ralph`, `/issue9` and `/contact`.
  - Tag busts now use `revalidateTag(tag, { expire: 0 })` instead of
    `'default'`. A named profile is stale-while-revalidate, so the first
    request after a CMS save could still get old copy. Checked in a
    production build: first request after the bust shows the new title.

**Dead Site Copy fields (agreed with Brook):**
- Removed the Magazine, Events, TV, Shop and Lab hero themes. Section pages
  open with title art over the starfield (`SectionIntro`), so a hero
  colour has nowhere to go. `MagazineHero` and `EventsHero` are no longer
  rendered anywhere.
- Removed `magazine_shop_cta` (the shop link is now the "got coin" sprite,
  with its words in the artwork), `events_past_heading` (the Events page
  has no past-events section) and `subscribe_paid_price` (the pop-up has
  no price line).
- **Connected `subscribe_modal_theme`.** `SubscribeModal` reads it from
  site copy. With a non-default theme, the top canvas, arch fill, close
  button and placeholders all follow the theme, so Ivory and Cream no
  longer put a white × on white.
- Old values for removed keys stay in `homepage_config`, unused.

**Verified:**
- tsc clean, vitest 307/307, lint clean on changed files, `next build` OK.
- The CMS mirror of the fallbacks gives identical output to `lib/seo.ts`
  over 1,875 input combinations (one-off check, not committed).
- Local run against a throwaway Postgres (`drizzle-kit push` +
  `add-seo-fields.sql` + seed; never the shared DB): `<title>`,
  description and `og:*` checked on an article, an event, a case study,
  all 11 fixed pages and a legal page, with fields blank (identical to
  the old output) and filled. Saves from the CMS editors and Site Copy
  showed up on the next request.
- The SQL script re-runs cleanly, and fails loudly when `ralph_world`
  loses SELECT.

**Known, not changed:** the site nav draws on top of the subscribe
pop-up. The default purple hides it, but the nav's white icons sit on
the pale themes. This is existing layering, and the pop-up is still
mostly placeholders. *(Fixed later the same day: see "Subscribe pop-up now covers the nav".)*

---

## 2026-11-10 — Issue 9 anonymous visit counter

**Why:** Dave (Ralph London) saw roughly 1,400–1,500 paid link clicks
against 240 Issue 9 visits in Google Analytics. GA only runs after
"Accept all", and paid visitors arrive in in-app browsers with the
banner showing, so GA can't measure clicks against visits. Railway keeps
HTTP logs only for the live deployment, so there was no history to fall
back on.

**What:** `c1bf745`, plus a permissions fix.
- `lib/analytics/visit-tracker.ts` sends one `sendBeacon` per /issue9
  page load to `/api/visits`, whatever the cookie choice.
  - The visit id is random and kept in memory for that page load only.
    Nothing is stored on the device.
  - Skips `?joined`, `?preview`, `?test` and automated browsers.
- `CookieBanner` reports whether the banner was shown and the choice made,
  so the stats show how many paid visitors GA never sees.
- `/api/visits`:
  - classifies source (meta / tiktok / linkedin / email / google / other /
    direct / internal) and paid or organic, from UTMs and click ids.
    `fbclid` alone isn't counted as paid, because Meta adds it to organic
    posts too;
  - classifies device and in-app browser from the user agent, and drops
    bots and link-preview fetchers;
  - stores no IP, user agent, user id or email;
  - always returns 204;
  - deletes rows older than 90 days, opportunistically on about 1% of
    requests.
- `page_visits` table, created by `scripts/create-page-visits.sql`.
- **The site's database role needed a grant.** The site connects as
  `ralph_world`, which has no default privileges on new tables. The first
  live beacon failed with "permission denied" until
  `GRANT SELECT, INSERT, DELETE ON page_visits TO ralph_world` was run.
  The grant is now in the script. Any new table the site writes to needs
  the same step.
- Weekly report: `psql "$DATABASE_URL" -f scripts/page-visits-report.sql`
  gives visits by week, source and paid/organic, with banner shown,
  accepted all, necessary only and no choice.
- Privacy policy: added an "Issue 9 page visit stats" row next to the
  Ralph TV row, set directly in `legal_pages` with no policy-version bump
  (`last_updated_override` 2026-11-10, audit row `legal_page.edit`).

**Verified:**
- 18 new tests; full suite 288/288; tsc clean.
- Local run: a paid Meta view with the banner shown, then `consent_all`
  on the same visit id.
- Live: a server-side test POST stored correctly. The test rows were
  deleted and the table starts empty.
- Note: in a hidden browser pane the page's intro animation never
  completes, so the Issue 9 section never starts and no beacon is sent.
  That's an artefact of testing, not something real visitors hit.

**UTMs:** for Meta, use the ad-level URL parameters
`utm_source={{site_source_name}}&utm_medium=paid_social&utm_campaign=issue9&utm_content={{ad.name}}&utm_term={{adset.name}}`.
TikTok and LinkedIn ads currently carry no UTMs.

---

## 2026-11-10 — Emails were not sending (4–10 Nov): Resend key fixed

**Found while** pulling registration numbers for the Ralph London
dashboard: 0 of 10 email-and-password sign-ups since 26 Oct had
verified.

**What was broken:** no transactional email from ralph.world had gone
out since 27 Oct 12:50. From 4 Nov 09:32 to 10 Nov 16:02, all 36 sends
failed: verification, welcome-free and password-reset. `email_events`
showed only `send_attempted` rows, never `sent`. People who signed up
with email and password couldn't verify, so they couldn't log in.
Google sign-ins were unaffected.

**Cause:** the `RESEND_API_KEY` on the Railway ralph-world service was
no longer a valid key. Resend replied "API key is invalid", seen in
Railway logs as `[reset-password] failed to send reset email: Error:
Resend rejected send: API key is invalid`.
- Resend doesn't log requests made with a key it doesn't recognise, so
  its dashboard showed no activity, which made it look like the site
  wasn't calling Resend at all.
- No code change caused it. Nothing touching email changed between 27
  Oct and 4 Nov. The first failure (09:32) came before eff4de0 (15:32).
- The `send.ralph.world` DNS records (DKIM, SPF, MX) were intact.
- A replacement key added on 10 Nov was also invalid, and hadn't been
  deployed yet.

**Fix (config only, no code):**
- Copied the ralph-cms service's `RESEND_API_KEY`, checked as valid
  against the Resend API, into ralph-world with the Railway CLI. The
  value was never displayed.
- Redeployed (deployment dd80e61c, live 16:03).
- **Both services now share one Resend key.** Revoking it stops email
  from both.

**Verified:** a password reset at 16:03 was sent and delivered in about
6s (`sent`, then `email.sent`, then `email.delivered`).

**Backlog:** resent verification emails to the 9 external sign-ups from
4–10 Nov, via `/api/auth/resend-verification`, in two batches because
of its limit of 5 per IP per 15 minutes: 5 at 16:05, 4 at 16:21. All 9 were delivered, and one person had verified by 16:11 (welcome email sent).
There was no stored join intent or `next`, so they got the standard
link. Six team test accounts from 27 Oct remain unverified: their
emails were delivered, the links just weren't clicked.

**Follow-ups:**
- Tidy up unused keys in Resend → API Keys, keeping the shared one.
- The `send_attempted`-only state is silent. An alert, such as Sentry
  on `Resend rejected send` or a check for attempts with no matching
  `sent` row, would have caught this within hours rather than days.
- Dashboard: registrations for w/c 2 Nov and 9 Nov include people who
  couldn't log in until 10 Nov.
- The Railway CLI is now linked in ralph-world (project RALPH WORLD
  2.0). Use `railway logs --service ralph-world` for production logs.

---

## 2026-11-09 — Article gate buttons work, and bring readers back

**Reported by the team:** "Sign up to read" on articles set to "Free
account required" did nothing.

**Cause:** the gate buttons opened the subscribe pop-up, which renders
inside `<main>` (a z-10 stacking context), underneath the article
overlay, which is portalled to `<body>` at z-100. The pop-up opened out
of sight. This had been broken since before 2026-11-04 for every gate
button ("Sign up to read", "Upgrade to paid"). It only came to light
once articles were set to the members tier.

**Fix:** the gate calls to action are now plain links:
- Guest on a members article → `/join-ralph?tier=free&next=/magazine/<slug>`,
  plus "Already a member? Log in" → `/login?callbackUrl=/magazine/<slug>`
- Guest on a paid-only article → `/subscribe`, plus a subscriber log-in link
- Signed-in free member on a paid article → `/api/account/upgrade` (Stripe)
- GTM event `article_gate_click` with `action`, `article`, `access_tier`

**Return to the article:** `?next=` is threaded through the free join
flow so readers land back on the article:
- `lib/join-intent.ts`: `parseReturnPath()` accepts only
  `/magazine/<slug>`, so the parameter can't be an open redirect.
- Join page: Google return, tier choice and step-1 sign-in all go to
  `next` when set. The signup form sends `next` as a hidden field. The
  verify slide says "we'll take you back to the article".
- `buildVerificationUrl` adds `next`. `/api/auth/verify-email` turns it
  into the `/login` callbackUrl. A paid intent still wins (checkout).
- `/api/auth/resend-verification` accepts `next`.

**Not changed:** the paid path still ends on `/account` after Stripe
checkout. The Lab's locked items were fine (LabClient closes its overlay
before opening the pop-up).

**Verified:** tsc clean. vitest 270/270 after rebasing onto the Meta tracking work (4 new tests for return paths).
In the local browser, on a members article: the gate links point to the
right places, the join page carries `next` into the sign-up form, and
the log-in page gets the article as its callback. Not tested end to end:
a real email sign-up and verify (shared prod DB + real email), Google
return, or a signed-in upgrade click.

---

## 2026-11-09 — Meta purchase tracking: consent in checkout URL, ad clicks kept

**Session goal:** get Shopify purchases from ralph.world reaching Meta
(dataset 1009944558609287) and credited to ads. Follows the 2 Nov
consent change, which on its own didn't do it. Sales now record in Meta
(Vicky, 9 Nov).

### Changed
- **Consent in the checkout URL** (`64955e3`, 5 Nov). Shopify support
  confirmed checkout still saw consent as "not allowed" on Vicky's test
  order #VJ88K1LA1. Headless checkout reads consent from the checkoutUrl's
  `_cs` parameter, which Shopify only adds when the URL is requested with
  `@inContext(visitorConsent: …)` on Storefront API 2025-10+.
  - `lib/shopify/queries.ts`: `cartCheckoutUrlQuery` /
    `createCartWithAttributesMutation` take the banner choice (no choice =
    no directive). `lib/shopify/client.ts`: `getCheckoutUrl`,
    `withApiVersion`; the checkout calls use 2025-10, the rest stay on the
    env version.
  - New `POST /api/cart/checkout` `{ cartId, token, consent }`. The basket
    Checkout button fetches a fresh URL on click; falls back to the cart's
    own URL.
  - `/api/checkout/issue9` takes `consent`; if the consent call fails it
    retries without it, so a sale is never blocked.
  - `readBannerConsent()` in `lib/shopify-consent-client.ts`.
  - Checked live: Accept all → `_cs=3AMPS.`, Necessary only → `_cs=3amps.`,
    no choice → no `_cs`. Basket and /issue9 both.
- **Ad clicks kept when cookies are accepted later** (`30c65d9`). Meta's
  pixel only turns `fbclid` into `_fbc` if it's still in the URL when the
  pixel starts, and ours starts after "Accept all". Visitors who landed from
  an ad, browsed, then accepted lost the click, so sales couldn't be
  credited to the ad. Reproduced live with a test fbclid. New
  `lib/fbclid-client.ts` holds the landing `fbclid` in memory (nothing
  stored before consent) and writes `_fbc` (`fb.1.<ms>.<fbclid>`, on
  .ralph.world so checkout sees it) on "Accept all", before GTM starts.
  5 tests.
- **CSP allows LinkedIn Insight and the TikTok pixel** (`2cdbdca`, 3 Nov):
  `snap.licdn.com`, `analytics.tiktok.com` in `script-src`. Both load and
  send after "Accept all"; Meta and GA confirmed sending too.

- `/issue9` buy button reads "Buy now for £10" (was "Pay today, £10"),
  matching the shop's product buttons (Vicky). `lib/issue9.ts`.

### Content (database, not in this repo)
- Privacy policy, section 2 table: new row for Ralph TV viewing stats
  (anonymous, cookie-free, IP not stored, 90 days, legitimate interest).
  Edited in `legal_pages` directly, not via the CMS, so the cookie policy
  version wasn't bumped and nobody was re-prompted (no cookie change).
  "Last updated" set to 3 Nov. Audit row `legal_page.edit`.

### Notes
- Meta Pixel Helper and the "Test events" tab don't see Shopify's
  checkout pixel (it runs in a sandbox). Check Purchases in Events Manager
  or ask Meta/Shopify support.
- Sales from visitors who chose "Necessary only", use ad blockers, or
  switch device won't be credited to ads. That's expected.

---

## 2026-11-05 — Back after leaving an overlay page shows the right page

**Session goal:** fix a production bug shared by the magazine, shop and
events overlays. Branch `fix/overlay-back-navigation`.

### Bug
Open `/magazine/<slug>`, close the article, click Shop, press Back: the URL
became `/magazine` but the Shop page (and title "Shop | Ralph") stayed. Same
from a grid card, a shop product (`/shop/<handle>`) or an events panel
(`/events/<slug>`). The overlays write their URLs with
`History.prototype.pushState`/`replaceState` and a null state, on purpose:
Next 16's patched methods would change `usePathname()`, and
`PageTransitionWrapper` would re-key and re-mount the page, losing the
overlay. But Next's App Router popstate handler returns early on a null
state, so Back onto one of those entries from another page rendered nothing.

### Fix
- `lib/overlay-history.ts` (new): `shouldRecoverPop()` is true when a
  popstate lands on an entry Next ignores (no `__NA`) and its URL belongs to
  a different page than the one Next is rendering. Same pathname (hash
  entries) and the same overlay owner (`/magazine` ↔ `/magazine/<slug>`,
  likewise shop and events) are left to the page's own popstate handling.
- `components/layout/PageTransitionWrapper.tsx`: one global popstate
  listener calls `router.replace(location)` in that case. That renders the
  page the URL names, with the usual fade, and stamps Next's state onto the
  entry, so later Back/Forward through it is handled by Next natively.
- No overlay component changed. In-page open, close, Back and Forward work
  as before.

### Verified
New `e2e/overlay-back-navigation.spec.ts`, headless Playwright at 1440px
and 375px, against a local production build: 10/10 pass. The same spec
against https://ralph.world (without the fix) fails 8/10 on the wrong page
after Back; the 2 in-page tests pass on both. Covers: direct article link →
close → Shop → Back (and Forward), grid card → close → Shop → Back → Back,
in-page Back/Forward without a re-mount, shop product → close → Magazine →
Back → Back, events panel → close → Lab → Back → Back. There were no upcoming
events, so the events test replays `MinglingCharacters`' exact history
calls. Unit tests: `lib/overlay-history.test.ts`.

---

## 2026-11-05 — Magazine article links: Back button + "deep links don't open" finding

**Session goal:** direct links to `/magazine/<slug>` were reported as not
opening the article overlay (production, desktop + 375px). Branch
`fix/magazine-deeplink-overlay`, not merged.

### Finding: deep links were never broken
In a real browser (headless Playwright) `/magazine/<slug>` opened 8/8 on
production and 6/6 locally at 1440px and 375px. Gated articles still show
the preview and gate. The failures came from testing in the
Claude desktop app's built-in browser pane while it was **hidden**: a hidden
pane never fires `requestAnimationFrame`. React 19.2's streaming SSR reveals
each streamed Suspense boundary on an rAF (`$RC` → `requestAnimationFrame($RV)`), so
the page content stayed in `<div hidden id="S:0">` and never hydrated. With
rAF stubbed out, production shows the exact reported symptom (only the
cookie dialog). If a page "doesn't hydrate" in the pane, check the pane is
visible, or look for `div[hidden][id^="S:"]` / a non-empty `window.$RB`.

### Fixed: article overlay history
On production a shared article link took 3 Back presses to leave. The 2nd
press showed `/magazine/<slug>` with no article. Causes: `ArticleOverlay`'s
open effect pushed the slug URL even when already on it, and pushed again on
every MagazineClient re-render (its deps included the un-memoised
`onClose`). `openArticle`/`closeArticle` also pushed, so most opens and
closes pushed twice. The popstate handler only closed the overlay, and the
overlay's close branch then pushed `/magazine`, which wiped the forward stack.
- `components/magazine/MagazineClient.tsx`: now the only place that writes
  the URL. A direct load / `?read=` adds no entry. A click pushes one, and
  close pushes `/magazine`. Popstate syncs the overlay to the URL: it reopens
  on `/magazine/<slug>` and closes otherwise, without writing history. Stale
  fetches from quick Back/Forward are dropped. `closeArticle` is memoised.
- `components/magazine/ArticleOverlay.tsx`: the open effect is just scroll
  lock + Esc. No history writes.
- `components/magazine/CategoryTabs.tsx`: writes `/magazine?category=…` via
  `History.prototype`. Before, it used `usePathname()`, which still reports
  the slug path after closing a direct-loaded article.

Verified locally with headless Playwright at 1440px and 375px (22 checks):
direct load → one Back leaves; close → Back reopens → Forward closes; grid
click → Back closes → Forward reopens; category after close; gated preview
and gate. Signed-in not tested (no test login).

### Known, not fixed (also on production) — fixed in the entry above
After closing an article, following a Next `<Link>` away (e.g. Shop) and then
pressing Back changes the URL to `/magazine`, but the Shop page stays. Next
ignores the null-state entries the overlays push. Shop (`/shop/<handle>`)
and events (`/events/<slug>`) overlays use the same pattern.

---

## 2026-11-04 — /subscribe page, join flow fixes, members tier, article join prompt, first-issue email

**Session goal:** four subscription asks from Josh and Vicky: a single
page to point ads and emails at (the campaign KPI is registrations), a
"free account required" option for articles, a join nudge on articles,
and telling new subscribers which issue they'll get first. Branch
`feat/subscribe-and-welcome` (ralph-world) + `feat/members-tier`
(ralph-cms).

### Members tier (ralph-cms + site)
- CMS: "Free account required — sign in to read" (`members`) in the
  Article and Lab editors. The site already enforced it (`canAccess` +
  the server-side article gate).
- Magazine grid: "Members" badge. Article gate: a guest on a paid-only
  piece was told a free account would unlock it; now says it's for
  subscribers. Lab: members-only items say "Sign up free to access".
- Taskmaster ("All the information is on the task") is on
  `paid_subscribers`, not Premium, so it's already locked. To make it
  free-account: CMS → article → Access → "Free account required". Not
  changed.
- Lab gating is client-side only (full content reaches the browser);
  all 9 Lab items are open today, so left as is.
- `ralph-teal` isn't a defined colour token (used on /account, TV,
  mobile home); new badges use `ralph-blue`.

### Article join prompt
- `components/magazine/ArticleJoinPrompt.tsx`, inside `ArticleOverlay`:
  guests only, not on gated articles (they show the gate's CTA). Appears
  after 30% scroll or 25s, and not while the cookie banner is up
  (`data-cookie-banner` on the banner root). Bottom bar on phones, corner
  card from 768px; links to /subscribe. × is remembered for good
  (`ralph-article-join-prompt-dismissed`, via `lib/safe-storage`). Hides
  while the end-of-article strip is on screen. GTM:
  `article_join_prompt_view` / `_click` / `_dismiss` with the slug.
  Variants in `lib/animation/magazine.ts` (fade only with reduced motion).
- End-of-article strip: real perks instead of "follow your favourite
  writers, save articles" (neither exists); "Sign up free" →
  `/join-ralph?tier=free`; "Log in" returns to the article.

### First-issue line in the receipt + free welcome email
- `lib/magazine/first-issue.ts` (+ test) / `first-issue-server.ts`: the
  first issue for someone joining now = lowest issue above the last
  Fulfil run, or last + 1 when the CMS has no row yet. Today: Issue 10
  (Issue 9 run 22 Oct).
- `SubscriptionReceipt` gets a "Your first copy" section: "Your first
  magazine will be Issue 10. We expect to post it {timing} / We'll post it
  as soon as it's printed, and you'll get a shipping email with tracking…
  Issue 9 went out on 22 October, before you joined." Returning
  subscribers get "next" wording. Lookup failure drops the section, not
  the receipt.
- Timing comes from the new CMS Site Copy field "Next print issue: when it
  posts" (`magazine_next_issue_eta`, Magazine Section). Blank for now:
  update it after each Fulfil run.
- New `welcome-free` template (`WelcomeFree`, preview, sample, email-test
  list, `docs/email-templates.md`), sent once by `lib/email/welcome.ts` on
  email verification and Google account creation; skips paid members.
- Data noticed, not changed: one paid subscriber (joined 6 Sep) has no
  Issue 9 shipment, failed "no default shipping address" in Shopify (same
  on the Issue 6 test). And a post-run subscriber was sent Issue 9 by hand
  on 23 Oct; the email follows the "next unfulfilled issue" rule instead.

### /subscribe + join flow

#### Found
- 9 of the 12 email/password sign-ups since 26 Oct never verified their
  email (Resend shows every verification email delivered), so they can't
  sign in. On /join-ralph, picking "Digital Ralph" went straight to
  /magazine: the "verify your email" slide existed but nothing linked to it.
- Picking "Physical Ralph" went to `/api/account/upgrade`, which needs a
  signed-in user; an unverified account can't sign in, so it bounced to
  `/login?callbackUrl=/account` and the paid choice was lost. Google
  sign-ups on /join-ralph skipped the tier slide entirely.
- The verify slide's "Send a new verify link" re-ran sign-up with the
  password `resend-placeholder`, which would have overwritten the user's
  real password. Dormant until now (the slide was unreachable).

#### Added
- `/subscribe` (was a redirect to `/?subscribe=1`): latest issue cover
  (Shopify "magazines" collection), Digital Ralph vs Physical Ralph with
  what each includes, buttons into `/join-ralph?tier=…&from=subscribe`
  carrying utm_* tags. Signed-in free members get "Upgrade for £3 a month"
  straight to Stripe; subscribers get "Your account". Clicks go to GTM as
  `subscribe_cta_click`. Copy in `components/subscribe/copy.ts`. In the
  sitemap. Footer "Sign up" already pointed here; nav and the modal unchanged.
- `lib/join-intent.ts`: a paid choice rides on the verification link as
  `intent=paid`; `/api/auth/verify-email` turns it into
  `/login?callbackUrl=/account?upgrade=paid`, and `/account?upgrade=paid`
  already hands off to Stripe. Login shows "Email verified. Sign in to
  finish your subscription."
- `POST /api/auth/resend-verification` (rate limited, never touches the
  password, always answers ok).
- `lib/data/latest-magazine.ts` (shared cover lookup for /join-ralph and
  /subscribe).
- Attribution: `subscribe` and `join-ralph` join `issue9` as signup
  landings (`SIGNUP_LANDINGS` in `lib/attribution.ts`), for email and Google
  sign-ups. Report: `SELECT after->>'landing', after->>'utm_source',
  count(*) FROM audit_log WHERE action='signup_attributed' GROUP BY 1,2`.

#### Changed
- /join-ralph: a tier chosen up front (`?tier=`) skips the tier slide
  after sign-up and goes to "verify your email"; with no tier, both
  choices now reach the verify slide (paid sends a fresh link with
  `intent=paid`). Verify slide: paid wording, "Read the magazine while you
  wait" link. Google returns to /join-ralph (`?joined=1`): new accounts
  are attributed, then go to checkout (paid), /magazine (free) or the
  tier slide; existing members go to /account as before. Signed-in members
  on the tier slide go straight to /magazine or Stripe. GTM events
  `join_signup`, `join_tier_choice`.
- `/api/account/upgrade` when signed out → `/login?callbackUrl=/account?upgrade=paid`.
- Copy: dropped "we'll switch on our TV channel" from the paid tier
  (TV is unlimited for every signed-in member; only guests get 10 minutes)
  on the tier slide and the subscribe modal's fallback text. The live modal
  text is CMS-edited (`subscribe_paid_body`, still mentions TV): to change
  in the CMS.
- `Button` passes `onClick` through when it renders a link.

### Verified
- `tsc` clean (both repos); ralph-world vitest 249/249 (new: join-intent,
  landings, intent on the verify link, resend leaves the password alone,
  first-issue picker, receipt first-issue section incl. lookup failure and
  no email on renewals). eslint: no new errors (ArticleOverlay's 3 and
  CookieBanner's 1 pre-date this).
- Local dev (port 3005, this worktree), as a guest, desktop + 375px:
  /subscribe renders with UTMs on both buttons and no sideways scroll;
  /join-ralph carries `landing`, utm_*, `intent=paid`; the verify slide
  shows the paid wording; signed-out upgrade, login banner, resend and
  verify routes answer as expected; Taskmaster gate now says "Subscribe
  to keep reading"; join prompt appears after scrolling, hides at the end
  strip, × is remembered across articles and reloads.
- Emails rendered to HTML (receipt with and without timing, welcome).
- No forms submitted, no emails sent, no Stripe sessions (shared prod DB).
- Not checked in a browser: /subscribe's member and subscriber states,
  the Google return path, the welcome/receipt sends end to end (need a
  real sign-in / Stripe test).

---

## 2026-11-03 — Ralph TV player analytics (feeds broadcaster.ralph.world/stats)

**Session goal:** instrument the TV page so the new Ralph TV stats page can
answer why engagement is ~39s and bounce is high: did people get a picture,
turn the sound on, tap to watch on mobile, hit the subscribe gate, and when
did they leave. Built from the ralphTV repo session (its changelog has the
backend + dashboard half). Branch `feat/viewer-analytics`, not merged.

### Added
- `lib/analytics/tv-tracker.ts` (+ test): batches events to
  `/api/broadcaster/events` via `sendBeacon`. Anonymous: a random session id
  held in memory for one page load, nothing in cookies or storage, no user
  id/email/IP; `is_guest` is the only identity. Silent in automated browsers
  (`navigator.webdriver`). Mirrors each event to GTM as `ralphtv_<name>`
  (consent-gated as before; heartbeats thinned to one a minute).
- `hooks/useTvTracking.ts`: finds the playing `<video data-ralphtv-video>`,
  counts watch seconds only while playing and the tab is visible, sends
  play_start, a heartbeat every 15 watched seconds (on-air asset + offset,
  extrapolated from the 10s now-playing poll), mute/unmute, stalls (3s of
  buffering), show changes, page_view (referrer host + UTM via
  `pickAttribution`), offline_view, and `hidden`/`visible` (the last hidden =
  the exit).
- `app/api/broadcaster/events/route.ts`: same-origin proxy to the broadcaster
  `/analytics/events`, forwarding the viewer UA (coarse device split) and IP
  (rate limit only — the backend stores neither). Always 204s.

### Changed
- `TVSet`: tracks tap_to_watch, immersive_exit, overlay_open (info/schedule,
  desktop and immersive), fullscreen_enter, gate_shown with `on_arrival`
  (gate up within 8s of load = a returning guest whose stored free-view
  expiry had already passed — a suspected bounce driver) and subscribe_click.
- `LivePlayer`: tags its video, dispatches `ralphtv:error` when HLS gives up.
- `HomepageTvTeaser`: tagged and tracked as the `home` surface.
- `lib/broadcaster` `toScheduleItem` keeps `offsetSec`/`durationSec` from
  now-playing (optional fields on `ScheduleItem`).

### Verified
- `vitest lib/analytics` 7/7; `tsc` clean; eslint: no new warnings in touched files.
- Local dev against the live now-playing, cookies declined: events arrived in
  a local broadcaster DB with UTM, asset and advancing offsets (see ralphTV
  changelog).

### Open
- Privacy policy: add a line for the anonymous, cookie-less player stats.
  Done 3 Nov (see 2026-11-09 entry).
- GTM: optional trigger `^ralphtv_` -> GA4 event tag if GA should get them
  (prompt 04 Phase A manual steps); nothing happens until then.

---

## 2026-11-02 — Cookie consent passed to Shopify checkout (Meta Purchase events)

**Session goal:** Meta was receiving very few Purchase events (19 between
2 and 29 Oct). Shopify support and Meta both traced it to consent: checkout
on shop.ralph.world has no cookie banner, nothing from ralph.world reached
it, so Shopify treated UK buyers as "not allowed" for analytics and
marketing and blocked the Meta app pixel's `checkout_completed`.

### Changed
- New `lib/shopify-consent-client.ts`: loads Shopify's Customer Privacy API
  (`consent-tracking-api` v0.1) and calls `setTrackingConsent` in headless
  mode (`checkoutRootDomain: shop.ralph.world`, `storefrontRootDomain:
  ralph.world`, public Storefront token), the same call Hydrogen makes. This
  sets `_tracking_consent` on ralph.world for checkout to read. Only runs on
  ralph.world hosts.
- `CookieBanner`: "Accept all" sends yes and "Necessary only" sends no to
  Shopify for analytics, marketing, preferences and sale of data. Returning
  visitors' stored choice is synced on load, but only if Shopify doesn't
  already have it.
- `app/layout.tsx` passes the public Storefront token to the banner, and
  only when it has the public format (32 hex characters).
- CSP `script-src` allows `https://cdn.shopify.com`.
- Commit `7dc999e`. Railway's build servers failed it twice ("build daemon
  returned an error… buildkitd.sock", part of their 21 Oct incident
  recovery). It went live via Redeploy in the dashboard, so GitHub still
  shows those deploys as failed.

### Verified live (US visitor)
- The consent script loads with no CSP errors. "Accept all" gives Shopify
  `analytics/marketing: yes` and sets the cookie.
- Checkout's consent record has the same ID as the one set on ralph.world;
  before the fix checkout made its own default.
- Not yet verified for a UK buyer. Vicky to make a test purchase (accept
  cookies first) and send the time to Shopify support and Meta.

### Known
- CSP blocks two scripts added in GTM: LinkedIn Insight
  (`snap.licdn.com`) and the TikTok pixel (`analytics.tiktok.com`). Neither
  runs on ralph.world. Allow them in `next.config.ts` if they're wanted.
  Fixed 3 Nov (`2cdbdca`).

---

## 2026-10-27 — Shopify descriptions on /issue9 + shop, old-shop redirect, refund policy

**Session goal:** fix the checkout logo sending shoppers to the old shop, and
give /issue9 the same issue copy as the other issue pages. All deployed.

### Changed
- `/issue9` shows the Shopify product description under the buy button
  (`7a30889`), styled like the shop's product pages. It sits below the
  button so the button stays in the first screen on phones. Editing the
  description in Shopify updates the page (5-minute revalidate). The fixed
  strapline in `lib/issue9.ts` is unchanged.
- New `descriptionToText()` in `lib/shopify/format.ts` (+ `format.test.ts`):
  builds plain text from `descriptionHtml`, keeping `<br>`/`<p>` breaks and
  decoding entities. Shopify's plain `description` drops those breaks, so
  paragraphs ran together ("…and Morph.We also…").
- Used on `/issue9` (`87c1bc8`) and in the shop's `ProductDetail` and
  `ProductOverlay` (`9866d8b`). Falls back to the plain description.

### Shopify (admin config, not in this repo)
- Old Online Store theme (`layout/theme.liquid`) now redirects storefront
  pages on `shop.ralph.world` to ralph.world: home and collections →
  `/shop`, products → `/shop/{handle}` (Issue 9 → `/issue9`). Excluded:
  `/cart`, `/checkouts`, `/orders`, `/account`, `/policies`, `/apps`,
  `/password`, `/challenge`, and the theme editor. Shopify's checkout logo
  links to the store home page and can't be changed, so this makes it land
  on ralph.world/shop. Checked: basket → checkout still works, checkout
  logo → ralph.world/shop, sign-in and privacy policy unaffected. To undo,
  delete the snippet at the top of `<head>`.
- Refund policy added in Settings → Policies (there was none before) and
  checked live at `shop.ralph.world/policies/refund-policy`. Covers
  damaged/lost orders, 14-day change of mind on merch (single magazine
  issues exempt), subscription cancellation and 14-day first-issue refund,
  returns to Ralph Magazine, 27-33 Bethnal Green Rd, E1 6LA. Contact
  hello@ralph.world, 2 working day reply. Still worth a legal check.

---

## 2026-10-12 — Issue 9 landing page (`/issue9`), placeholder build

**Session goal:** Dave's Issue 09 web brief — one campaign page that sells
Issue 9 and signs people up. Branch `feat/issue9-landing`, not yet committed
or deployed. Image, copy and product handle are placeholders.

### Added
- `app/issue9/page.tsx` + `components/issue9/Issue9Client.tsx` — buy block on
  top, join block (existing `LoginForm`) below. Mobile-first; global footer
  hidden on this route (`Footer.tsx`), page renders its own legal links.
- `lib/issue9.ts` — pre-order → order switch by date (Mon 26 Oct 00:00 UK),
  `ISSUE9_MODE` override, placeholder copy. `?preview=order|preorder` shows
  the other state's wording.
- `app/api/checkout/issue9/route.ts` + `createCheckoutUrl()` in
  `lib/shopify/client.ts` — one-line cart straight to Shopify checkout with
  cart attributes `landing`, `preorder`, `utm_*` (land on the order).
- `lib/attribution.ts` (+ test), `lib/attribution-server.ts`,
  `app/api/attribution/signup/route.ts` — sign-ups by source as
  `signup_attributed` audit_log rows; no schema change. `LoginForm` gained
  `signupHiddenFields`; `signupAction` records attribution.
- `trackEvent()` in `lib/gtm-client-init.ts` (consent-gated).

### Follow-up, same day (branch `feat/issue9-optin`)
- Marketing opt-in tick box above the sign-up form (unticked by default).
  Email sign-up submits `marketing_opt_in`; Google carries `?optin=1` through
  the round trip and posts to `/api/account/marketing-opt-in` on return.
- Below 992px the heading + buy button now come before the cover, so the
  button is in the first screen on short phones / in-app browsers.
- Paid subscribers (`tier === 'paid'`) see a note that Issue 09 is already
  coming to them. Six active Stripe subscriptions as of 2026-10-12.

### Opening date gate (branch `feat/issue9-date-gate`)
- Buy button stays closed ("Pre-orders open Monday 19 October") until
  00:00 UK Mon 19 Oct (`ISSUE9_OPENS_AT`), even if the product is published —
  so Shopify can publish early for the image and a test order. Enforced in
  the checkout route too, not just the button.
- Test orders before then: `/issue9?test=<ISSUE9_TEST_TOKEN>`; the order gets
  a `test_order: true` attribute. No token set in Railway = no bypass.
- `lib/issue9.test.ts` covers both date boundaries (BST/GMT) and the token.
- Issue 9 is sold only via /issue9: `/shop/ralph-mag-9` redirects there, the
  shop overlay API answers `{ redirect: '/issue9' }`, and the sitemap skips it.

### After the 15 Oct call (branch `feat/issue9-call-changes`)
- Order version (from 26 Oct): body is the first line only; button
  "Pay today, £10"; note "Available now". Whole-pound prices drop ".00" on
  this page, so the pre-order button reads "Pre-order for £10".
- Newsletter tick box removed (Mailchimp not set up; Substack to replace it).
  The `/api/account/marketing-opt-in` route and `signupAction` opt-in handling
  are untouched.

### Decisions made
- Existing Issue 9 Shopify product, no pre-order app (theme widgets don't
  render on the headless front end). Pre-orders identified by the
  `preorder: true` order attribute.
- UTM tags travel in the URL / request only — nothing stored on the device.

### Not done
- Verified in Shopify demo mode only: no real checkout, Google round trip or
  DB attribution write exercised yet. Desktop layout not checked.
- Awaiting: hero image, join copy, URL, product handle, marketing opt-in
  decision (see the scope one-pager sent to Dave + Vicky).

### Manual steps
- Shopify: Issue 9 product (`ralph-mag-9`) must be Active and published to
  the headless sales channel before the buy button enables.

---

## 2026-09-15 — Vertical clips on phones (build prompt 01 Part C)

**Session goal:** Brook's priority from 2026-09-15 — portrait clips looked wrong
on phones: a small picture with black on every side. Parts A/B of prompt 01 had
already shipped on 2026-09-11 (below); this session is Part C only.

### What was actually happening (verified in both repos)

- The broadcaster's transcoder pads every source into 1280x720
  (`scale=…:force_original_aspect_ratio=decrease,pad=1280:720:…:color=black`).
  A 1080x1920 clip becomes a **405x720 strip** — 32% of the frame, downscaled
  from 1080 wide. Every player receives that frame; nothing recorded the source
  shape (`norm_width/height` are the output dims; the only ffprobe ran on the
  audio stream).
- `ImmersivePlayer` used `fit="contain"` on that frame. On a portrait phone that
  fits the whole 16:9 frame into a 9:16 viewport — the strip is ~1/3 of the
  screen width. That is the black Brook saw.
- The pixel-sampling auto-zoom existed only in ralphTV's `/embed` player, not
  here.
- Resolution is a ceiling no zoom can lift: 405px wide at source vs 1170px on a
  3x phone (~2.9x upscale). Framing is fixed below; sharpness needs a second
  stream (scoped, not built — see "Not done").

### Shipped — `375c07c`, deployed 21:06 UTC (broadcaster half `56c5d2a` at 20:55)

Post-deploy check: the production proxy `/api/broadcaster/now-playing` returns
`aspect: landscape, srcWidth 1920, srcHeight 1080` for the clip on air — the
new client code is serving and the broadcaster metadata is flowing. Brook is
checking sharpness on a real phone with a portrait clip; the second-stream
decision waits on that.

- Metadata path (primary): the broadcaster now probes rotation-aware source
  dimensions at transcode and backfills older assets; `/now-playing` carries
  `aspect`, `srcWidth`, `srcHeight` (ralphTV branch `feat/asset-source-dims`).
  `ScheduleItem` gained the same fields; `TVSet` passes them to `ImmersivePlayer`.
- Zoom to the strip: portrait clip + portrait phone → the contain-fitted frame is
  scaled by `frameAspect / stripAspect` (3.16 for 9:16) inside an overflow-hidden
  stage, so the strip fills the width exactly with no crop of the clip itself.
  Landscape orientation keeps contain. Frame aspect is read from the decoded
  `<video>`, not assumed.
- Orientation follows the content: lock targets portrait for a vertical clip; the
  rotate hint says "best in portrait" when the phone is landscape and disappears
  in the matching orientation.
- iPhone keeps our CSS overlay for a portrait clip (Apple's native player can't
  be styled and would show the padded frame), decided once at mount.
- `hooks/useContentAspect` — pixel fallback while `aspect` is null (backfill
  pending): 64x36 canvas sample every 2s; portrait = columns at 25%/75% black
  while 40%/60% carry picture; three agreeing samples; dark frames ignored; gives
  up quietly on a tainted canvas. `<video>` now sets `crossOrigin="anonymous"`
  for Safari's native-HLS path; Bunny returns `Access-Control-Allow-Origin: *`
  on segments (checked on a live one).
- Fixed alongside: `onVideoEl` was an inline closure → every parent poll
  re-render flapped the `<video>` null→el and restarted the sampler. Stable
  `useCallback` now.

### Verified

- `e2e/tv-mobile-immersive.spec.ts` +2 scenarios (zoom 3.16 in portrait, 1.00
  + "best in portrait" hint in landscape; landscape clip unchanged): 4/4.
- `e2e/tv-vertical-detector.spec.ts` (opt-in via `SYNTH_HLS_BASE`): real Chrome
  decoding real synthetic pillarboxed/landscape HLS
  (`e2e/fixtures/synth-hls/make.sh` + `serve.mjs`). Portrait detected from
  pixels in ~5s and zoomed; landscape never false-positives: 2/2. Needs
  `bypassCSP` — `connect-src 'self' https:` is right for production and blocks
  an `http://localhost` fixture (first run failed silently on exactly that:
  `requestfailed … csp`, hls.js `manifestLoadError`).
- Screenshots of the zoomed stage vs. the landscape control taken from the
  debug harness during the session.

### Not done / scoped

- **Full-resolution vertical** is impossible inside one 16:9 stream. It needs
  the transcoder to also write a 720x1280 copy for portrait sources, the
  streamer to publish a second `_vert` RTMP stream (its copy-mode concat needs
  uniform params per stream), a second HLS playlist, and player selection —
  effectively a second channel, with its own egress. Worth doing only if
  vertical content becomes a real share of the schedule.
- **Blur-fill instead of black pillars at transcode** (the social-media look):
  cosmetic win on the desktop TV set, would defeat the pixel detector, does
  nothing for phone resolution. Product call; not done.
- Desktop TV cutout still shows the strip with pillars (cover-fit in a ~1.32
  box). Acceptable; blur-fill is the fix if wanted.

### Manual steps

- Deploy order: broadcaster `feat/asset-source-dims` first (Backend +
  Transcoder — migration `0009` runs on backend boot; the transcoder backfills
  existing assets while idle, one per poll), then this branch. Shipping this
  first is safe too — the pixel fallback covers `aspect: null`.
- No env vars. New broadcaster dependency: `@aws-sdk/s3-request-presigner`
  pinned `3.920.0` (same as its backend).

---

## 2026-09-11 — iPhone immersive controls: don't flash-then-vanish

Found live by Brook testing an iPhone 17 Pro Max after the mobile TV player
fix below: tapping "Tap to watch" briefly showed the Schedule/Info/Mute
buttons and the landscape hint, then the screen snapped to Apple's native
fullscreen player before any of them could be tapped — pointless UI that
appears only to be yanked away.

**Fixed — `components/tv/ImmersivePlayer.tsx`:** on iPhone,
`webkitEnterFullscreen()` usually fires within a beat of the video's
metadata loading, often too fast to interact with anything first. Added a
1.5s grace period (`iosFallbackReady`) before the fallback controls (and
portrait hint) render at all — if native fullscreen opens within that
window (the common case), they never appear; if it's slow or fails, they
become the real, usable fallback UI. Android/desktop are unaffected
(fallback controls were never gated by this — they still show immediately).
Also hid the Mute button once native fullscreen is active (it wasn't gated
before, same "shown but unusable" issue).

No manual steps, no new tests needed — covered by the same
`e2e/tv-mobile-immersive.spec.ts` suite (Android/desktop path, unaffected by
this change) plus manual verification on the reporting device.

---

## 2026-09-11 — Fix mobile Ralph TV player (build prompt 01)

**Session goal:** Make watching Ralph TV on a phone work reliably — tap to
watch, rotate freely, sound toggles, exit returns to the page. Average TV
page engagement was 23s (GA, 171 views since 2026-08-16); the mobile
immersive path was the leading suspect.

### Repro findings (Chrome DevTools device mode, `/tv`, relay-status mocked live)

- **Confirmed hypothesis 1 — rotation closed the player.** `isMobile` was a
  live `matchMedia('(max-width: 767px)')` query. Rotating a phone to
  landscape crosses 767px on almost every device (iPhone 15: 852×393, Pixel
  8: 915×412), which flipped `isMobile` to `false` and an effect immediately
  called `setImmersive(false)`. The user rotated (exactly what the "Rotate
  your device" prompt asked for) and the player closed under them —
  repro'd tap → rotate → player vanishes, on every device width tested.
- **Confirmed hypothesis 2 — orientation lock fired too early.**
  `screen.orientation.lock('landscape')` ran in an effect keyed on
  `immersive` becoming true, which fires (via `flushSync`) before
  `requestFullscreen()` even resolves. `orientation.lock()` only succeeds
  once element fullscreen is actually active, so on Android this always
  rejected silently — the lock never engaged.
- **Hypothesis 4 partly confirmed — iPhone fallback UI was wrong.**
  `iosNativeFs` was a static capability flag (`isMobile && !supportsElementFs`),
  not whether Apple's native player had actually opened. If
  `webkitEnterFullscreen` was unsupported or threw, the CSS overlay became
  the de facto UI but still hid Schedule/Info/rotate-hint as if native
  fullscreen owned the screen — leaving no way to reach those controls.
- Hypothesis 5 (100dvh / address bar clipping) — not reproduced; `dvh` +
  `fit="contain"` measured correctly in DevTools at every toolbar state
  tried.

### Fixed — `components/tv/TVSet.tsx`, new `components/tv/ImmersivePlayer.tsx`

- **`isMobile` is now decided once at mount** (`pointer: coarse` OR
  `min(innerWidth, innerHeight) < 768`), never re-derived from live viewport
  width. Rotating no longer closes immersive mode. Orientation is still
  tracked live (via its own `matchMedia('(orientation: portrait)')`
  listener) — it only drives the rotate hint now, not the mobile/desktop
  classification.
- **Orientation lock now waits for `fullscreenchange`** before calling
  `.lock('landscape')`, instead of firing on `immersive` becoming true. Also
  used to detect the Android back/swipe exit (unchanged behaviour, just
  relocated).
- **iPhone fallback UI fixed**: added `iosFsOpen` state, set only once
  `webkitEnterFullscreen()` is actually invoked without throwing, and
  cleared on `webkitendfullscreen`. Schedule/Info/rotate-hint now hide only
  while Apple's native player has genuinely taken over — the CSS-overlay
  fallback keeps full controls.
- **Immersive mute button now flips `video.muted` synchronously inside the
  click handler** (matching `LivePlayer`'s own `toggleMute`), rather than
  only updating React state and relying on an effect to sync the element a
  tick later — more robust under iOS's stricter unmute-needs-a-gesture rule.
- **Portrait wall replaced with a dismissible letterbox hint by default**
  (hypothesis 3): the picture now plays full-bleed/letterboxed in portrait
  with a small dismissible "Ralph TV is best in landscape" banner instead of
  a full-screen block. Gated behind a `portraitBehavior: 'letterbox' | 'wall'`
  prop (currently hardcoded to `'letterbox'` in `TVSet.tsx`) so it's a
  one-line revert if the wall is preferred — **needs Brook's confirmation**;
  the wall previously existed because the set's SVG/on-screen furniture
  can't be operated at phone size, but with the picture visible dwell time
  should improve rather than the user seeing a black screen.
- Added `Sentry.addBreadcrumb` (category `tv-immersive`, level `debug`) on
  `requestFullscreen`/`orientation.lock`/`webkitEnterFullscreen` rejections —
  first breadcrumb convention in the codebase (no prior `addBreadcrumb`
  calls existed to match against).
- **Extracted `components/tv/ImmersivePlayer.tsx`** — the mobile immersive
  overlay (video, Schedule/Info/mute controls, exit, portrait hint) is now
  its own component instead of inline JSX in `TVSet.tsx`, which dropped from
  ~1090 to 884 lines. `TVSet` still owns `enterImmersive`/`exitImmersive`
  (needs `overlayRef` for `requestFullscreen`) and the overlay/schedule data
  shared with the non-immersive teletext screens; everything immersive-only
  (video ref, iOS fullscreen state, portrait-hint dismissal) is now local to
  `ImmersivePlayer`.

### Added

- `e2e/tv-mobile-immersive.spec.ts` — Playwright coverage using the iPhone
  14 device profile (viewport/touch/coarse-pointer emulation, Chromium
  engine): poster shown at 390px, tap opens immersive, viewport rotate to
  844×390 and back keeps immersive mounted, exit returns to the poster with
  no orphaned overlay, and tapping while already in landscape opens
  immersive directly. `/api/broadcaster/relay-status` etc. are mocked at the
  network layer since no broadcaster backend runs locally.
  `HTMLElement.prototype.requestFullscreen` is stubbed in the test — real
  Chromium fullscreen makes `page.setViewportSize()` fail with "resize
  minimized/maximized/fullscreen window" mid-test, which is a test-harness
  limitation, not something the fix depends on (the `immersive` React state
  already flips regardless of whether the browser's fullscreen request
  actually succeeds).
- `playwright.config.ts` — no device projects existed to "use" as the build
  prompt assumed; added device emulation via `test.use()` inside the new
  spec instead of a shared project, since a `Mobile Chrome`
  (`devices['Pixel 7']`) project hit the same real-fullscreen/viewport-resize
  conflict as a shared config.

### Not done

- **Optional part B** (`~/ralphTV` embed player iOS fullscreen fallback) —
  skipped; out of scope for this repo/session, and part A took the full
  session.
- **Analytics events** (`ralphtv_immersive_enter`/`_exit`, build prompt 04
  Phase A) — not wired. Searched the codebase for any `ralphtv_*` event or
  analytics helper (gtag/PostHog/etc.) and found none, so prompt 04 Phase A
  hasn't landed yet.

### Manual steps

None — no new env vars, no migrations.

### Decisions needing Brook's confirmation

- **Portrait: letterbox vs. wall.** Shipped defaulting to letterbox (picture
  visible + dismissible hint) since it directly targets the 23s dwell-time
  problem. Revert to the old full-screen "Rotate your device" wall by
  changing the `portraitBehavior` prop TVSet passes to `ImmersivePlayer`
  from `'letterbox'` to `'wall'` (one line, `components/tv/TVSet.tsx`).

## 2026-08-05 — Teletext screens: compact on mobile

- **Schedule / Show Info teletext screens** (`TeletextSchedule.tsx`,
  `TeletextShowInfo.tsx`) sized down for the small TV-set screen on mobile:
  - Title images much smaller on mobile — `SCHEDULE.png` `h-10 → h-5`,
    `RALPHTV.png` `h-8 → h-4` (desktop `md:` sizes unchanged).
  - Body/label/show-name text dropped a step on the base breakpoint (desktop
    unchanged).
  - Title image margin-bottom set to a flat 8px (`mb-2`).
  - "SCROLL FOR MORE ▾" hint hidden on mobile (`hidden md:block`).
  - **Schedule body kept on mobile**: the ON NOW / UP NEXT list's `max-height`
    reserve is now responsive (`4.5rem` mobile / `12rem` desktop) with tighter
    mobile header + row spacing, so the listings stay visible on the small
    TV-set screen instead of collapsing under the fixed 12rem reserve. On mobile
    each row is a single line — the show name truncates with an ellipsis
    (`truncate` + `min-w-0`); desktop reverts to normal wrapping
    (`md:whitespace-normal md:overflow-visible`), showing full names.
  - **Show Info on mobile**: keeps the RALPH TV header + show-name title; the
    time/timezone line + playback bar are hidden and the description is
    truncated to a 75-char teaser. Desktop still shows everything.

---

## 2026-08-05 — Mobile TV on-set controls

- **On-set panel works on mobile** (`TVSet.tsx`): removed the mobile
  `pointer-events-none` on the TV's side panel. **Show Info / Schedule** now
  toggle their teletext overlay on the TV-screen cutout (confined to the set),
  and the on-set **Fullscreen** button opens the immersive true-fullscreen player
  on mobile (same as "Tap to watch"); desktop keeps native fullscreen.

---

## 2026-08-05 — Mobile TV true fullscreen

- **True device fullscreen** on the mobile "Tap to watch" immersive view
  (`TVSet.tsx`), replacing the browser-window CSS overlay:
  - **Android / element-FS browsers**: `requestFullscreen()` on the overlay
    element (fired inside the tap gesture, overlay mounted synchronously via
    `flushSync`). Our Schedule / Info / Mute controls live inside the overlay, so
    they render **over the video** in fullscreen. Leaving fullscreen closes the
    immersive view.
  - **iPhone Safari** (no element fullscreen): native `<video>` fullscreen
    (`webkitEnterFullscreen`) for a genuine full-device player. Driven by an
    effect so it fires in-gesture when the stream is ready and re-fires if the
    stream URL resolves just after the tap. **Schedule/Info + the rotate prompt
    are hidden** on this path (can't overlay Apple's player); dismissing the
    native player closes the immersive view.
- **LivePlayer** gained an optional `onVideoEl` prop to surface its `<video>`
  element (used to trigger iOS native fullscreen). Backward compatible — the
  homepage teaser and desktop set are unaffected.

---

## 2026-08-05 — Social meta + SEO fixes

- **Default OG image → static file convention** (`app/opengraph-image.png` new,
  `app/opengraph-image.tsx` removed): replaced the runtime-generated OG card with
  the supplied static 1200×630 PNG. As a file-convention image it's inherited by
  every route (even ones that set their own `openGraph`) and doubles as the
  Twitter `summary_large_image`. Reverted the earlier `openGraph.images` in
  `layout.tsx` (redundant with the file convention).
- **`og:type` / `og:site_name` restored** (`app/page.tsx`): the home page
  re-declared `openGraph`, and Next does NOT deep-merge it across segments — so
  the root's `siteName`/`type`/`locale` were being dropped (Facebook flagged
  `og:type` missing). Removed the redundant page-level block so it inherits the
  root layout's openGraph. (Section pages that set their own openGraph still need
  the same treatment — follow-up.)
- **Single H1 on home** (`components/home/Hero.tsx`): the page had two H1s (the
  `sr-only` descriptive one + the hero title image). Demoted the hero title-image
  wrapper from `<h1>` to `<div>` (keeps its `alt` + animation); the `sr-only`
  text is now the sole H1.
- **Asset cleanup**: removed ~40 unused source SVGs / source frames / sample
  files from `public/` (e.g. `alien burn #N.*`, `saucer_2_*`, `*.svg` sources,
  Duffy web-test files, unused sfx) — the app uses their rasterised/converted
  siblings, which are untouched.

> Note: absolute share URLs resolve from `NEXT_PUBLIC_APP_URL` (`ralph.world`).
> Validators can't fetch the image until that host actually serves (DNS cutover)
> or the env points at the Railway host.

---

## 2026-08-04 — Light-mode polish: circle logo hover + planet pips

- **Circle logo hover** (`globals.css`): in light mode the scroll-in ralph
  circle logo now flips on hover from the `#232323` disc + cream letters to a
  light-grey (`#e3e3db`) disc with black letters. Dark mode unchanged (pink
  letters on hover).
- **Planet panel carousel pips** (`PlanetSection.tsx`): the active/current pip on
  the homepage planet expanding-panel carousel is now white in light mode
  (`bg-ralph-pink light:bg-white`) — still pink in dark mode.

---

## 2026-08-01 — Events crowd + footer fill, TV mobile viewing

### Events (`EventsClient.tsx`, `MinglingCharacters.tsx`, `PageShift.tsx`)
- **Footer fill on tall displays**: on the events route (≥992) the body gets
  `min-height: 100svh` so `main flex-1` pins the footer to the bottom (no empty
  space below it on an iMac), and the events section stretches down to meet the
  footer so its white background fills the gap. Both driven by a scroll/resize +
  `ResizeObserver` effect that measures the section against the footer.
- **Dense foreground crowd**: 40 mingling characters render IN FRONT of the arms
  and the sparse back row, spread evenly across the width and gently bobbing, so
  it reads as a packed crowd. One shared rAF loop now drives both rows; the front
  crowd sits 300px lower and at `z-50` so it stays the true foreground even when a
  clicked arm (`z-40`) + panel (`z-39`) lift.
- **No clipping above / clean clip below**: the desktop arms container no longer
  clips vertically (arms overflow freely), and the front crowd container's
  `overflow-hidden` was dropped so it can hang below the set. To stop it poking
  out under the footer, `PageShift` (which wraps main + footer) now clips with
  `overflow: clip` at the page bottom.
- **Mobile single event**: the `<992` card container gets an 800px min-height
  floor and centres a lone event vertically.

### Ralph TV (`TVSet.tsx`, `LivePlayer.tsx`, `SCHEDULE.png`, `tv-junkie*.png`)
- **Transparent schedule title**: `SCHEDULE.png` had its black background keyed
  out (pink text + purple bar on transparent).
- **TV junkies**: `tv-junkie-2` (bottom-left) and `tv-junkie` (bottom-right)
  flank the set's base — coloured in dark mode, grayscale in light, hidden in
  fullscreen.
- **Contained fullscreen** (desktop): the fullscreened set is now flex-centred
  and sized to `min(100vw, 100vh × ratio)` so the whole TV fits the screen,
  centred both axes.
- **Mobile viewing (`<768`)**: the ornate set becomes a **"Tap to watch"** poster
  (Gooper title, white play circle + black arrow); the on-TV controls go inactive
  (too small to tap). Tapping opens an **immersive CSS fixed overlay** (works on
  iPhone, where element-fullscreen doesn't) with the full-bleed `object-contain`
  video, page-scroll lock, and a best-effort landscape orientation lock. Portrait
  shows a **"Rotate your device"** prompt (Gooper title, Roboto-semibold subtitle,
  `< Exit`). Controls: simple white/black **Schedule / Info / Mute** blocks
  bottom-right and the shared **`ShadowCloseButton`** top-right.
- **LivePlayer** gained backward-compatible optional props — controlled mute
  (`muted` / `onMutedChange`), `fit` (`cover`|`contain`), and `hideMuteUi` — used
  only by the immersive view; the homepage teaser and desktop set are unchanged.
- `RALPHTV.png` wordmark downscaled 1414×290 → 720×141 (still transparent).

### Shop (`ShopClient.tsx`)
- **Dynamic category tabs**: The Mag / Merch / Random S\*\*t only appear when the
  category has ≥1 product; the default active tab is the first non-empty
  category, and tab widths distribute evenly across whatever's shown (mirrors the
  magazine dynamic categories).

---

## 2026-07-30 — Case-study polish, shared close button, nav + misc

- **Shared close button** (`ShadowCloseButton.tsx` new): the white shadow-press
  button with a 2px black X is now one component, reused by the cart drawer,
  mobile menu, article overlay, footer contact/location panel, and the magazine
  bubble carousel (replaced their bespoke close buttons).
- **Nav** (`Nav.tsx`): the logged-in account avatar moved to the right cluster —
  it now takes the Login/Subscribe button's slot (button when logged out, avatar
  when logged in). "Work with us" always carries the scroll margin.
- **Theme** (`ThemeContext.tsx`): light theme relabelled **"Light burst"**.
- **Mobile menu** (`MobileMenu.tsx`): removed the "Weren't you an agency?" link.
- **Magazine grid** (`ArticleGrid.tsx`): larger body copy (18px), category tags
  (12px) and title (`text-base`/`md:text-lg`), tighter line-height; on touch the
  hover-explode is disabled and the title shows as a constant label.
- **Case-study page** (`CaseStudyPage.tsx`, `CaseStudyCarousel.tsx`, `globals.css`):
  - Hero subtitle + tags now black in light mode; client logo sits on an
    off-black `#232323` chip in light mode so white logos stay legible.
  - Carousel: fixed portrait media overflowing onto the copy (cards fill the
    container); pips swapped to the product-page `bullet_on/off` svgs (monochrome
    in light); arrows swapped to the bubble-carousel chevrons (white in dark,
    black in light); removed the "n / total" counter.
  - Footer divider swapped to the cart-drawer divider asset (white in dark, black
    in light, max 400px). Back-to-Work-with-Ralph link moved to the foot of the
    article, centred, Gooper 18px with a `<`, pink in dark / black in light,
    0.6 hover/active.
- **Hide parallax on case studies** (`MidgroundCanvas.tsx`, `ForegroundLayer.tsx`,
  `ForegroundCanvas.tsx`): the moon/planet/tentacle/alien/saucer parallax layers
  are hidden on `/case-studies/*` (also nudged the midground moon + planet
  positions).

---

## 2026-07-31 — Space Invaders game + Lab revamp

- **Space Invaders** (`/space-invaders`, `components/games/space-invaders/*`):
  refactored the old JS prototype into a typed canvas game — ship with
  velocity/friction + dual-side fire, alien waves that march/drop/speed up and
  fire back, AABB collisions, explosions, win/lose. Added a 2s row-cascade intro
  (aliens drop in top-first, ship rises from below, both centred), a bottom-right
  3-digit score in the Gooper title font (1pt/alien, 5pt/flyer), a "Play" shadow
  button as the only start trigger, chevron-key instructions, and a "< Back" link
  to `/lab`. Assets via one manifest (`/imgs/game` + `/sfx`), exhaust sliced from
  the site's sprite sheet. Canvas monochrome + text black in light mode; blast
  pink in dark / off-black in light; redirects to `/lab` below 992.
- **Shoot the background flyers** (`lib/bg-flyer-targets.ts`, `MidgroundCanvas.tsx`):
  the global satellite/chaser publish their live screen boxes; a player bullet
  hitting one fires a 200px blast that clears invaders in radius (+5pts). The moon
  is hidden on this route.
- **Route chrome**: the nav stays but is pinned collapsed (circle logo) on
  `/space-invaders`; footer hidden; page scroll locked; navigating in slides the
  outgoing page out to the left (`PageTransitionWrapper`).
- **Lab revamp** (`LabClient.tsx`, `LabGrid.tsx`, `LabOverlay.tsx`): grid reworked
  into tight magazine-style cards (2px borders, square corners, 4:3 image on
  ralph-yellow, "Read more >"), each extruding a solid ralph-yellow 3D side on
  hover (direction from grid position; disabled on touch; image fades to 0.6).
  Below 768 it's a full-bleed equal-height Swiper carousel with the case-study
  arrows + pips. Overlay now uses the shared shadow close button, square corners,
  scroll lock, sits over the nav, with monochrome tags + a shadow "Launch project"
  button. The planet character is a looping saucer linking to the game.

---

## 2026-07-28 — Hide empty magazine categories

- **Magazine categories** (`MagazineClient.tsx`, `CategoryTabs.tsx`): category
  tabs with no grid articles are now hidden. The available category slugs are
  derived from articles' `contentTags` (cover story excluded, since it always
  shows), and the visible tabs re-distribute the row width evenly.

---

## 2026-07-28 — TV status bar hidden, midground planet nudge

- **Ralph TV** (`TVSet.tsx`): hid the "On now / Up next" status bar below the TV.
- **Midground parallax** (`MidgroundCanvas.tsx`): moved the planet up 150px.

---

## 2026-07-28 — Magazine grid: dividers, loaders, coin link, tap states

- **Got-coin links to the shop** (`MagazineClient.tsx`): the spinning coin on the
  magazine planet is now a link to `/shop`.
- **Category → grid gap** (`ArticleGrid.tsx`): bumped the grid's top margin to 40px
  so it matches the cover-story → categories gap.
- **Grid segmenting lines** (`ArticleGrid.tsx`): 2px black gridlines. The outer
  frame is an outline that sits *below* the card entries (so an exploding card
  rises over it); the inner dividers draw *over* the cards, only between adjacent
  cells.
- **Grid image loaders** (`ArticleGrid.tsx`): each card shows a spinner on a
  ralph-orange background, then fades the image in once loaded — the state resets
  on category change so new images spin up (`GridCardImage`, handles local +
  remote sources incl. cached).
- **Category buttons** (`CategoryTabs.tsx`): 0.6-opacity hover in light mode.
- **Grid entries** (`globals.css`, `.mag-grid-card`): 0.6-opacity active state on
  touch screens while pressed.

---

## 2026-07-27 — Magazine bubble carousel + planet characters

- **Magazine planet creature + bubble carousel** (`MagBubbleCarousel.tsx` new,
  `MagazineClient.tsx`, `app/magazine/page.tsx`, `mag-creature.png`,
  `mag_bubble.svg`): a creature perched on the magazine planet's top-left curve
  (keeps its orange in dark, monochrome in light, feet-anchored breathing bob).
  Clicking it opens a speech-bubble overlay — portalled to `document.body` so it
  sits above the nav, with the page scroll locked. Inside `mag_bubble.svg`
  (612 × 419, centred, near the top) it shows the **latest magazine issue's
  product-page image gallery** in a Swiper carousel: homepage-panel-style
  arrows, circular white-bordered pips, "Oi no peaking / Oh… go on then. This
  issue is the nuts!" copy, and a shadow close button (SVG ✕). Light mode: bubble
  recolours to off-black `#232323` (inline SVG), arrows flip to white/black. The
  creature + overlay are gated to ≥ 992px.
- **Midground parallax** (`MidgroundCanvas.tsx`): added `tenticle-flare.png` as a
  third static prop alongside the moon/planet; nudged the moon up.
- **Footer planet** (`FooterPlanet.tsx`): `ralph_flag.png` planted centrally on
  the planet top, with the eyed-alien and `planet-feeder.png` flanking it
  (hidden < 768). Responsive tuning — flag shrinks 20% < 576, more top padding
  and tighter tagline padding on small screens.
- **Events planet** (`EventsClient.tsx`): dinodog character now monochrome in
  light mode.
- **Scroll-in circle logo** (`globals.css`): inverts in light mode — cream disc +
  black letters becomes a `#232323` disc with cream letters (pink hover kept).

---

## 2026-07-26 — Work-with-us stacking, case-study carousel + light mode

- **Work-with-us responsive stacking** (`ParallaxPlanets.tsx`, `WhatsNextPlanet.tsx`,
  `ExpertisePlanet.tsx`): below 992px the two planets stop parallaxing and stack
  (Expertise on top), with an increased gap, 200px bottom padding, and the
  What's Next planet dropped to a lower z-index with its shadow rotated to sit at
  the planet top. Content blocks are now full-width `max-w-[380px]` with standard
  side padding.
- **Bullet stars** (`BulletStar.tsx` new, `globals.css`): expertise bullets render
  as inline SVGs so their white paths recolour to off-black (`#232323`) in light
  mode; shrunk to 20px and moved to hug each point below 576px.
- **Expertise planet characters** (`ExpertisePlanet.tsx`): `banner_boy` perched on
  the planet top (half size, monochrome in light) and `cat-o-tronic` at the bottom
  (higher z than the planet, hidden < 992). Both new PNGs.
- **Case studies carousel** (`PlayPlanets.tsx`): below 768px the case-study planets
  become a full-bleed Swiper carousel — uniform size, looped, `ring-inset` so the
  pink ring isn't clipped, shop-style bullet nav (monochrome in light). Hover
  tooltip is always white bg + black text.
- **Case study page light mode** (`CaseStudyPage.tsx`, `CaseStudyCarousel.tsx`):
  the page was white-text-only (dark theme); all copy now flips to black in light
  mode — title, section labels, body, outro, and the carousel arrows/dots/counter.
  The title and outro heading render in **Gooper Trial**, and both CTAs
  ("Get in touch", "Click to Launch") are now shared shadow buttons.

---

## 2026-07-26 — Saucer fight, focus colours, shop loaders, planet characters

- **Saucer show 2nd fighter → saucer_2** (`saucerShow.ts`, `saucer_2.png`): the
  larger fighter now uses a 3-frame animated sprite (packed from saucer_2_1..3),
  drawn 25% smaller. (The temporary preview DEBUG flags in `saucerShow.ts` and
  `CanvasStage.tsx` are back to `false` — natural 1–5 min delay + reduced-motion
  respect restored.)
- **Theme-aware focus colour** (`globals.css` + input rings): keyboard
  `:focus-visible` outline and the input focus rings/borders are **pink in dark
  mode, mid-grey (`#a3a3a3` / neutral-400) in light mode** — across Footer,
  LoginForm, reset-password, JP contact, and the account privacy toggle.
- **Theme trigger light hover** (`ThemeToggle.tsx`): in light mode the toggle no
  longer goes pink on hover/open — it dims to 0.6 opacity instead.
- **Shop image loaders** (`FadeImage.tsx`, `ProductCard`, `ProductDetail`): a
  shared component shows a theme-aware skeleton then fades the photo in on load,
  used on the listings grid and the product-page gallery.
- **Error page** (`app/error.tsx`): "Try again" is now a shadow button — pink in
  dark, off-black (`#232323`) fill + white text in light.
- **Planet characters**: dinodog on the events planet top edge (centred −300px,
  responsive vertical, hidden < 768) and spacecat on the login/signup planet top
  edge (centred +300px, hidden < 768, monochrome in light). Both PNG-rasterised
  from SVG for reliable rendering.
- **Login "or" divider** (`LoginForm.tsx`): restored vertical spacing via inline
  padding (a Tailwind arbitrary class wasn't making it into the served CSS).
- **Touch tap feedback** (`globals.css`): on no-hover devices, links/buttons dim
  to 0.6 opacity while pressed (shadow `.btn-press` buttons opt out).

---

## 2026-07-26 — Theme switcher, account light mode, nav + alien-burn saucer

- **Theme switcher now visible** (`Nav.tsx`, `ThemeToggle.tsx`, `ThemeContext.tsx`):
  restored the toggle in the desktop nav and added it to the mobile menu
  (inline, below the login link). Only the two finished themes — **Starfield**
  and **Light** — are selectable; the immersive themes are disabled (their
  canvas is CSP-blocked). The chosen theme now persists (localStorage), guarded
  so a stale/disabled value can't stick you on a broken background.
  - Swatches are now mini theme previews (Starfield = black + white stars;
    Light = off-white + black dots) instead of gradients; the trigger circle
    shows the active theme's swatch. Light-mode chrome: black swatch borders,
    black dropdown notch/shadow/border, white underlay, mid-opacity-black hover
    on the trigger, low-opacity-black hover on the dropdown rows.
- **Account page light mode** (`app/account/*`, `PrivacyControls`,
  `SignOutButton`): sheet → `#232323`, text → white, dividers → white/10, avatar
  border → white, PAID pill → white/black, pink links → white, outline buttons →
  white; the upgrade CTA is now a shadow button (pink on the white sheet in dark,
  white on the `#232323` sheet in light).
- **Nav** (`Nav.tsx`): "Work with us" moved to the left cluster; it shifts right
  to clear the circle logo as it scales in on scroll (and nests right of the
  account avatar when logged in).
- **Alien-burn saucer** (`AlienBurnSaucer.tsx`, `animations.ts`,
  `alien-burn.png`, `ForegroundLayer.tsx`, `MobileMenu.tsx`): packed a 9-frame
  sprite sheet from transparent SVGs and replaced `item_front_saucer.png`. Plays
  forward-then-reverse (pingpong) with the exhaust plume looping behind it
  (centred, tucked 40px into the saucer's bottom). On the mobile menu the saucer
  fires up from below, through the screen and out the top each time the menu
  opens. Monochrome in light mode.
- **Mobile menu polish** (`MobileMenu.tsx`): link hover → underline, pressed →
  0.6 opacity; moon nudged +100px.
- **Touch tap feedback** (`globals.css`): on no-hover devices every link/button
  dims to 0.6 opacity while pressed (shadow `.btn-press` buttons opt out, keeping
  their translate press).

---

## 2026-07-26 — Light-mode pass: work-with-us, join-ralph, footer, cart, 404

Continuation of the light-mode work — decorative art desaturated and remaining
chrome/surfaces adapted for `[data-theme="light"]`.

- **Monochrome decorative art in light mode** (`light:grayscale`): footer
  `Globe`, the homepage footer-planet eyed alien (`FooterPlanet.tsx`), the
  magazine planet-top `got-coin` sprite (`MagazineClient.tsx`), and on
  `/join-ralph` the "fun worth finding" badge (both slides) + painter character.
- **Magazine** (`ArticleGrid.tsx`): article-card category label (e.g. "COMEDY")
  → white in light mode (pink in dark).
- **Shop** (`ProductDetail.tsx`): "< Back" button → white in light mode.
- **Work-with-us** (`components/play/*`):
  - Case-study planets (`PlayPlanets.tsx`): removed the always-on title overlay;
    it's now a hover tooltip that fills the whole planet circle — white bg/black
    text in dark, `#232323`/white in light.
  - Expertise planet (`ExpertisePlanet.tsx` + new `expertise_planet.svg`):
    swapped the PNG for an inlined SVG so light mode recolours only the white
    body to `#232323` (black + pink details kept); intro/bullet copy → white.
    Sized to fill width + `overflow:visible` so it matches the old PNG.
  - What's-next planet shadow (`WhatsNextPlanet.tsx`): swapped to
    `planet_shadow.svg` and `light:invert` so it reads as white opacities.
- **Join-ralph** (`JoinRalphClient.tsx`, `app/login/LoginForm.tsx`): planet
  silhouette + content sheet → `#232323`; "JOIN RALPH" art → white; all copy →
  white. The shared `LoginForm` gets a `bare`-scoped light treatment (so
  `/login`'s white card is untouched): heading, "or", switcher (active fill →
  white, border + inactive tabs → white), forgot-password, terms, and the
  Sign in / Create account CTA fill → white.
- **Footer** (`Footer.tsx`, `globals.css`): find-us panel → `#232323`; office
  titles / dividers / close button → `light:grayscale`; contact-form field
  borders → black and Submit → normal (non-pink) shadow button in light mode.
  Social buttons now hover to a **white** bg and "Contact us" to off-white
  (both themes). Footer border-tops kept true black.
- **Cart drawer** (`CartDrawer.tsx`): light mode → `#232323` bg, white overlay
  at the same opacity, monochrome close button, white dividers, white text
  throughout, and a normal (white-fill) checkout shadow button.
- **Mobile menu** (`MobileMenu.tsx`): close button → `light:grayscale`.
- **404** (`app/not-found.tsx`): "404" → black and "Back home" → off-black fill
  / white text in light mode.

---

## 2026-07-26 — Light-mode subpage surfaces + panel reveal rewrite

- **Homepage panel reveal animation** (`PlanetSection.tsx`): rewrote the
  clip-path reveal to animate a single numeric MotionValue (the inset px) and
  rebuild the clip-path each frame with `useMotionTemplate`. Fixes two bugs:
  the collapse snapped partway then vanished (framer can't reliably interpolate
  a whole `inset()` string), and — with reduce-motion on — the expand was
  instant (the global `prefers-reduced-motion` rule zeroes CSS
  transition-duration; the MotionValue is JS-driven so it survives). `round
  12px` is literal template text, so the rounded corners are kept.
- **Panel vertical centring** (`PlanetSection.tsx`): panel is centred on the
  planet at every breakpoint (`top = planetCenterY - PANEL_HEIGHT/2`), replacing
  the desktop bottom-anchored offset that sat it slightly high.
- **Light-mode dark surfaces on all five subpages** (magazine / tv / shop /
  lab / events): the below-planet white "sheet" and the white planet-top
  silhouette are recoloured to **`#232323`** in light mode. The silhouette is
  the `fill:#fff` *background* SVG layer, darkened via `brightness(0.1373)`
  (turns `#fff` → `#232323`); the **coloured foreground planet is left as-is**.
  Content text sitting directly on the sheet flips to white; text inside image
  tiles / coloured chips / self-contained cards is left alone.
- **Magazine** (`MagazineClient.tsx`, `CoverStory.tsx`, `CategoryTabs.tsx`,
  `ArticleGrid.tsx`): "Cover Story" title art → white (`brightness-0 invert`);
  cover-story ribbon now a fixed **"JUICEE"** label (white / black in light
  mode); nested article-grid section → `#232323`.
- **Shop** (`ShopClient.tsx`, `ProductCard.tsx`, `ProductDetail.tsx`): the
  white product-image frame PNG is darkened to `#232323` in light mode so it
  blends into the sheet again (it previously blended into the white sheet);
  product title/price/date + detail copy → white.
- **Homepage expandable panels** (`PlanetSection.tsx`): light-mode panel
  background is `#232323` (was true black) to match the subpage surfaces.
- **Active underlines in light mode**: main-nav active underline → **black**
  (`Nav.tsx`); magazine + shop category underlines → **white** and nudged to
  `calc(50% + 15px)` so they read as an underline, not a strikethrough.
- **Error page** (`app/error.tsx`): heading/body/ref text → black in light mode.
- **Removed the short-lived `onBlack` Button variant** (`ui/Button.tsx` + call
  sites): the `#232323` surfaces read fine with the normal white/black shadow
  buttons, so the inverse variant was dropped site-wide.

---

## 2026-07-25 — Homepage panel carousels, title SVGs & animation fixes

- **Magazine + shop panel carousels** (`PlanetSection.tsx`, `homepage.ts`,
  `PlanetSection.types.ts`): the magazine panel now carries a Swiper carousel
  (left of the copy) of the **latest 4 published articles**; each slide deep-
  links to its article (`/magazine/[slug]`) while the rest of the panel links
  to the section. Same deep-link behaviour on the shop carousel
  (`/shop/[handle]`). Added an optional `href` to `ModuleItem`; the magazine
  query now always returns the latest 4 published (the stale
  `home_magazine_picks` config pointed at articles not in this DB, so the
  carousel came up empty).
- **Carousel width** now clamps to its column (`Math.min(323, columnWidth)`)
  so it no longer overflows the 280px narrow column into the next one < 1200.
- **Title art → inline SVGs** (`TitleArt.tsx` + `ralph_{tv,magazine,events,
  shop,lab}_title.svg`): the five planet titles are injected as inline SVG
  (fetched once, cached) so CSS can recolour `fill`/`stroke` per theme instead
  of the old `brightness-0`/`invert` filters. Light mode: black fill/white
  stroke next to the planet, white fill/black stroke on the panel. Dark mode:
  panel titles fill **black** — except **Ralph TV**, which stays white
  (`.title-art--panel-tv`). Replaces the stopgap noted in the light-mode entry.
- **Panel reveal animation** (`PlanetSection.tsx`): the expand/contract had two
  bugs — the collapse snapped partway then vanished, and (with reduce-motion
  on) the expand was instant. Root causes: framer can't reliably interpolate a
  whole `inset()` string (snap), and the global `prefers-reduced-motion` rule
  zeroes all CSS `transition-duration` (instant). Fixed by animating a single
  numeric MotionValue (the inset px) and rebuilding the clip-path each frame via
  `useMotionTemplate` — JS-driven (survives reduce-motion), interpolates
  cleanly both ways, and keeps `round 12px` rounded corners.
- **Panel vertical centring** (`PlanetSection.tsx`): the panel is now centred on
  the planet at every breakpoint (`top = planetCenterY - PANEL_HEIGHT/2`),
  replacing the desktop bottom-anchored offset that sat it slightly high.
  Removed the now-unused `planetHeight` state and `PEEK_VISIBLE` const.

---

## 2026-07-25 — Light mode styling

Full light-mode pass (branch `feat/light-mode`). The dark theme
(`cosy-dynamics`) remains the forced default; **`?theme=light`** previews light
mode (query-only — not persisted, so it can never get stuck).

- **Tailwind `light:` variant** (`app/globals.css`) — `light:` utilities apply
  under `[data-theme="light"]`; all changes below are scoped to it. Added a
  `--nav-scrim` RGB token (black in dark, white in light) for the header bars.
- **Nav / header** (`Nav.tsx`): black text; nav buttons → black text/border
  with black-bg/white-text active+hover; WORLDS links black (top + scrolled);
  header blur-bar scrim white; RALPH wordmark, basket icon + counter → black.
- **Section intros + home hero** (`SectionIntro.tsx`, `Hero.tsx`): title
  images `brightness-0` (black) and intro text black.
- **Mobile menu** (`MobileMenu.tsx`): black links/headers + black wordmark.
- **Starfield** (`Starfield.tsx`): now runs in light mode with **dark** stars
  and dark shooting-star trails.
- **Homepage planets** (`PlanetSection.tsx`): planets `grayscale`; planet title
  (black) + tagline (black); **expandable panels → black bg + white content**,
  using a new **`onBlack`** shadow-button variant (`ui/Button.tsx`: black fill,
  white text/border/shadow).
- **Scroll indicator** (`ScrollIndicator.tsx`): black arrow + label.
- **Canvas layers shown in light mode + monochrome**: `MidgroundCanvas`,
  `CanvasStage`, `ForegroundLayer` (all `grayscale` in light).
- **Footer** (`Footer.tsx`): pink top border → black. **Footer planet**
  (`FooterPlanet.tsx`): stretches to full width (capped 1500px, fixed height)
  at ≥1200 instead of a fixed ~1087px.

> Stopgap: the planet/section title art is recoloured via `brightness-0` /
> `invert` filters — to be replaced with currentColor SVGs so title fill/stroke
> are fully theme-controllable.

---

## 2026-07-25 — Force dark theme + Duffy Hand Letters article titles

- **Force the dark theme for everyone** (`context/ThemeContext.tsx`): always
  apply `cosy-dynamics`, ignoring any stored `ralph-theme` preference. The
  theme switcher is hidden for launch, but a *stale stored preference* left
  some users stuck on a broken background with no way to change it — `light`
  renders a `#FAFAFA` light-grey bg, and `ralph-world`/`multicolor` render the
  visual-canvas iframe which the CSP `frame-src` blocks (grey). Diagnosed from
  a colleague's console showing the blocked-iframe CSP error. The stored-theme
  read is commented out, ready to restore when multi-theme ships.
- **Duffy Hand Letters for article titles** (`app/globals.css` +
  `public/fonts/DuffyHandLetters-Regular.woff2`): new `@font-face`
  (`font-display: swap`), applied with a **Gooper fallback** to:
  - the **article overlay** title (`ArticleOverlay` h1) — 40px < 576 / 48px
    576–991 / **60px ≥ 992**,
  - the **magazine cover-story** title (`CoverStory`) — 40px < 576 / 48px
    ≥ 576.
  Grid-card titles left on their existing sans-serif.

---

## 2026-07-22 — Integrate login into the /join-ralph subscribe journey

Merged auth into the subscribe flow so `/join-ralph` is the single entry point;
`/login` stays as an internal endpoint (email-verify / password-reset /
protected-route callbacks) but is no longer user-facing — full retirement
deferred.

`app/login/LoginForm.tsx` (now shared with join-ralph):
- New optional props: `heading` (black Gooper title above Google — join-ralph
  only), `bare` (no white card / vertical padding, for the white subscribe
  page), `onSignupSuccess(fields)` (fires once on signup so the host flow can
  advance).
- Removed two text blocks (password "Minimum 10 characters." hint + the "we'll
  email you a link…" note).
- Inputs: label-less with **placeholders** (aria-label kept for AT), bg
  `#D9D9D9`, 8px radius, placeholder colour `#000000BF`; **Name is now
  required**.
- "or" divider is black Gooper with the rules removed; legal line is black
  with **Terms** → `/legal/terms` and **Privacy Policy** → `/legal/privacy`.

`components/join-ralph/JoinRalphClient.tsx` — rebuilt into 3 slides:
- **Slide 1:** JOIN RALPH art (left) + the login/signup form (right).
  Sign in → `/account`; Google → `/account`; Create account → advance to the
  tier slide. Removed the old email + name/password signup slides.
- **Slide 2 (tier):** new copy — Digital Ralph £FREE / Physical Ralph £3 per
  month — under a centred "Hey, [name]. Select your subscription level"
  heading with a rotated "fun worth finding" star. **I want to see Ralph** →
  `/magazine`; **I want to hold Ralph** → `/api/account/upgrade` (Stripe;
  bounces to login if the just-signed-up user isn't authed yet — verify-then-
  checkout still a backend TODO). Second block right-aligned.
- **Slide 3 (verify):** unchanged (reachable via direct link / preview).
- Responsive Slide 1: single stacked column < 992 (art collapses to the title
  height; painter is absolute + hidden < 992), form capped to 408px & centred
  < 992; mag cover shows only ≥ 1200; title 180px < 992 / 250px ≥ 992; badge
  centred, nudged right (120/150px), shown on mobile.

`components/layout/Nav.tsx`, `components/layout/MobileMenu.tsx`:
- Removed the "Log in" button; "Subscribe to Ralph" → **"Login / Subscribe"**.
  On desktop the button moved to the right cluster, next to the basket.

---

## 2026-07-22 — Build fix (emnapi overrides) + email wordmark

- **Build fix:** removed the `@emnapi/*` / `@napi-rs` `overrides` from
  `package.json` and regenerated `package-lock.json`. The overrides pinned
  `@emnapi/core`/`runtime` to `1.11.2`, but adding `@react-email/ui` shifted
  the tree so the lockfile resolved `1.11.1`; a newer npm (Railway/Nixpacks)
  enforced the override on `npm ci` and failed `EUSAGE` (missing `1.11.2`)
  while local npm 11.6.2 didn't. These are optional wasm-fallback deps for
  `@tailwindcss/oxide` (the Linux build uses the native binary), so pinning
  bought nothing. Verified a clean production-mode `npm ci` now passes.
- **Email header:** switched the wordmark to `ralph-wordmark-white-240.png`
  (240px source) rendered at **120px** for a crisp 2× on retina.

---

## 2026-07-22 — Transactional email styling: shadow CTA, dividers, Gooper

`components/emails/*` (shared `EmailLayout` + the 5 migrated templates):
- **CTA button** restyled to match the site's shadow button — pink fill,
  black bold text, 2px black border, hard `4px 4px 0` black offset shadow,
  **square corners** (no radius). `box-shadow`/radius degrade gracefully in
  Outlook (flat bordered button).
- **Divider** between title and content now on **all** templates (added to
  the 5 that lacked it), matching the branded ones.
- **CTA spacing** made symmetric — equal gap above and below the button.
- **Footer** `ralph.world` is now a link to `https://ralph.world/` (and the
  `© … Ralph.World · ralph.world` line renders on every email now that all
  share `EmailLayout`).
- **Gooper** display font on the **title (h1)** and **CTA text**, via a scoped
  `@font-face` in the head (not React Email's global `<Font>`, which would
  restyle body text). Falls back to **sans-serif** (`"Helvetica Neue",
  Helvetica, Arial`) where web fonts aren't supported (Gmail/Outlook); Gooper
  renders in Apple Mail / iOS. Font loads from the deployed asset host.

---

## 2026-07-22 — Transactional email header + unified layout

`components/emails/*`, `public/ralph-wordmark-white.png`, `package.json`:
- **Header logo** now sits **top-left at 200px** (was centered, 120px) and uses
  the new **white wordmark** (`ralph-wordmark-white.png`) — the previous pink
  wordmark was near-invisible on the brand-pink header bar. (Logo still loads
  from the Railway asset host / `EMAIL_ASSET_URL`, so the white PNG must be
  deployed for it to render.)
- **All 9 templates now share `EmailLayout`.** Migrated the 5 that were
  standalone with ad-hoc styling (`EmailVerification`, `EventRsvp`,
  `PaymentFailed`, `PasswordReset`, `SubscriptionReceipt`) to wrap in
  `EmailLayout`, mapping their inline styles to the shared `styles` helpers.
  Content/props unchanged; side-benefit: they gain the consistent branded
  header + footer and their CTAs move to the current brand pink `#EA128B`
  (from the old `#FF2098`).
- **Local preview tooling:** added `@react-email/ui` as a devDependency — the
  `npm run email:dev` React Email preview server (port 3500) requires it, and
  v6.9 otherwise stalls on an interactive install prompt.

---

## 2026-07-22 — Join Ralph decoration tweaks + subscribe/login journey spec

`components/join-ralph/JoinRalphClient.tsx` (+ `public/imgs/fun-worth-finding.svg`,
`public/imgs/text-join-ralph.svg`):
- Added the **"Fun worth finding" badge** absolute in the upper-right of the
  title column (`right-0 top-[-20px]`, 130px, desktop-only, non-interactive).
- Nudged the **magazine cover** further left (`-left-2` → `left-[-48px]`) and
  raised the **painter character** by 100px (`translateY -100 → -200`).
- Swapped the slides container from `overflow-hidden` to
  `overflow-clip` + `[overflow-clip-margin:40px]` so the mag cover / badge can
  bleed ~40px past the edge without being cropped, while the full-width slide
  transitions (translate 100% **and** fade) stay effectively clipped. Falls
  back to edge-clipping on browsers without `overflow-clip-margin`.

`docs/subscribe-login-journey-backend-spec.md` (new): spec to forward to the
backend dev for the reworked email-first Subscribe/Login journey. Documents the
one hard requirement — a new enumeration-aware `POST /api/auth/check-email`
endpoint (`{ exists, hasPassword, usesGoogle, verified }`, rate-limited) to
branch login vs. signup — plus the unverified-signup → tier/paid-checkout
decision, and the front-end/back-end boundary.

---

## 2026-07-21 — Events panel poster loading + mobile arm z-index

`components/events/MinglingCharacters.tsx`:
- **Expanded-panel poster loads gracefully.** New `PosterImage` component:
  shows a centred spinner while the poster loads, then fades the image up
  (`opacity 0→1`, 500ms) once it's ready. Guards the cached-image case (an
  on-mount `img.complete` check so it never stays stuck invisible) and
  clears the spinner on error. (No frame box behind the spinner.)
- **Mobile arms sit above the cards.** The side-entering hands moved from
  `z-5` to `z-20` — above the mini card panels (`z-15`) — so the hand
  reaching in from the side overlaps the card. They still slide out at 0
  opacity when a card is expanded, so they never cover the `z-90` expanded
  view. (Fixes a regression from dropping the arms container's
  stacking-context z-index during the arms overhaul.)

---

## 2026-07-21 — Events arms overhaul + UI polish

### Events — arm rendering, click zones & past-event gate
`components/events/Arm.tsx`, `components/events/MinglingCharacters.tsx`,
`lib/data/events.ts`:
- **Fixed: only 2 of 6 arms rendered.** The inline-SVG `<Arm>` injects each
  shape via `innerHTML`; only `arm_2.svg` ships explicit `width`/`height`,
  the others carry just a `viewBox`, so in the `width:auto` wrapper the
  attribute-less shapes collapsed to zero size. Only arms landing on
  `arm_2` (shapeId 1 → indices 1 & 5) had a size — hence exactly two arms.
  Forced the injected `<svg>` to fill the wrapper's definite height
  (`[&>svg]:h-full [&>svg]:w-auto`) so every shape sizes identically. Also
  fixes the decorative mobile arms.
- **Equal-width click zones (desktop).** The section is split into
  `eventCount` equal columns; clicking / Enter / Space on a column opens
  that event — a big, unambiguous target vs. the narrow arm, and it scales
  to any count. Zones go inert while a mini/expanded panel is open;
  hover/focus on a zone highlights its arm.
- **Arms centred + sized to their zone.** Each arm centres on its zone and
  its height is derived from the measured zone width (ResizeObserver),
  floored 380–500px with modest neighbour overlap allowed (arm ≤ ~1.3× its
  zone), replacing the old 15–85% band so all events fan out evenly and
  stay tall/readable at any count or width.
- **z-index layering on click.** The clicked (or expanded) arm lifts to the
  top (40), its panel sits just under it (39) but above every resting arm
  (20). Removed the arms container's stacking-context `z-index` so per-arm
  z competes directly with the panels layer.
- **Past events hidden.** `getActiveEvents` now gates on the event date
  (start of today), not just the CMS `is_past` flag, so a past-dated event
  drops its arm even when the flag lags. Undated events stay visible;
  `getEventBySlug` (direct `/events/[slug]` links) is unaffected.

### UI polish
- `components/layout/Footer.tsx`: social links (TikTok / Instagram / YouTube)
  are now CMS-driven from the footer site-copy URLs (each icon hidden when
  no URL is set — no dead `#` links); the expanded location/contact panel
  closes automatically on route change.
- `components/magazine/ArticleOverlay.tsx`: Facebook / X / Link share buttons
  wired up — Facebook sharer + X intent open share popups; "Link" copies the
  article's canonical URL to the clipboard with brief "Copied!" feedback.
- `components/magazine/MagazineClient.tsx`: the magazine planet sprite (alien)
  now fades in/out together with the planet.
- `components/layout/Nav.tsx`, `components/layout/MobileMenu.tsx`: language
  selector hidden (header + mobile menu); the logged-in account avatar moved
  to the left cluster on **both** mobile (beside the burger) and desktop
  (beside the circle logo, using the same scroll-in `buttonMargin` shift as
  the Subscribe button), with the Ralph logo spaced correctly.
- `components/anim/CanvasStage.tsx`, `lib/anim/saucerShow.ts`: reduced the
  screen-takeover animations (saucers/aliens) — first appearance random
  1–5 min, then repeats every 10 min.
- `components/jp/JpContactClient.tsx`: `/jp/contact` restructured to the
  shared planet-top layout (pink planet) with a pink shadow confirm button.
- `app/account/page.tsx`: Preferences section (theme + language) hidden for
  launch until those features ship.

---

## 2026-07-20 — Magazine article overlay polish

`components/magazine/ArticleOverlay.tsx`:
- **Close button now stays pinned** while reading: the overlay frame is a
  non-scrolling `fixed` container (`overflow-hidden`) and the content scrolls
  in an inner `overflow-y-auto` wrapper, so the (absolute) close button holds
  its start position on every breakpoint (was scrolling away with the body).
- Close button is **32×32px on <992** (48×48 at ≥992).
- **Full-bleed overlay** at all sizes (`inset-0`) — removed the `inset-3/4/6`
  gap that framed the article on ≥576.
- Middle-container padding: `<576` right = 32px (`pr-8`); `576–767`
  left/right = 40px (`px-10`); 768+ unchanged.

---

## 2026-07-19 — A11y/SEO/Perf audit Phases 1 & 2 + UI polish

Implemented the first two phases of the pre-launch audit
(`docs/audit-a11y-seo-performance-2026-07-15.md`) and a batch of related
UI polish. The audit doc is kept as the living record — every item has a
✅/⏳ status, a Progress log, and a tag for the standard it fixes (WCAG
criterion + level / SEO purpose / Core Web Vital).

### Audit Phase 1 — perf/SEO/a11y quick wins (commit 693b2b6)
- **Favicon set**: replaced the 420 KB PNG favicon with
  `app/{favicon.ico,icon.png,apple-icon.png}` + `public/{icon-192,icon-512,
  icon-maskable-512}.png`; added `public/manifest.webmanifest` +
  `theme-color`. Tab now loads ~15 KB instead of 426 KB.
- **Images**: `next.config.ts` `remotePatterns` (cdn.shopify.com +
  picsum.photos); 4 Shopify `<img>` → `next/image`. CanvasStage gated to
  cosy-dynamics + `min-width:768px`. (Broadcaster/TV thumbnails deferred —
  presigned host unconfirmed.)
- **SEO**: async `sitemap.ts` (article/event/product URLs, dropped dead
  `/play`); `robots.ts` noindex `/reset-password`; home + `/work-with-us`
  metadata + canonicals; noindex on `/login`/`/account`/`/reset-password`;
  branded `not-found.tsx`; reciprocal hreflang `/contact` ↔ `/jp/contact`.
- **A11y**: skip link + `<main id>`; `aria-current` on active nav links;
  cart/globe alt fixes; Gooper font preload.
- Nav: +20px bottom gap on desktop (≥1200) + tablet (≥767) nav rows so
  active-item underlines clear the page content.

### Audit Phase 2 — reduced-motion & focus (commit ac11ddd)
- **Reduced-motion (WCAG 2.2.2/2.3.3)**: CSS blanket rule + per-canvas
  gates (CanvasStage/Midground/Foreground/Starfield) + `useParallax`
  flatten + `<MotionConfig reducedMotion="user">` + instant page
  transitions.
- **Starfield** pauses its rAF on hidden tab (`visibilitychange`).
- **Focus/dialogs**: events overlay taken out of `aria-hidden` (arms/cards
  are labelled buttons; expanded panel is a focus-trapped `role="dialog"`
  with Escape); MobileMenu + ProductOverlay focus trap + Escape + dialog
  role.
- **Landmarks/headings**: `<header>` banner around the nav; h1s on `/tv`,
  `/join-ralph`, home (section titles → h2); PlanetSection fake
  `div role=link` → real links; TVStatic `aria-hidden`; TV countdown
  announces only at 60s/30s/10s.

### Audit Phase 4 — perf deep cuts (commits 9170668, 55fd0d7)
- **Bundle**: `experimental.optimizePackageImports` for framer-motion +
  swiper.
- **Assets**: deleted the unused per-frame sprite folders under
  `public/animations` (2.6 MB) — sprites load from the packed sheets.
- **Deps**: removed unused `@stripe/stripe-js` (client). `hls.js` kept —
  it's used by `hooks/useHls.ts` (audit's "unused" note was stale).
- **Contrast (WCAG 1.4.3)**: black text on pink site-wide (buttons,
  badges, active pills, account avatar) — white-on-`#EA128B` failed AA.
- Confirmed the large PNGs (article_lead, planets) are already optimised
  via `next/image` (local-guarded pattern) — no re-encode needed.
- Deferred: swiper Footer lazy-load (needs panel extraction), re-spriting
  the oversized sheets (art change), Roboto weight trim (all four used).

### Audit Phase 3 — forms & content SEO (commits 8375566, 0494ae8, 85e485b, 255b178, 7d0cf82, ce871d4)
- **Forms accessibility**: Footer contact + Join Ralph now have real
  (sr-only) `<label>`s, `aria-required`, and `aria-live` feedback
  (WCAG 1.3.1/3.3.2/4.1.3). Contact submit stays local for now (a11y-only
  scope; `/api/contact` still TODO).
- **True content URLs (no query strings)**: `/shop/[handle]`,
  `/events/[slug]`, `/magazine/[slug]` now server-render the section shell
  with the item open (via `initial*` props) instead of redirecting to
  `?product=`/`?show=`/`?read=`. In-app pushState UX + transitions preserved;
  magazine now pushState's the pretty URL on open too. Legacy query params
  kept read-only for old links / OAuth return. See
  `docs/true-urls-plan-2026-07-19.md`.
- **Per-item metadata + canonical** on all three routes (+ list-page
  canonicals).
- **JSON-LD**: `<JsonLd>` component; Organization + WebSite (layout) +
  Product / Event / Article (per item). Paid article body never emitted
  server-side (paywall preserved).
- **Per-item OG images** via `openGraph.images` (the item's own image).
- Fixes: reverted the events active-arm 48%/25px overrides so arms bunch in
  space together again; "Something broke" Try-again button now has a black
  shadow (commit 333ca00).

### UI polish
- **Footer** contact/offices panel (commit e296e7b): mobile panel is now
  in normal flow (single page scroll, no nested scroll); opens scrolled so
  the form top sits under the collapsed header; close button aligned to the
  content padding. Home FooterPlanet: 84px bottom clearance < 768 so the
  tagline clears the footer globe.
- **Login** (commit e296e7b): white panel, Gooper "Sign in to Ralph",
  brand shadow buttons (white Google / pink primary with **black** text for
  AA contrast), inputs matched to the Join Ralph fields, footer-clearing
  bottom padding.
- **Home planet panels** (commit 4e96866): stay hidden until the planet
  image loads then open only on hover/tap (removed the load-time "peek"
  sliver); two-column panels now extend down to 1100px (280px columns in
  the 1100–1199 band).
- **Magazine** grid `pb-12`; images site-wide `user-select:none` +
  `-webkit-user-drag:none` so selecting text no longer grabs images
  (commit cb45d6f).
- **Shop + nav + cart** (commit 40d3a13):
  - Listing cards: image zooms within its (static) frame on hover instead
    of the whole card scaling; Add-to-bag is a white shadow button.
  - Grid: fixed 224px cards from ≥576 (smaller 32px gap), bigger `<576`
    row gap (`gap-y-12`), `md:pb-20` bottom padding.
  - Product page: Back button centred over the left column on 768–1199.
  - Nav: `<1200` logged-in users get the account avatar to the right of the
    basket (copied from desktop).
  - Cart drawer: Checkout is now a pink shadow button (pink fill, black
    text/frame/shadow).
- **Home planet carousels** (commit ac04afc): Magazine/Shop panel carousels
  get centred pagination pips (clickable, active pip elongates in pink, in
  sync with the chevron nav).
- **SEO polish** (commit 385eda8): per-page Twitter cards (og: fallback),
  `lang="en-GB"`, canonicals on `/tv` `/lab` `/join-ralph`.

---

## 2026-07-17 — Events page: mobile expanded card polish

Frontend polish of the events "arm" info cards, all in
`components/events/MinglingCharacters.tsx` (plus one keyframe in
`app/globals.css`). No data/API changes.

### Mobile expanded card ("Show me more")
- **Card position** — expanded card now sits `100px` from the top
  (`MOBILE_EXPANDED_TOP`) and `48px` from the bottom, with a 12px inset
  on the sides.
- **Arm "holds" the card** — a colour-matched arm (`arm.src`) drops in
  from off-screen above the card, rotated 180° so the hand grips the
  card's top edge (~44px overlap). Renders in the portal at `z-[91]`
  (above the card's `z-90`). Enters via the new `event-arm-hold`
  keyframe (slide down from the top with a slight overshoot). Sized 2×.
- **Content order reversed on mobile** — `flex-col-reverse` so the poster
  image stacks first (top); copy + CTA below. Stays side-by-side row
  (copy left / poster right) on ≥576.
- **Panel padding** — `pt-[60px]` on mobile so content clears the arm's
  grip.

### Poster image
- **8px border radius + 6px solid white border.**
- **Right-aligned** (`justify-end`) on both desktop and mobile.
- Mobile side padding of 36px on the poster column so its inset from the
  panel edge totals 60px (36 + the panel's 24px `p-6`).

### Close button
- Repositioned: `top: -16` on both; horizontal `-16` on desktop (nudged
  outside the corner) / `16` on mobile (sits inside), following the
  active panel side (right when expanded/right-aligned, else left).

---

## 2026-06-05 (afternoon) — Cancellation state + DB permission fixes

### Cancellation state on /account
When a user cancels via the Stripe Customer Portal (cancel at period end),
/account now shows "Cancelled — access continues until 5 July 2026" instead
of "Next billing date". Required three fixes to land:

1. **New column + UI** — `subscription_cancel_at_period_end boolean` added
   to profiles. SessionProfile + session callback expose it. /account renders
   the correct copy based on the flag.
2. **Missing UPDATE grant** — the new column had INSERT+SELECT but no UPDATE
   for ralph_world. Column-level grants don't auto-apply to new columns.
   Fixed immediately; both the roles script and migration script updated.
3. **Stripe API 2026-05-27 (dahlia) changed the field** — newer Stripe API
   uses `cancel_at` (a Unix timestamp) instead of `cancel_at_period_end=true`
   when scheduling portal cancellations. Handler updated to detect either form.

### DB permission fixes (found during smoke testing)
- `stripe_events` was INSERT+SELECT only for ralph_world → the webhook handler
  could never flip processing_status from 'received' to 'processed'. Added UPDATE.
  4 existing events backfilled to 'processed'.
- Both fixes reflected in `scripts/db-roles-phase-1.sql`.

---

## 2026-06-05 — Phase 2 live acceptance: closed ✅

Stripe dashboard (Task 2.1) completed by Brook/Nicola. Env vars
(STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY, STRIPE_PRICE_ID,
STRIPE_WEBHOOK_SECRET) set in Railway → ralph-world. Railway redeployed.

### Phase 2 smoke test results (test mode)
- Stripe Checkout → paid tier on `/account` ✅
- Paid copy rendered correctly ("You have full access: magazine, TV, events, shop, and lab") ✅
- Customer Portal cancel flow ✅ (cancel at period end)
- Webhook pipeline end-to-end confirmed ✅

### Phase 2 fully closed
All 6 tasks complete and live in test mode:
- 2.1 Stripe dashboard ✅ (today)
- 2.2 Checkout session creation ✅
- 2.3 Webhook handler + 5 event processors ✅
- 2.4 Stripe address → Shopify sync ✅
- 2.5 Member portal subscription UI ✅
- 2.6 Shopify webhook handlers ✅

Phase 3 starts next.

---

## 2026-06-03 (afternoon-2) — Phase 1.3/1.4 acceptance closed + redirect bug fix

Resend DNS records landed overnight (Dany). Domain `send.ralph.world`
verified, email delivery clean (Apple Mail / me.com test inbox).
End-to-end email/password signup → verification email → sign-in
loop confirmed working in prod.

### Bug caught + fixed: localhost-redirect on verify-email
- `app/api/auth/verify-email/route.ts` built its `/login` redirect from
  `request.nextUrl.origin`. Behind Railway's reverse proxy that resolves
  to the INTERNAL container URL (`http://localhost:3000`), not the
  public Railway hostname. So clicking a verification email link
  consumed the token correctly (`users.email_verified` got set, token
  row deleted) — but then 302'd to `http://localhost:3000/login?verify=ok`,
  which the user's browser refused to connect to. From the user's PoV
  the flow appeared broken; from the DB's PoV it had succeeded.
- Fix: read the redirect base from `NEXT_PUBLIC_APP_URL` / `AUTH_URL`,
  fall back to `http://localhost:3000` for local dev. Matches the
  pattern `/api/account/upgrade` already used. Other routes that read
  `request.url` only for search params (cart, broadcaster) are fine —
  only origin-based redirect construction was affected.
- Commit `9a343f1`.

### Phase 1.3 + 1.4 acceptance gates: closed
- Resend domain verified, transactional email delivered
- Signup → verification token issued → email delivered with verify link
- Verify route consumed token + set email_verified
- Credentials provider allows sign-in for verified users
- /account renders for credentials-authenticated users

The Playwright E2E (`e2e/credentials-signup.spec.ts`) is still
runnable; can fire against the live Railway URL when a DB DSN is in
the environment. Manual smoke covers the same surface end-to-end.

---

## 2026-06-03 — Phase 2 build (mock-driven): Stripe subscriptions

Five of six Phase 2 SOW tasks shipped to `main` in a single afternoon,
mock-driven. Live acceptance waits on the one task that's external —
Brook creating the Stripe account + product (Task 2.1).

### Shipped
- **2.2 Stripe Checkout session creation** — `lib/stripe/checkout.ts`
  exports a pure `buildSubscriptionCheckoutParams` (testable) and
  `createSubscriptionCheckout` (SDK-wrapping). Mode=subscription,
  GB-only shipping, allow_promotion_codes=false, user_id metadata on
  both session + subscription_data for webhook mapping. POST
  `/api/checkout/subscribe` route returns `{ ok, url }`. 13 tests.
- **2.3 Stripe webhook handler + 5 event processors** — `lib/stripe/
  verifySignature.ts` is a hand-rolled HMAC-SHA256 verifier matching
  Stripe's `t=…,v1=…` format (parallels `verifyResendSignature.ts`).
  `lib/stripe/webhook-handlers.ts` has one handler per event:
  checkout.session.completed (tier=paid, write customer/sub ids +
  shipping_address_cached), customer.subscription.updated (mirror
  status + period_end, handling Stripe API 2025-04-30+ field move),
  customer.subscription.deleted (tier=free), invoice.payment_failed
  (status=past_due), invoice.paid (refresh period_end, recover from
  past_due). User lookup: metadata.user_id first, fallback to
  profiles.stripe_customer_id. `/api/webhooks/stripe` route: verify
  → INSERT stripe_events (23505 → 200 deduped) → dispatch → UPDATE
  processing_status to 'processed'/'failed'. 23 tests.
- **2.4 Stripe shipping address → Shopify customer sync** — extends
  `lib/shopify/customer.ts` with `mapStripeAddressToShopify` (pure,
  returns null on missing required fields) + `updateCustomerAddress`
  (POSTs to /customers/{id}/addresses.json with default: true,
  atomic create + mark-default). Wired into the 2.3 checkout.session.completed
  handler via the onShippingAddress hook. Best-effort — Shopify
  outage doesn't break webhook acknowledgment. 7 new tests.
- **2.5 Member portal subscription UI** — `/account` now uses real
  Stripe flows. Server actions in `app/account/actions.ts`
  (startSubscriptionCheckout + openBillingPortal) replace the legacy
  Shopify/mailto buttons. Subscription panel shows formatted next-billing-date
  + a "payment failed" badge for past_due state. `/api/account/portal`
  creates Stripe Customer Portal sessions. `/api/account/upgrade`
  refactored to use Stripe (URL preserved so SubscribeModal still
  works). `lib/stripe/portal.ts` + 5 tests. Session shape extended
  with stripeCustomerId, stripeSubscriptionId,
  subscriptionCurrentPeriodEnd.
- **2.6 Shopify webhook handler** — `lib/shopify/verifyHmac.ts`
  (pure HMAC verifier, extracted from inline). `lib/shopify/webhook-handlers.ts`
  with two new topics: customers/update (mirror default_address →
  profiles.shipping_address_cached via shopify_links lookup) and
  fulfillments/create (flip magazine_shipments.status='fulfilled',
  idempotent on shopify_order_id; dormant until Phase 3 populates
  the table). Legacy orders/paid + subscriptions/* topics still
  fire on the same route. 14 new tests.

### Refactor caught along the way
- Five consumer sites were gating paid access via legacy
  `subscriptionStatus === 'paid'` (Shopify Subscriptions vocabulary).
  Phase 2 Stripe subscribers have `subscriptionStatus='active'` — so
  those gates would have failed for new paying users. Migrated all five
  (Nav badge, LabGrid lock overlay, ArticleOverlay paid-access gate,
  /api/broadcaster/vod-url, /api/broadcaster/assets) to use `tier ===
  'paid'` which works for both legacy + Stripe subscribers. AuthContext
  now also exposes a derived `tier` for client-side consumers.
  Widened SessionProfile.subscriptionStatus from `null|'free'|'paid'`
  to `string|null` so Stripe values typecheck.
- tierFromSession (lib/entitlements.ts) updated to read profile.tier
  first, fall back to subscriptionStatus. The forward-compat note from
  Phase 1 becomes reality.

### Pending
- **Task 2.1** — Brook's Stripe dashboard work: create account, set up
  £3/mo product + price (test + live), enable Customer Portal, register
  webhook endpoint. ~15-30 min. After this, set STRIPE_PUBLISHABLE_KEY /
  STRIPE_SECRET_KEY / STRIPE_PRICE_ID / STRIPE_WEBHOOK_SECRET in Railway
  → ralph-world. Then run the Stripe CLI for local webhook testing:
  `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.
- Phase 2 exit criteria (per SOW): end-to-end paid subscription in
  test mode (subscribe → see paid tier → cancel → see free tier) +
  address roundtrip verification (subscribe → Shopify customer has
  address → edit in Shopify → see updated in /account).

### Other parked items unchanged
- Resend domain verification waiting on Dany's DNS records (DNS
  records were still empty at 13:00 BST)
- Google OAuth consent screen branding propagation (Brook initiated
  verification; cosmetic, doesn't block)

165 tests at start of session → 191 at end. Lint 0 errors, next build
clean. Five commits: `c68b8f8` (Phase 2 prep), `17e197d` (2.2 + 2.3),
`a71d615` (2.4), `bd0ac6e` (2.6), `c61dec0` (2.5).

---

## 2026-06-02 — Phase 1 live apply: schema delta + role separation in prod

Phase 1 architecture committed across the 2026-06-01 work is now live on
the Railway Postgres backing ralph.world. Three scripts applied in order
against the prod DB (low-stakes — only 3 users: Brook, Chris, Josh):

1. **`scripts/apply-phase-1-schema.sql`** — hand-crafted IF-NOT-EXISTS
   mirror of `drizzle-kit push`. Added 8 new tables (`email_subscriptions`,
   `consent_log`, `audit_log`, `shopify_links`, `stripe_events`,
   `email_events`, `magazine_issues`, `magazine_shipments`), 8 new columns
   on `profiles`, `users.password_hash`, flipped `articles.access_tier` +
   `lab_items.access_tier` defaults to `'everyone'`, and the partial unique
   index on `email_events.idempotency_key`. Wrapped in `BEGIN/COMMIT` with
   three sanity DO-blocks; all three NOTICEs green.
2. **`scripts/migrate-phase-1-access-tier.sql`** — 6 articles renamed
   `free→everyone`, 7 lab_items renamed `free→everyone`, 3 profiles
   backfilled with `tier` from `subscription_status`. No legacy values
   left.
3. **`scripts/db-roles-phase-1.sql`** — created `ralph_cms` + `ralph_world`
   roles, applied all grants. Both sanity DO-blocks confirmed:
   `ralph_world` cannot UPDATE `profiles.role`, and cannot UPDATE/DELETE
   any of the 4 append-only tables (`audit_log`, `consent_log`,
   `webhook_log`, `stripe_events`).

Then DSN cutover on both Railway services:
- **ralph-world** `DATABASE_URL` swapped to `ralph_world` role. Verified:
  `/api/health` returns `{status: 'ok', db: 'connected'}`; Google OAuth
  signin completes; `/account` renders the new Subscription / Your events
  / Shipping address / Mailing preferences sections; tier reads correctly
  as `free` (per backfill).
- **ralph-cms** `DATABASE_URL` swapped to `ralph_cms` role. Verified:
  article list loads (6 articles); edit-save round-trip works end-to-end
  through the new role.

### Gotcha caught + fixed during apply

The grants script uses psql's `:'name'` auto-quoting form, but my original
runbook instructed `-v X="'$VAR'"` with extra outer single quotes — that
set the passwords to `'<base64>'` (literal quotes included). Re-ran with
`-v X="$VAR"` and the passwords came through clean. Runbook
(`docs/db-role-separation.md`) updated with an **IMPORTANT** callout +
the proper URL-encoding pattern for the Railway DSN (`openssl rand
-base64` produces `/` and `+` which need encoding).

### Decisions logged
- Decided to apply against prod now (vs waiting for staging DB) because
  pre-Phase-4 the DB has only 3 users — rollback is "drop new tables, 3
  users re-signup." After Substack import we'd be touching thousands of
  rows with GDPR-relevant consent records.

### Out-of-scope bug surfaced (tracked separately)
- Google OAuth consent screen on ralph-world says **"Sign in to
  CareBears"** — `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` in Railway are
  pointed at a stale "CareBears" Google Cloud project. Signin still
  completes because the redirect URIs are configured. Spawned as a
  separate task to either rebrand the project or migrate credentials.
  Likely same issue on ralph-cms.

### Phase 1 status: complete
All 9 tasks shipped and live-verified. Phase 2 (Stripe subscriptions)
unblocked.

---

## 2026-06-01 — Ralph World 2.0 build — Phase 1 underway

Builds against the locked architecture doc at
`~/ralph-cms/docs/ralph-world-2-accounts-architecture.md` (v7,
2026-05-12). SOW at `~/ralph-cms/docs/sow-ralph-world-2.md`.

### Phase 1 tasks shipped
- **1.0 Test harness** — Vitest (unit/integration, jsdom, Testing Library, jest-dom) + Playwright (E2E). `.mts` vitest config to dodge ESM/CJS clash. Separate `tsconfig.test.json` keeps test types out of the Next build. npm scripts: `test`, `test:watch`, `test:e2e`. Smoke test passing.
- **1.5 Entitlement function** — `lib/entitlements.ts` (pure: `canAccess`, `tvPreviewSeconds`, `tierFromSession`, types per arch doc §8). `lib/entitlements-server.ts` (server bridge: `currentTier`, `canCurrentUserAccess`, `currentTvPreviewSeconds`, guarded by `import 'server-only'`). 27 unit tests covering the full 9-way access matrix + all guest representations + tunable preview window + tier-from-session integration.
- **1.1 Schema migration** — `profiles` extended with 8 new columns (tier, stripe_customer_id, stripe_subscription_id, subscription_current_period_end, shipping_address_cached jsonb, marketing_opt_in + at + source). 8 new tables: email_subscriptions, consent_log, audit_log, shopify_links, stripe_events, email_events, magazine_issues, magazine_shipments. Article + lab access_tier defaults flipped `'free'` → `'everyone'` (launch tactic). Deprecated profile columns kept until Phase 4. Data-migration SQL at `scripts/migrate-phase-1-access-tier.sql` (idempotent; access_tier rename + tier backfill from subscription_status). npm scripts: `db:push`, `db:generate`, `db:studio`. Acceptance (`drizzle-kit push` against test DB) blocks on test DB provisioning.
- **1.8 Audit + consent helpers + signup wiring** — `lib/audit.ts` (`logAction`) and `lib/consent.ts` (`logConsent`, `logSignupConsents`, `POLICY_VERSION`). Auth.js `createUser` event now sets `tier='free'` (alongside legacy `subscription_status='free'`) and emits 2 consent_log rows (terms + privacy, granted=true, source='signup_form'). Both helpers are best-effort — failures are logged + swallowed so audit lag never breaks user-facing flows. Vitest config now aliases `server-only` to a no-op stub and `@` to the project root so server-coupled modules can be unit-tested. **15 new tests** covering insert payloads, default handling, null actorId/userId (post-erasure), withdrawn consent, substack_migration source, signup-helper writes 2 rows, and DB-failure isolation. DB-grant acceptance (append-only enforcement) blocks on Task 1.2.
- **1.4 Resend integration + transactional send service** — `lib/email/send.ts` exports `sendTemplate({ userId, to, templateId, props })` and `buildIdempotencyKey()`. Idempotent on `(userId, templateId, sha256(props))` via a `send_attempted` row in `email_events` carrying the key + a Postgres partial unique index on `idempotency_key`. Catches the 23505 unique-violation, returns `{ skipped: true }`, no Resend call. Re-sends with rotated tokens hash differently and go through. First template: `components/emails/EmailVerification.tsx` (React Email). Resend client cached per-process with `_resetResendClient()` test seam. Webhook intake at `app/api/webhooks/resend/route.ts` — Svix HMAC verifier (`lib/email/verifyResendSignature.ts`) with 5-min replay window, multi-signature header support, and injectable `now()` for deterministic tests. Schema delta: `email_events.idempotency_key` (text, partial unique index where not null). New deps: `resend@^6`, `@react-email/components`, `react-email`. New docs: `docs/email-templates.md` (registry contract). **21 new tests** (10 signature verifier + 11 send-service). Acceptance (live Resend test send + webhook delivery against `RESEND_WEBHOOK_SECRET`) blocks on Resend key + verified ralph.world domain.
- **1.3 Email/password auth (Credentials provider + verification flow)** — Auth.js Credentials provider in `lib/auth.ts`. New helpers: `lib/auth/passwords.ts` (bcryptjs cost 12, min length 10, 256-char DoS cap, swappable to argon2id later), `lib/auth/verification-tokens.ts` (32-byte hex tokens in the existing `verification_tokens` table, 24h TTL, atomic consume + delete, expired-row purge), `lib/auth/signup.ts` (validation → existence check → create users + profiles → consent rows → issue token → sendTemplate). Routes: `POST /api/auth/signup` (enumeration-safe response shape — same "check your inbox" for fresh signups and the already-verified branch), `GET /api/auth/verify-email` (consume token, redirect to `/login?verify=ok` or `/login?verify=error&reason=...`). Credentials provider throws `EmailNotVerified` for unverified users so the login page can offer a resend flow. Schema delta: `users.password_hash` (text, nullable). New dep: `bcryptjs` + `@types/bcryptjs`. **26 new tests** (9 passwords + 9 verification-tokens + 8 signup). Playwright E2E acceptance (full signup → verify → signin flow) blocks on Resend key + test DB.
- **1.7 Member portal scaffold (view-only)** — `/account` now surfaces the RW2.0 `profiles.tier` (with legacy `subscription_status` fallback during the Phase 1 → Phase 4 cutover window). Three new view-only sections per arch doc §7: **Your events** (RSVPs placeholder — Phase 2 fills it), **Shipping address** (mirrors Shopify default_address once a purchase happens — `formatShippingAddress` helper handles the common shape and falls back to JSON), **Mailing preferences** (read-only badge showing `marketing_opt_in`; toggle lands with Mailchimp sync in Phase 4). Session callback in `lib/auth.ts` now hydrates the new profile fields (`tier`, `marketingOptIn`, `shippingAddressCached`) so the page doesn't need a second DB hit. No external deps. Acceptance E2E (sign in → land on /account → assert tier displayed) blocks on test DB.
- **1.2 DB role separation — SQL + runbook drafted** — `scripts/db-roles-phase-1.sql` (idempotent) creates `ralph_cms` (full r/w) and `ralph_world` (column-level UPDATE on `profiles` excluding `role`; INSERT-only on `audit_log` / `consent_log` / `stripe_events`; SELECT-only on CMS-owned content) per arch doc §13. Includes default-privileges so future tables inherit sensible grants. Two sanity DO-blocks `RAISE EXCEPTION` if the grants drift (e.g. `ralph_world` has UPDATE on `profiles.role`) so a botched apply rolls back rather than silently shipping. Runbook at `docs/db-role-separation.md` covers role creation, Railway DSN swap, in-DB verification queries, and rollback. Apply blocks on Railway provisioning + coordinating the cutover with Josh — once applied, audit / consent tamper-evidence is enforced at the DB layer, not just at the app layer.
- **1.6 Shopify customer auto-create (async job)** — `lib/shopify/customer.ts` exports `findOrCreateCustomer({ userId, email, name? })`. Algorithm per arch doc §11: check `shopify_links` for an existing row → if not, search Shopify by email → link with `auto_email_match_at_signup` if found, else `POST customers.json` and link with `auto_signup_create`. Every link emits a `shopify_link_created` audit row. Wired into Auth.js `createUser` (OAuth path) AND the Credentials signup (`lib/auth/signup.ts`) via dynamic-import fire-and-forget — signup MUST not fail because Shopify is unreachable. `lib/shopify/admin-client.ts` is the REST 2024-01 wrapper: X-Shopify-Access-Token auth, exponential backoff on 5xx / 429 / network errors (3 retries), immediate throw on 4xx, injectable `fetchImpl` for tests. Idempotent on userId (short-circuit) and on shopify_customer_id (23505 swallowed). New env: `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_ADMIN_ACCESS_TOKEN`, optional `SHOPIFY_ADMIN_API_VERSION`. **19 new tests** (10 admin-client incl. retry / 4xx-no-retry / exhaustion / header shape; 9 customer incl. already-linked / email-match / create / split-name / 23505-race / 5xx retry / 4xx-no-retry). Live acceptance (real Shopify dev-store customer create) blocks on a Shopify Admin API token.

### Decisions logged
- Lint gate: React-hooks rules downgraded `error` → `warn` in `eslint.config.mjs` (Josh). Existing flags are intentional SSR/hydration-sync patterns; fixable candidates listed in `docs/lint-followups.md`.
- Phase 4 §4.2 Substack migration: no user notification needed (Nicola). Soft opt-in transfer covered.

### Pending
- Phase 1 remaining: nothing — see 2026-06-02 entry for live apply outcome.
- External provisioning: test DB, Resend key + verified ralph.world domain, Shopify Admin API token, Railway env vars per SOW pre-flight.

---

## 2026-05-16 — Events arms interaction + nav stability + planet exits

**Session goal:** Wire the Events page arms feature (click to reveal
event info panels with bunching behaviour), stabilise the nav fix/unfix
toggling on short pages, and finish the homepage planet exit animation
on page transitions. See [docs/session-2026-05-16-events-page.md](docs/session-2026-05-16-events-page.md).

### Events page — MinglingCharacters
- **Click-to-reveal arm interaction.** Each active event is represented by a coloured arm (`blue_arm.svg`, `green_arm.svg`, `orange_arm.svg`, `pink_arm.svg`). Clicking an arm:
  - Bunches neighbouring arms toward the clicked one (left-side arms bunch right, right-side arms bunch left)
  - Reveals a 388×276 event info panel coloured by the event's `accentColour` (falls back to ralph-green)
  - Panel spin-in: starts `scale(0) rotate(±100deg)`, lands at `scale(1) rotate(±slant)` where slant is a small random angle. Transform origin = bottom corner adjacent to the hand
  - Wave animation on idle arms pauses while any arm is active
- **Data integration.** `MinglingCharacters` now receives the full `events` array (slug, title, descriptionShort, eventDate, locationName, accentColour) instead of just `eventCount`.
- **Outline on hover.** 4px black hard-edge outline implemented via stacked `drop-shadow` filters.
- **Overflow.** `EventsClient` section dropped `overflow-x-hidden` to let panels overflow the container; arms container uses `overflow-x: visible` + `overflow-y: clip` to hide arm bases.

### Nav stability
- **Hysteresis fix** in `components/layout/Nav.tsx` — nav now fixes at scrollY 98px (down) and only unfixes at 70px (up). The 28px dead zone stops the rapid fix/unfix toggle that happened on short pages near the boundary.
- **Stepped blur header.** Replaced the single backdrop blur with 11 horizontal 7px strips (12px blur at top → ~0 at bottom, opacity 0.5 → ~0). Sits at `-z-10` so it doesn't block header buttons.
- Nav padding-top trimmed 24px → 16px to match header button distance.

### Page transitions — homepage planets
- Replaced the custom `PageTransitionContext.isExiting` flag with Framer Motion's `usePresence()` hook in `PlanetSection`. When `!isPresent`, the planet slides 100px toward its nearest screen edge and fades; the colour panel fades quickly (0.15s) so it doesn't briefly enlarge during exit.
- Exit direction map (`PLANET_EXIT_DIRECTIONS` in `lib/animation/page-transitions.ts`): TV / events / lab → right; magazine / shop → left.
- `app/template.tsx` exit timing raised to 0.35s so child planet animations get to complete; easing now uses cubic-bezier arrays for TS-compatible `Variants` typing.

---

## 2026-05-13 — Header & nav redesign + Events arms scaffold

**Session goal:** Reskin the utility-bar header (rounded buttons,
scroll-aware logo + Subscribe pill, transparent background → 50%
black when nav fixes), introduce the MinglingCharacters arm scaffold
on Events, and rename `/play` → `/work-with-us`. See
[docs/session-2026-05-13-header-nav-redesign.md](docs/session-2026-05-13-header-nav-redesign.md).

### Header utility bar
- Removed the pink bottom border + solid black background. Bar is transparent by default and animates to `rgba(0,0,0,0.5)` when the main nav fixes itself.
- All header buttons now: 44px tall, 22px radius, 2px white border, Gooper Trial 700/14px, transparent background → `bg-ralph-pink` on hover/active.
- Layout change: "Subscribe to Ralph" + "Log in" now left-side; "Work with us" + Theme + Language/avatar right-side. 24px gap throughout.
- **Scroll-aware logo + Subscribe.** Past 24px scroll the circular logo scales 0→1 with an ease-out-back bounce, and the Subscribe button margin animates 0→68px to make room.

### Main nav
- Logo: 98px height, 24px from top. Items: 44px height row, centred, 32px bottom padding.
- **Fixed-nav behaviour.** Past ~122px scroll (refined to 98px the following session), the nav row fixes at `top: 16px` (aligned with header buttons). Item gap collapses 70px → 24px, a 44px spacer prevents content jump, z-index bumps to 60 (above the header bar).

### Events page — arms scaffold
- First pass of `MinglingCharacters`: arms cycle through 4 colours, positioned 10–90% across the container, 500–550px tall (deterministic per index), sticking up 50px below the container bottom. Component accepts an `eventCount` prop (replaced by full `events` array in the 2026-05-16 session).
- Starfield enhancement: horizontal star movement on `/events` (faster, single direction) — detected via `usePathname()`.

### Routes
- `app/play/` renamed → `app/work-with-us/`. Nav and the "Work with us" link updated.

### Theme toggle
- Swatch enlarged 28×28 → 44×44 circular (border-radius 50%), 2px white border, Gooper Trial 700/14px label.

---

## 2026-05-10 — Article overlay redesign + Join Ralph + Work With Us parallax

**Session goal:** Rebuild the article overlay against Tim's design,
add the `/join-ralph` carousel page, and build the
parallax-planet "Expertise" + "What's Next" section on the Work With
Us (then `/play`) page. See [docs/session-2026-05-10.md](docs/session-2026-05-10.md).

### Article overlay rebuild (`components/magazine/ArticleOverlay.tsx`)
- Full-screen container with the article's lead image repeating as a 70px-padded outer frame; theme-coloured (CMS) inner panel with 110px padding; 1024px max content width.
- Close button: 48×48 square, 1px black border, transparent, positioned 86px from top/right.
- Typography (Gooper Trial for titles, intro, subtitle; Roboto 500 15px for body), 420×2px black dividers between title/categories and bylines/share buttons.
- Share buttons: 38px tall, `#EBEBEB` fill, 2px black border + 4px offset shadow, Gooper 600 16px (Facebook / X / Link).
- Categories: 34px tall black pills, white uppercase text.
- **Direct-URL fix.** Created `app/magazine/[slug]/page.tsx` that redirects to `/magazine?read=[slug]` so visiting an article URL directly or refreshing no longer 404s.

### Magazine category tabs
- Selected tab now uses `underline_magazine.svg` (same as the nav active underline), text stays black (not orange), underline scaled to 80% (114×8px).

### Join Ralph (`/join-ralph`)
- "Get started" / "Subscribe to Ralph" button now links to `/join-ralph` instead of opening the SubscribeModal. Header button gets pink background when on the route.
- 4-slide carousel — slide 1 is 2-column, slides 2–4 single-column centred — with animated left/right slide transitions, Back/Next shadow buttons, and progress dots.
- Planet decoration uses the new `planet_background_creative.svg` / `planet_foreground_creative.svg` assets.

### Work With Us parallax (`components/play/`)
- `ExpertisePlanet` (planet 1) + `WhatsNextPlanet` (planet 2) parallax against scroll: planet 2 starts -200px and moves +500px; planet 1 starts +200px and moves -300px so they cross. Shadow follows planet 1.
- `ParallaxPlanets.tsx` wraps both with `useSpring` (stiffness 100, damping 30) for smooth interpolation; planet SVGs converted to PNGs to keep transforms GPU-cheap. `willChange: transform` on all animated elements.
- ExpertisePlanet bullets alternate left/right alignment with randomly-selected & rotated star markers (`bullet_star_01/02/03.svg`).
- "Play with Ralph" nav link gets `underline_creative.svg` on `/play` (now `/work-with-us`); text stays white, not pink.
- Hero on the page uses `SectionIntro` with `text_play_with_ralph.svg`.

---

## 2026-05 (mid-cycle) — Nav + dropdown redesign + layered planet pattern

**Session goal:** Re-skin the utility-bar header, extract the
"layered planet decoration" pattern from Magazine and apply it across
Events / Lab / TV / Shop, and introduce a single `PinkDropdown` shell
behind both the Theme and Language pickers. Shipped in commit
`c1c0814`. See [docs/nav-and-dropdown-redesign.md](docs/nav-and-dropdown-redesign.md).

### Header / utility bar reskin
- PNG logo replaced with inlined `ralph_logo_circle.svg` so the face paths can pick up `currentColor` (hover turns ralph-pink).
- Consistent `text-chrome` utility (Roboto 700/13px) across the Play with Ralph link, Log in link, Theme trigger, and Get Started CTA.
- Get Started: transparent fill, 2px white border, 8px radius, hover → `bg-ralph-pink`.
- Active nav items get a hand-drawn underline SVG behind the label (per-section colour: TV purple, Magazine orange, Events teal, Lab yellow, Shop teal). Mobile nav keeps the old solid bar.

### `PinkDropdown` shell (`components/layout/PinkDropdown.tsx`)
- New shared shell that gives both the Theme and Language dropdowns the same chrome — pink wrapper with 19px paddingRight/Bottom for the offset, white card with `3px solid #EA128B` border that hides into the pink offset, 45° angled corners via `clip-path`, pointing notch that lands over a configurable trigger spot via the `right` prop.
- Three exported framer-motion variant objects to wire item cascades: `panelVariants` (spring pop-in 420/22, rotate -2°, origin top-right), `stackVariants` (staggerChildren 0.06, delayChildren 0.1), `panelItemVariants` (fade + y -8).
- Both Theme (`ThemeToggle`) and Language (`LanguageModal`) refactored to plug into it — change one shell, both panels update.

### Layered planet pattern across section pages
- The Magazine page's 260px planet decoration block was previously bespoke; extracted into a repeatable two-layer `<section>`:
  - Absolute background layer: planet bg + fg SVG layers (270px tall) + white div filling everything below
  - Relative content layer with `paddingTop: 200` and optional negative-margin overflow on its first child
- Applied to Magazine, Events, Lab, TV, and Shop. Planet SVGs use `preserveAspectRatio="none"` so cover-sized backgrounds stretch to any wrapper width.
- New planet assets in `public/imgs/`: `planet_background_*.svg` + `planet_foreground_*.svg` for `events`, `lab`, `tv`, plus `creative` (used by `/join-ralph` and `/work-with-us`). Shop reuses `_tv` planets as a placeholder.
- Events content (CrowdBackground / EventCreature / EventFlyout) intentionally cleared below the planet for rebuild — files preserved on disk for reuse. The arm-based MinglingCharacters concept replaces it in the 2026-05-13/16 sessions.

### Decisions made
- **One shell, two pickers.** A single `PinkDropdown` makes the offset shadow, notch, and pop-in identical across Theme + Language and means future polish lands in one file.
- **Unified planet sections.** The previous "fixed-height decoration on top of a separate white panel" approach made it impossible to overflow content up over the planet without margin hacks. The new pattern uses `paddingTop` on the content layer as the single vertical knob.
- **Shop planet placeholder retained.** Reusing `_tv` planet assets is intentionally visible until proper Shop planet assets ship.

---

## 2026-05 (mid-cycle) — Page transitions (Frozen Router)

**Session goal:** Wire smooth enter/exit animations between routes in
the Next.js App Router. See [docs/page-transitions.md](docs/page-transitions.md).

### Added
- `components/layout/PageTransitionWrapper.tsx` — orchestrates page transitions with `AnimatePresence mode="wait"` keyed on pathname. Uses a **FrozenRouter** internal component that captures `LayoutRouterContext` at mount, so when AnimatePresence detects the pathname change, the exiting subtree renders with its frozen context (i.e. the old page) while the new content mounts behind it. Scrolls to top on `onExitComplete` (`behavior: 'instant'` so it doesn't fight the animation).
- `useTransitionState()` hook (exported from the same file) — any child can read `isExiting` to drive its own exit animations.
- `lib/animation/page-transitions.ts` — exit timing variants and a `PLANET_EXIT_DIRECTIONS` map used by `PlanetSection` to slide each homepage planet toward its nearest screen edge on exit.
- Section pages got sequenced entry variants (`sectionContainerVariants`, `sectionIntroVariants`, `sectionBgVariants`, `sectionContentVariants`) so intro → background/planet → content fades in 0.0s / 0.3s / 0.5s.

### Decisions made
- **PageTransitionWrapper lives in `app/layout.tsx`, not `template.tsx`.** Template is recreated on every navigation, which would destroy AnimatePresence before it could run the exit. Layout persists.
- **`mode="wait"`** so old content fully exits before new content mounts. Avoids the cross-fade flash that "popLayout" would introduce.
- **Quick panel fade.** Homepage `PlanetSection`'s coloured panel fades over 0.15s separately from the planet's 0.3s slide, so the big coloured square doesn't briefly become visible mid-exit.

---

## 2026-05 (mid-cycle) — Homepage parallax overhaul + brand colour update

**Session goal:** Reimagine the homepage as a multi-layer parallax
space scene, ship the typography system, refresh the brand palette,
introduce the reusable `Button` component, and redesign the footer.
Branch: `feat/home-parallax`. See [docs/homepage-parallax-changes.md](docs/homepage-parallax-changes.md).

### Parallax layer system
- **`components/layout/Starfield.tsx`** rewritten: 350 mixed particles across 3 depth bands (far/mid/near, with the near band rendered as sparkle crosses), subtle pink/blue/purple/warm tints, sine-wave drift so the field feels alive even without scroll, max 2 shooting stars on a ~16s cadence. Hidden on mobile, only renders on `cosy-dynamics`. Initialises `scrollY` from `window.scrollY` to prevent the first-interaction jump.
- **`components/layout/MidgroundLayer.tsx`** — 3 illustrated items (moon, planet, satellite) + a flying spaceship that loops right-to-left on 18s. All scroll updates rAF-batched, transforms only (no `top` manipulation).
- **`components/layout/ForegroundLayer.tsx`** — 3 illustrated items (alien rocket, saucer, spaceship) scrolling at 1.3–1.4× content speed.
- Z-stack: Starfield z-0 → Midground z-[1] → page content z-10 → Foreground z-20.

### Planet sections (`components/home/PlanetSection/`)
- Complete interaction rewrite. Sections now have three reveal states:
  1. **Scroll peek** — when the section center enters the middle 90% of the viewport, the panel peeks 20px from behind the planet via animated `clip-path: inset()`
  2. **Hover/tap to open** — sets `isActive`, panel slides out fully (spring 200/20/0.8). Planet `pointer-events` disabled while open so the panel buttons are clickable.
  3. **Auto-close** — mouse/scroll observer closes the panel when the cursor leaves the 90% viewport bounds or the user scrolls away.
- Panel: fixed 276px height, two columns of 340px each, 20px gap; column order reverses for planet-on-left sections. Staggered content reveal (col 1 +150ms, col 2 +300ms).
- Title/subtitle block sits to the side of each planet (toward page center), parallaxes at 30% of the planet's shift when the panel opens. Per-section title images: `title_<section>.png` (and `title_<section>_secondary.png` inside the panel).
- Added a Ralph TV section (brand purple `#7B3FE4`) as the first planet. Order: TV (right) → Magazine (left) → Events (right) → Shop (left) → Lab (right). Vertical gap between sections reduced (`py-4 md:py-6`).

### Brand colours updated
| Token | Old | New |
|---|---|---|
| `--color-ralph-pink` | `#FF2098` | `#EA128B` |
| `--color-ralph-blue` (was Teal) | `#00C4B4` | `#5FBCBF` |
| `--color-ralph-yellow` | `#FFE566` | `#FBC000` |
| `--color-ralph-green` | `#4CAF50` | `#44B758` |
| `--color-ralph-orange` | `#FF6B35` | `#EE6626` |
| `--color-ralph-purple` | `#7B2FBE` | `#7B3FE4` |

Panel text colour rule: purple panel = white text + white buttons; all other panels = black text + black buttons.

### Typography system
- **Roboto** (Google Fonts, 400/600/700/800) loaded via `next/font/google`.
- **Gooper Trial SemiBold** loaded via `@font-face` from `public/fonts/Gooper7-SemiBold.woff{,2}`.
- Body default switched from Arial → Roboto.
- New text utilities defined as `@utility` in `globals.css`: `text-body`, `text-body-sm`, `text-body-bold`, `text-chrome`, `text-tag`, `text-intro`, `text-btn`. See [docs/homepage-parallax-changes.md](docs/homepage-parallax-changes.md) for the size/line-height/weight table.

### `Button` component (`components/ui/Button.tsx`)
- Reusable 43px-tall button with separate shadow element offset 4px down+right. Hover shifts the button 2px toward the shadow; click flushes it. Accepts either `href` (Next.js Link) or `onClick` (button).

### Page nav (`components/layout/PageNav.tsx`)
- New reusable in-page nav strip: wordmark logo 98px tall, items in Gooper Trial 22px with 70px gaps. Transparent background so the starfield shows through. Sits 16px below the header, 50px above page content.

### Hero + Footer
- Hero heading replaced with custom image (`text_welcome_to_our_world.png`), `min-h-[85vh]` constraint dropped.
- Footer planet section: `footer_planet.png` centred, wordmark + "Entertainment People" overlay justified to the bottom of the page with 180px top padding.
- Footer bar: 103px tall, 4px pink top border, Globe animation bottom-left, "Contact us" + 3 social icon buttons (TikTok / Instagram / YouTube) right-aligned with 32px gap. Icon hover → pink circle with black icon.
- `components/layout/Globe.tsx` ported from previous codebase: 120px Globe cycling through London/America/Tokyo/Mumbai with an 8-frame spin between holds, all frames pre-rendered as hidden images for smooth swaps.

---

## 2026-05 (mid-cycle) — Magazine page redesign

**Session goal:** Apply Tim's Magazine designs — decorative planet
section, redesigned Cover Story, dashed-separator category tabs, 6-up
article grid with explode-on-hover. Branch: `feat/page-transitions`.
See [docs/magazine-page-redesign.md](docs/magazine-page-redesign.md).

### Page structure (top → bottom)
| Section | Component | Notes |
|---|---|---|
| Intro | `SectionIntro` | `text_fun_glossy_mag.svg`, 575px width |
| Planet decoration | inline in `MagazineClient` | Two-layer SVG bg/fg + "Cover Story" title baked in (later extracted into the cross-page planet pattern) |
| Cover story | `CoverStory.tsx` | 1040px max, 45/55 col split, diagonal orange ribbon |
| Category tabs | `CategoryTabs.tsx` | 502px max, dashed separators, 25% width per tab, no gap |
| Article grid | `ArticleGrid.tsx` | 3×2 grid, 1px black gaps, explode-on-hover |

### Cover story
- 45/55 column split, 32px gap, 1088px container (1040 + 48 padding).
- Image aspect 1.629, 12px radius, with a CSS-rotated `bg-ralph-orange` diagonal ribbon at the top-left corner.
- Typography: Roboto 800/12 for category tags, Gooper Trial 600/18 for tagline + title, Roboto 600/14 for body.
- Button: reusable `Button` (logged-in → "Read now", guest → "Sign up to read").

### Category tabs
- Dashed separators top + bottom (`dashed_separator_top.svg`, `dashed_separator_bottom.svg`), Gooper Trial 18px, black default → `ralph-orange` active with a 2px underline. Selection updates the URL via `window.history.pushState` (no server fetch).

### Article grid
- 3×2 grid, 1168px max, 1px black border with 1px black gap (the gap-as-divider trick).
- **Explode hover effect** — on hover each card pushes outward from the grid center by 16px and scales 1.04x. Hover overlay: yellow dashed inset frame, gradient bottom overlay, category tags in pink, title white, intro 70% white.
- 6 placeholder articles render when the DB has no published rows.

### Decisions made
- Mounted the Cover Story title *inside* the planet decoration section (not floating above the next white section) to eliminate gaps between decoration and content. This became the seed for the cross-page layered planet pattern.
- `Button` updated with `width: fit-content` so its shadow tracks the actual button width.
## 2026-04-24 — Design pass, CMS expansion, pre-handoff hardening

Large session ahead of the frontend-polish handoff. Added two new
homepage structures, rebuilt Play with Ralph, rolled Tier A themes
across the whole site, fixed a set of caches that were freezing TV
data, and closed a batch of stability + security gaps surfaced by a
pre-handoff audit.

### Homepage
- **Ralph TV planet** added in the top-spot with Broadcaster
  schedule feeding the rollout (`ON NOW` / `UP NEXT` items). New
  `upper-left` planet position. Pink accent (`#FF2098`).
- **Black copy on all planet slideouts** — unified per design. CTA
  pill switched to white-bg/black-text everywhere.
- **Magazine grid hover explode** — the 6 article tiles push outward
  from grid centre on hover, smooth cubic-bezier. 3×2 desktop, 2×3
  mobile vectors. Locked to 6 tiles.

### Events
- **2-stage flyout** replacing the old 3-stage: anchored detail card
  with folded-corner flag banner, then centred full modal on
  "Show me more". Non-selected creatures fade + shrink when the
  full modal is open.
- **Country code field** (`events.country_code`, ISO 3166-1 alpha-2)
  drives the corner-banner flag via emoji regional-indicator
  conversion.
- **Accent swatch picker** — replaces free-form hex with 8 AA-vetted
  brand accents.

### Magazine
- **Canvas theme preset** — 8 pre-paired background + copy colours
  (all ≥ 4.5:1 contrast) replace the raw hex input. New
  `lib/article-themes.ts` owns the palette. ArticleOverlay reads the
  theme key and applies bg + text via CSS inheritance.
- **Issue # removed** from the editor and all four public render
  sites (overlay badge pill, grid tile tag, cover-story line,
  homepage subtitle).

### Play with Ralph
- **Full rebuild** from the design: hero + 4–8 floating case-study
  planets (layout reflows with count, each floats independently) +
  two large copy planets ("What's next?" pink, Expertise white with
  4 headed bullets). All copy CMS-editable. Case studies link to the
  external Case Study Viewer (default
  `ralphcasestudyviewer-production.up.railway.app`, overridable per
  case study and globally via `NEXT_PUBLIC_CASE_STUDY_VIEWER_URL`).
- New `case_studies` table.

### TV
- **Schedule + Show Info panels** now use `bg-black/70` so the video
  is visible through the overlay.
- **Live broadcaster data fix** — three caches were conspiring to
  freeze Schedule / Show Info content. Routes are now
  `force-dynamic` with explicit no-store response headers, the
  broadcaster client passes `cache: 'no-store'`, and TVSet polls
  every 30s with cache-busting query param. Refetches on tab
  visibility change.

### Nav
- **"Get started"** and **"Play with Ralph"** moved to the top-left
  utility bar alongside the logo.

### Site Copy — Tier A theme pickers
- Every section in the Site Copy editor (Homepage Hero, Magazine,
  Events, TV, Lab, Shop, Subscribe Modal) now has a Theme field at
  the top — a swatch picker restricted to a curated per-section
  sub-palette. Defaults match the brand colours so nothing visibly
  changes until an editor picks otherwise.
- New `lib/section-themes.ts` with 14 presets + per-section allowed
  lists.
- Heroes wired: Home, Magazine, Events, TV, Lab, Shop,
  SubscribeModal (outer canvas; embedded illustrations keep the
  hard-coded `#0F0420` palette they're matched to).

### Homepage CMS module
- New **Homepage Picks** editor under /homepage. Per-module
  (Magazine, Events, Lab, Shop) picker with search, reorder, up to
  6 items each. Empty picks fall back to auto (most-recent
  published). Shop picks pull from Shopify via a new read-only CMS
  Shopify client.
- **Planet Images** section on the same page — SVG/PNG upload per
  module. Values stored as `planet_{module}_url` in
  `homepage_config`.

### Security hardening (pre-handoff)
- **Cart ownership via HMAC tokens** — `/api/cart/create` returns a
  signed token; every subsequent cart route demands both id + token
  and verifies with `timingSafeEqual`. CartContext stores both in
  localStorage (via safe-storage wrapper), sends on every call,
  clears on rejection. No DB change, reuses `AUTH_SECRET` unless
  `CART_TOKEN_SECRET` is set.
- **Outbound URL sanitisation** — `lib/safe-url.ts` restricts
  editor-controlled URLs to `http://`, `https://`, `mailto:`.
  Applied save-time in CMS (case studies, events, lab) and read-time
  on public (EventFlyout, LabClient, LabGrid, case-study resolver).
- **Cart API malformed-body handling** — all four routes guard
  `request.json()` with `.catch()`, narrow payload types, return 400
  instead of 500.

### Stability + accessibility
- **Route-level error boundary** (`app/error.tsx`) — branded "Try
  again / Go home" fallback, Sentry capture. Component throws no
  longer nuke the whole page.
- **Focus traps** on modal surfaces (SubscribeModal, CartDrawer,
  ArticleOverlay, EventFlyout full) — new `hooks/useFocusTrap.ts`.
  Tab/Shift-Tab wrap at the boundary, first focusable receives focus
  on mount, previously-focused restored on close. Each gets
  `role=dialog` + `aria-modal` + `aria-labelledby`.
- **Visible focus ring** — global `:focus-visible` outline in
  ralph-pink. Keyboard only (never fires on mouse).
- **localStorage resilience** — `lib/safe-storage.ts` wraps
  get/set/remove in try/catch. Migrated CartContext, ThemeContext,
  TVSet, LanguageModal, AccountPreferences.
- **CartDrawer** — ESC-to-close added (was missing), and the silent
  missing-checkout state now shows an explicit error card.
- **Magazine `?read=SLUG` re-entry** — gated article → subscribe →
  OAuth now returns the user to the exact article they were
  reading, instead of `/`.
- **SubscribeModal** — default callbackUrl `/` → `/account`.
  Accepts a validated `returnTo` prop for gated surfaces.

### Schema additions
- `events.country_code TEXT`
- `case_studies` table (9 columns)
- Applied via `scripts/apply-schema-delta.mjs` against Railway
  Postgres.

### Known items deferred (see PRE_DEPLOY.md)
- Set `SHOPIFY_STOREFRONT_URL` + `SHOPIFY_STOREFRONT_TOKEN` on the
  ralph-cms Railway service to enable Shop picks.
- Revalidate-status feedback pattern applied to Articles editor
  only; ports to other actions (events, lab, case-studies, tv,
  homepage-picks) as needed.
- `SubscribeModal` themeKey prop accepted but not threaded from
  every call site yet (defaults to the brand-matched palette).

---

## 2026-04-17 — Shop + Ralph TV redesign and broadcaster wiring

Two streams of work this session: finished `/shop` with live Shopify
products, then redesigned Ralph TV's teletext overlays and fixed the
broadcaster schedule pipeline that was silently returning empty.

### Ralph TV — teletext overlays redesigned
- **Schedule overlay** (`components/tv/TeletextSchedule.tsx`) — uses
  `public/illustrations/SCHEDULE.png` for the chunky pixel title
  (purple highlight bar baked into the asset). Header ticks with
  seconds (`RALPHFAX 101 · Fri 17 Apr · 15:36:12`). Current show
  rendered under an `ON NOW:` label with pink text and purple
  underline; remaining items grouped under `UP NEXT:`. Scroll hint
  moved to bottom-left.
- **Show Info overlay** (`components/tv/TeletextShowInfo.tsx`) —
  uses `public/illustrations/RALPHTV.png` for the CEEFAX block title.
  Playback bar below the description: pink→purple gradient fill,
  current time floats on the bar at the playback position, start/end
  labels below. Progress ticks every second.
- **OFFLINE state** (`components/tv/TVSet.tsx`) — replaced the
  flat-black fallback with `public/offline.gif` (SMPTE colour bars)
  filling the TV screen, plus a 55% black scrim and text-shadow on
  the label so it stays readable.

### Ralph TV — broadcaster schedule pipeline fix
Schedule and Show Info always rendered empty because we were calling
the wrong URL.
- **Wrong URL**: `/feed/default/current/{ISO_DATE}/playlist` (date
  shape like `2026-04-17`). The broadcaster route is
  `/feed/{channel}/{week}/{day}/playlist` where `:day` is a
  full weekday name. The date-shaped path still returned 200 with a
  stub empty `items` array, so there was no signal the wiring was
  broken.
- **Fix** (`lib/broadcaster/client.ts`) — derive `day` from
  `new Date().getDay()` as `Sunday…Saturday`. `CHANNEL` and `WEEK`
  left as `'default'` and `'current'` (broadcaster doesn't yet
  support multi-week — see PRE_DEPLOY.md).
- **Enrichment** — broadcaster playlist only returns `{assetId,
  durationSec, …}`. We now fetch `/assets` in parallel and join on
  `assetId` so each `ScheduleItem` carries a `showName`
  (asset.file_name with the video extension stripped).
- **Wall-clock times** — ported `backend/src/feed.js:computePointer`
  to TS. Returned list starts with the currently-playing item and
  rolls `startTime`/`endTime` forward from the current loop
  iteration's start. Works for both `loop` and `playthru` playback
  modes.
- **BroadcasterAsset type** (`lib/broadcaster/types.ts`) brought in
  line with the actual API response (snake_case fields) with
  camelCase aliases populated by `getAssets()` for backward compat.

### Decisions made
- **No broadcaster-side changes required** for this session. The
  route was always correct — we were calling it with a wrong path
  shape. Kept the fix entirely in `lib/broadcaster/client.ts`.
- **Rolling wall-clock times from current pointer, not fixed "start
  of day" times.** Matches how a live TV schedule is normally read
  ("it's 3:36, so X is on until 3:44, then Y at 3:44"), and means
  loop mode has the same UX as schedule mode without needing
  special-casing in the UI.

### Pending
- **Broadcaster multi-week support.** `WEEK` constant in
  `lib/broadcaster/client.ts` is hard-coded to `'current'`. Tracked
  in PRE_DEPLOY.md.
- **Show names in playlist response.** Minor perf: eliminate the
  `/assets` join by having the broadcaster include `file_name` on
  playlist items. Tracked in PRE_DEPLOY.md.
- Rotate broadcaster service token (pasted in working session).

---

## 2026-04-17 — Shop pulls live products from Shopify

**Session goal:** Wire `/shop` to real Shopify products instead of the mock fallback, and bucket them into the Mag / Merch / Random tabs without depending on Shopify Collections (none exist in the store yet).

### Added
- **`getAllProducts()`** in `lib/shopify/client.ts` + `GET_ALL_PRODUCTS` query — fetches the full active catalogue in one call, no collection dependency.
- **`lib/shopify/categorize.ts`** — maps Shopify `productType` → `ShopCategory` (`'magazine' | 'merch' | 'random'`), with a title/handle fallback when `productType` is empty (see Decisions). Exposes `groupProducts()` for the page to consume.
- **Content-team note** in the empty-tab state of `ShopClient.tsx`: tells whoever's running the store which Category values populate each tab.
- **`productType`** added to `PRODUCT_FRAGMENT`, `ShopifyProduct`, and `ProductSummary` types.

### Changed
- `/shop` now calls `getAllProducts(50)` once instead of three `GET_PRODUCTS_BY_COLLECTION` queries against handles (`ralph-magazine`, `ralph-merch`, `ralph-random`) that didn't exist in the store.
- `ShopClient` tab handles renamed: `ralph-magazine` / `ralph-merch` / `ralph-random` → `magazine` / `merch` / `random`.
- Mock products tagged with realistic productTypes (Magazines, Apparel, Hats, Mugs, etc.) so the local-dev fallback exercises the same categorisation path as production.

### Excluded from `/shop`
Handles in `EXCLUDED_HANDLES` (in `categorize.ts`) — purely a code-side workaround until the Shopify store sweep:
- `mag-subscription`
- `ralph-world-membership`
- `2027-a-year-in-review`

Plus a belt-and-braces title/handle match (`looksLikeSubscription`) for anything containing "subscription" or "membership", in case new subscription products get added.

### Decisions made
- **Categorisation lives in code, not Shopify** — for now. The store has no collections, and Shopify Admin's new structured "Category" taxonomy doesn't reliably populate Storefront's legacy `productType` field. So the page reads `productType` when present and falls back to title/handle pattern matching (e.g. `/\b(mag|magazine|issue)\b/` → `magazine`). Once `productType` is set on every product (or collections get configured), the fallback can come out.
- **Subscription products are out of `/shop` entirely.** Membership belongs in `/subscribe`; "Mag Subscription" was being treated as a one-time cart add (would have charged once, not recurringly) which is the wrong UX. Subscription-aware product cards are deferred until the catalog actually grows.

### Pending
- **Shopify store sweep** — set `productType` on every product so `/shop` categorisation grounds in Shopify, not code patterns. Then `EXCLUDED_HANDLES` and `categorizeByTitle` can be deleted. Added to `PRE_DEPLOY.md`.
- Rotate the Storefront API token that was pasted in the working session (now exposed in chat history).

---

## 2026-04-16 — Shopify subscription checkout live

**Session goal:** Work through the Shopify admin config for subscriptions so the paid tier actually hits Shopify checkout end-to-end.

### Added
- **`sellingPlanId` on the subscription cart line** (commit `e47984f`): without it, Shopify would treat the cart as a one-time £3 purchase rather than a recurring subscription. New `GET_VARIANT_SELLING_PLANS` query + `getSubscriptionSellingPlanId` helper looks up the first plan attached to the variant and fails closed with a clear console warning if no plan is attached.
- **Subscribe modal copy reconciled to monthly-only** (commit `9b7d7a1`): removed the "payment taken once per quarter" footnote and the "equivalent of just £3" hedge. Copy now matches what Shopify actually charges.
- **Sentry deprecation cleanup** (commit `11916ad`): moved `disableLogger` into `webpack.treeshake.removeDebugLogging`, silencing the Railway log warning.

### Shopify admin setup (on Brook's side, done this session)
- Installed Shopify Subscriptions app (free, official).
- Created Ralph World Membership product (£3, Active, Online Store + legacy custom app sales channels, digital — no shipping or inventory tracking).
- Attached Monthly Membership plan (every 1 month, no discount, no trial) via the app.
- Variant GID: `gid://shopify/ProductVariant/53320223228247`.
- Selling plan GID: `gid://shopify/SellingPlan/691806110039`.
- Railway ralph-world service: `SHOPIFY_STOREFRONT_URL`, `SHOPIFY_STOREFRONT_TOKEN`, `SHOPIFY_SUBSCRIPTION_VARIANT_ID` all set and deployed.
- Manually verified checkout flow end-to-end up to the Shopify hosted checkout page (didn't complete payment — webhooks not registered yet).

### Decisions made
- **Kept the membership product as a digital subscription**, not physical. Quarterly mag fulfilment happens outside Shopify's auto-fulfilment — operationally Brook exports active subscribers + their billing addresses when an issue ships. Simpler billing, decoupled from per-issue physical logistics.
- **Hunted an invisibility bug** where the new membership product was Active on Online Store but the Storefront API returned null. Root cause: the legacy custom app has its own sales channel separate from Online Store, and new products aren't published to it by default. Fix was to enable the custom app channel in the product's Publishing settings.
- **Noted that a legacy custom app Storefront token is still valid** even on stores where new legacy apps can no longer be created (Shopify deprecated creation 2026-01-01, existing apps still work). Our `ralphworld` legacy app is grandfathered and issues tokens with the scopes we need, including `unauthenticated_read_selling_plans`.

### Pending (for the next session)
- Register three webhooks (`Order payment`, `Subscription contract created`, `Subscription contract cancelled`) pointing at the Railway URL.
- Set `SHOPIFY_WEBHOOK_SECRET` on Railway from the signing secret Shopify shows once on first webhook creation.
- Complete one real payment (test mode or live-and-refund) and verify the webhook flips `profiles.subscriptionStatus` to `paid`.
- Post-DNS-cutover: update webhook URLs to `https://ralph.world/...`.

See `PRE_DEPLOY.md` for the full checklist.

---

## 2026-04-15 — Pre-Josh hardening

**Session goal:** Work through the pre-launch backend list — Shopify subscription checkout, R2 image uploads for CMS, SEO foundations, Sentry, account page — so Josh can do the visual pass against a production-ready backend.

### Added
- **Shopify subscriptions end-to-end** (commit `2cc13f0`): CREATE_SUBSCRIPTION_CART mutation, createSubscriptionCheckout helper, `/api/account/upgrade` auth-gated redirect, account page handling of `?upgrade=paid`, visible upgrade CTA, docs/shopify-subscriptions.md
- **SEO foundations** (commit `8e85992`): `app/robots.ts`, `app/sitemap.ts`, root metadata with metadataBase + title.template + openGraph + twitter defaults, per-page metadata on magazine/tv/events/shop/lab/contact/play, `app/opengraph-image.tsx` with edge-rendered branded PNG
- **Account page rebuild** (commit `e6bf635`): Google avatar in profile header, Subscription section (upgrade for free, mailto for paid), Preferences section (theme + language both server-persisted, UI updates immediately), Danger zone (sign out + mailto deletion). New `/api/profile/theme` mirroring the language route. AccountPreferences client component
- **Sentry wizard + tightened config** (commits `efbfd24`, `f11d0ca`, `f54e27b`): DSN via env var, 0.1 prod sample rate, sendDefaultPii off, noise filter (ResizeObserver / network aborts / extensions), environment tag. Then parked: browser submissions 403 despite valid DSN (confirmed via direct curl), need to sort Allowed Domains in Sentry project config. Test pages deleted after parking
- **PRE_DEPLOY.md** (commit `3d2a79e`, updated `e3f34b2`): Single checklist of everything deferred until post-Josh / pre-DNS-cutover — GA4 wiring, cookie consent, Sentry fix, Shopify admin config, Shopify customer portal, GDPR account deletion, content seed, cutover steps

### Decisions made
- **Sentry parked, not fixed.** Direct curl against the ingest URL proves the DSN is valid (returns 400 "invalid envelope" for a malformed payload). Browser submissions get 403 — origin-based rejection inside Sentry's project config. The Allowed Domains setting in the dashboard either isn't where Sentry docs claim or needs support to resolve. Not launch-critical — code is correct, will start working the moment the project is right
- **Theme + language preferences are server-first.** `ThemeContext` still reads localStorage as source of truth on the client, but `/account` writes to both the DB and localStorage. Cross-device sync on next login is a future enhancement
- **"Manage subscription" and "Request account deletion" are mailtos for now.** Real implementations (Shopify Customer Account API, GDPR-compliant deletion) are flagged in PRE_DEPLOY.md as must-do before launch
- **Tunnel route `/monitoring` removed from next.config.** Was returning 403 on Railway (separate from the Sentry project 403). Adblockers may skip events now but unblocking error capture matters more

### Shared with ralph-cms this session
- Cloudflare R2 image uploads — direct browser → R2 via presigned PUT. `ImageUploader` component replaced the plain "paste a URL" inputs across Event/Lab/TvVod/Article editors and article inline images. Auth-gated signing route. Free-text URL kept as fallback for externally-hosted images (see ralph-cms changelog + docs/r2-uploads.md)

---

## 2026-04-15 — SEO foundations

**Session goal:** robots, sitemap, per-route OG metadata, and a default OG image so links look right when shared.

### Added
- `app/robots.ts` — allow-all with /api, /account, /login disallowed; points at `/sitemap.xml`
- `app/sitemap.ts` — nine public top-level routes with per-route priority and change frequency. Individual article/event/lab detail pages don't exist yet; when they do, extend by concatenating DB-sourced slugs
- Root `metadata` in `app/layout.tsx` now includes `metadataBase`, `title.template` (`%s | Ralph`), `openGraph`, and `twitter` defaults
- Per-page `metadata` on magazine, tv, events, shop, lab, contact, play — each with a distinct title and description suitable for sharing
- `app/opengraph-image.tsx` — edge-rendered 1200×630 PNG with the Ralph pink arches, wordmark, and tagline. Per-route OG images can be added by dropping another `opengraph-image.tsx` into the relevant app folder

### Decisions made
- Skipped individual `opengraph-image.tsx` per route for now — the default image is on-brand enough that article/event/lab detail pages are the right time to add custom ones (when those pages exist)
- Used `NEXT_PUBLIC_APP_URL` for the site URL rather than hardcoding `ralph.world` so staging deploys get their own sitemap URLs
- `title.template` means per-route titles like "Magazine" auto-render as "Magazine | Ralph" in the browser tab

---

## 2026-04-13 — Paid-tier checkout flow

**Session goal:** Wire the `SubscribeModal` paid button end-to-end so it actually takes money once Shopify admin is configured.

### Added
- `CREATE_SUBSCRIPTION_CART` mutation in `lib/shopify/queries.ts` — variant of `CREATE_CART` that accepts `buyerIdentity.email` so the Shopify-hosted checkout is pre-filled with the signed-in user's email
- `createSubscriptionCheckout(email)` in `lib/shopify/client.ts` — reads `SHOPIFY_SUBSCRIPTION_VARIANT_ID`, creates a cart, returns `checkoutUrl`. Returns null (not throws) if env missing or Storefront unreachable — caller degrades gracefully
- `app/api/account/upgrade/route.ts` — auth-gated GET that creates the subscription cart and 303-redirects to Shopify checkout. Redirects to `/account?upgrade=error` on failure
- `app/account/page.tsx` — detects `?upgrade=paid` (used as OAuth callback from `SubscribeModal`) and auto-redirects free/guest users into `/api/account/upgrade`. Paid users skip. Free users also see a visible "Upgrade to paid — £3/month" CTA on the account card
- `SHOPIFY_SUBSCRIPTION_VARIANT_ID` in `.env.example`
- `docs/shopify-subscriptions.md` — admin-side setup doc (install subscriptions app, create product, grab variant GID, register three webhook topics, test flow)

### Decisions made
- Shopify Storefront API doesn't natively support recurring billing — docs punt to an installed subscriptions app (Shopify Subscriptions, Recharge, etc.) attaching a plan to the variant. The mutation and checkout URL work the same
- Flagged in setup doc: SubscribeModal copy says "£3 a month" but also "Payment is taken once per quarter" — the two are inconsistent. Needs a copy/pricing decision before launch
- Chose a GET route (not POST) for `/api/account/upgrade` so the account page can trigger it with a plain redirect rather than a form submit

---

## 2026-04-14 — FRONTEND mode (Phase 7: Lab)

**Session goal:** Lab page with RalphOMatic machine state shell and items grid

### Added
- `lib/animation/lab.ts` — lever rotate, lights flash, conveyor scroll, bell jar hop, lab card reveal variants. SPIN_DURATION_MS constant
- `lib/data/lab.ts` — getPublishedLabItems from Postgres, sorted by sort_order then published_at desc
- `lib/data/lab-utils.ts` — isFresh() utility (client-safe, no DB dependency) — checks if item published within 30 days
- `components/lab/RalphOMatic.tsx` — bespoke interaction machine with 4 states (idle → lever-pulled → spinning → settled). Lever click triggers 3-step transition. Random item lands under center bell jar when settled. Illustration slots via `machineIllustration` and `conveyorIllustration` props (receive state). CSS placeholder when no illustration provided
- `components/lab/RalphOMatic.types.ts` — MachineState type + props interface
- `components/lab/LabHero.tsx` — "LAB" heading in yellow with intro copy and lever CTA hint
- `components/lab/LabGrid.tsx` — responsive grid (1/2/3 col) with FRESH (auto, <30 days) and NEW badges, paid-subscriber lock overlay for gated items
- `components/lab/LabClient.tsx` — wires machine state → timed state transitions → random item selection, external URL opens in new tab
- `components/lab/README.md` — full handoff contract for Josh (state diagram, asset slots, animation intent)

### Decisions made
- State machine managed via setTimeout chain (300ms lever-pull → 2500ms spin → settle) — no external state library
- Split `isFresh` into separate file so it can be imported into client components without pulling DB module into bundle (Turbopack was otherwise trying to bundle postgres driver for the client)
- Machine picks a random item on each pull — no sequential carousel
- Settled bell jar bobs + scales in loop to signal interactivity

---

## 2026-04-14 — ARCHITECT mode (Phase 6: Shop)

**Session goal:** Shopify Storefront API integration, CartContext, product grid, overlay, subscription webhook

### Added
- `lib/shopify/types.ts` — ShopifyProduct, ShopifyCart, ShopifyVariant, ProductSummary types
- `lib/shopify/queries.ts` — GraphQL fragments and queries/mutations (GET_PRODUCTS_BY_COLLECTION, GET_PRODUCT_BY_HANDLE, CREATE_CART, ADD/UPDATE/REMOVE_CART_LINES, GET_CART)
- `lib/shopify/client.ts` — server-side storefront() fetch with 5s timeout, lazy-init, graceful failure (returns null/empty when credentials missing)
- Cart API routes (all server-side, Storefront token never in browser):
  - POST `/api/cart/create` — new cart with optional variant
  - POST `/api/cart/add` — add lines
  - PATCH `/api/cart/update` — update line quantity
  - DELETE `/api/cart/remove` — remove line IDs
  - GET `/api/cart/[cartId]` — fetch existing cart
- GET `/api/shop/[handle]` — full product details for overlay
- POST `/api/webhooks/shopify` — HMAC-verified webhook handler (orders/paid → 'paid', subscriptions/cancelled → 'free'), logs all events to webhook_log, matches users by email
- `context/CartContext.tsx` — wired to real Shopify actions, persists cartId to localStorage, auto-recovers expired carts
- `components/layout/CartDrawer.tsx` — real Shopify cart display with qty controls, remove, checkout URL link
- `components/shop/ProductCard.tsx` — bordered card with diagonal ribbon badges (NEW/HOT/LIMITED from product tags), sold-out overlay
- `components/shop/ProductOverlay.tsx` — full-screen overlay with image + thumbnails, description, price, Buy Now → addItem → open drawer. Sold-out state with "You snooze, you lose" subscribe CTA
- `components/shop/ShopClient.tsx` — hero "BUY RALPH STUFF", category tabs (The Mag / Merch / Random S**t), 4-col grid, fetches 3 collections in parallel

### Decisions made
- Shopify client returns null on any error — shop page renders "Products coming soon" placeholder when credentials unset
- Webhook timing-safe HMAC compare prevents signature forgery timing attacks
- cartId in localStorage only (no DB persistence for guest carts) — Shopify owns cart state
- 5min revalidation on /shop (product updates propagate fast)

### Known issues (awaiting config)
- Shopify webhook must be manually registered in Shopify admin → `/api/webhooks/shopify` with topics: orders/paid, subscriptions/create, subscriptions/cancelled
- Shopify collections `ralph-magazine`, `ralph-merch`, `ralph-random` must exist in the store
- SHOPIFY_STOREFRONT_URL, SHOPIFY_STOREFRONT_TOKEN, SHOPIFY_WEBHOOK_SECRET required in Railway env

---

## 2026-04-14 — FRONTEND mode (Phase 5: Events)

**Session goal:** Events hero with creature system, multi-state flyouts, past events grid, RSVP flow

### Added
- `lib/animation/events.ts` — creature bob, flyout stage variants, past event scroll reveal, CROWD_PARALLAX_FACTOR
- `lib/data/events.ts` — getActiveEvents, getPastEvents (filtered by is_past flag)
- `components/events/EventCreature.types.ts` — prop interfaces for EventCreature + CrowdBackground with `illustration` slots for Duffy assets
- `components/events/EventCreature.tsx` — positioned wristband/arm placeholder at creature_x/y, accent colour styling, badge, idle bob animation
- `components/events/CrowdBackground.tsx` — 60vh container with teal curved arch top, mouse-opposite parallax via useMotionValue + useSpring (damping 30, stiffness 100)
- `components/events/EventFlyout.tsx` — 3-stage flyout: minimal pill → expanded card → full modal with flyer/address/ticket CTA
- `components/events/EventsHero.tsx` — "LET'S MEET UP" heading with planet/satellite/globe placeholders
- `components/events/PastEvents.tsx` — 2-col grid with MISSED diagonal ribbon, thumbnail + content + verdict button
- `components/events/EventsClient.tsx` — state machine for creature selection + flyout stage, backdrop for stage 3, subscribe modal integration
- `components/events/README.md` — Duffy asset slot documentation for Josh
- Seeded 2 past events for testing

### Access gating
- Guest clicks "Subscribe for ticket access" → subscribe modal (free tier)
- Logged-in user clicks "Get tickets ↗" → opens external_ticket_url in new tab
- `event_rsvps` table exists but not wired in MVP (tickets external only)

### Decisions made
- Parallax uses Framer Motion useMotionValue/useSpring (smoother than raw state updates)
- Stage 3 flyout is a centered modal (not anchored to creature) with backdrop — better for full content
- All three flyout stages share the same AnimatePresence key to avoid stale mount flash

---

## 2026-04-14 — ARCHITECT mode (Phase 4: Ralph TV)

**Session goal:** Broadcaster integration, TV set component, live player, teletext overlays, access gating

### Added
- `lib/broadcaster/client.ts` — server-side Broadcaster API client with 3s timeout, graceful failure (never throws, returns safe defaults when BROADCASTER_BACKEND_URL not set)
- `lib/broadcaster/types.ts` — RelayStatus, ScheduleItem, BroadcasterAsset types
- `lib/animation/tv.ts` — screen state transitions, static flicker, teletext header reveal
- `hooks/useLiveStatus.ts` — polls /api/broadcaster/relay-status every 30s, returns isLive
- `hooks/useHls.ts` — HLS playback with native Safari + hls.js fallback
- Broadcaster proxy routes: `relay-status` (public), `schedule` (public), `assets` (session), `vod-url` (paid only, with subscriptionStatus gate)
- `components/tv/LivePlayer.tsx` — HLS video player with volume control, play/pause overlay
- `components/tv/TVStatic.tsx` — canvas-based TV static effect (animated noise)
- `components/tv/SubscribeGate.tsx` — purple card overlay on static for guest users
- `components/tv/TeletextShowInfo.tsx` — RALPHFAX 100 overlay with blocky RALPH logo, show info, progress bar
- `components/tv/TeletextSchedule.tsx` — RALPHFAX 101 overlay with full schedule, current show highlighted
- `components/tv/TVControls.tsx` — right panel: Show Info / Schedule / Fullscreen / Volume slider
- `components/tv/TVSet.tsx` — main TV frame with bezel, screen, character placeholders, status bar, 5 screen states
- `components/tv/RalphTVClient.tsx` — page shell with heading + TV + subscribe modal
- `components/tv/README.md` — Duffy asset slots and component intent
- `hls.js` package

### Access gating
- Guest (no session) + stream live → SUBSCRIBE GATE with static
- Free/paid user + stream live → LIVE player
- Stream offline → OFFLINE fallback (all users)
- VOD endpoint requires paid subscription (not surfaced in MVP UI)

### Decisions made
- TV set uses illustrated bezel via CSS until Duffy SVG arrives — structure ready for drop-in
- Graceful degradation: no Broadcaster credentials = OFFLINE state on TV page, no errors
- Volume persisted to localStorage
- Schedule only fetched when user opens an overlay (no unnecessary polling)

---

## 2026-04-13 — FRONTEND mode (Phase 3: Design alignment)

**Session goal:** Align magazine layout to Tim's designs and wireframes

### Changed
- Article grid: image-only cards by default (no text), tight edge-to-edge layout with dark borders. Info reveals as overlay on hover with yellow dashed border frame + gradient text overlay
- Magazine hero: stays on dark site background, character placeholder left, "Got coin? Get mag" starburst right, centered copy
- Cover story: pink tinted background section, bordered card with HOT badge, squared CTA button
- Category tabs: removed "All" tab, dotted separator above, centered layout, click active tab to deselect
- Removed claw mechanic positioning code — hover reveal handles interaction until Duffy delivers claw SVG. Claw animation variants retained in lib/animation/magazine.ts for future use

### Decisions made
- Grid cards show no text by default per designs — info only on hover/interaction
- Claw mechanic deferred to asset delivery — current hover overlay matches the "reveal" intent from wireframes
- Category tabs toggle (click active to clear) rather than requiring "All" button

---

## 2026-04-13 — FRONTEND mode (Phase 3: Magazine)

**Session goal:** Magazine listing, category filtering, claw mechanic, article overlay, block renderer

### Added
- `lib/animation/magazine.ts` — Framer Motion variants for claw mechanic (descend/retract, card lift, preview tilt), grid stagger, overlay transitions
- `lib/data/magazine.ts` — fetch published articles from Postgres with category filter, get article by slug, cover story detection
- `components/magazine/MagazineHero.tsx` — dark hero with heading, reading character placeholder, "Got coin? Get mag" starburst, pink arch transition
- `components/magazine/CoverStory.tsx` — full-width cover story card with access-gated CTA (guest: "Sign up to read", subscriber: "Read now")
- `components/magazine/CategoryTabs.tsx` — Comedy / Music / Food / Film & TV horizontal tabs, URL-driven filter
- `components/magazine/ArticleGrid.tsx` — 3-column grid with claw mechanic hover interaction (card lifts, claw descends, preview card appears tilted)
- `components/magazine/BlockRenderer.tsx` — renders 7 block types: ArticleText, ArticleImage1Col, ArticleImage2ColLeft/Right, ArticleVideo, ArticleQuote, RalphSignoff
- `components/magazine/ArticleOverlay.tsx` — full-screen overlay with URL update via pushState, badge pills, bylines, lead image, block content, guest access gate (blur after ~200 words)
- `components/magazine/MagazineClient.tsx` — client shell wiring hero, cover story, tabs, grid, overlay, subscribe modal
- `app/api/articles/[slug]/route.ts` — fetch single article for overlay
- `components/magazine/README.md` — claw mechanic animation intent for Josh
- Magazine page now server-fetches from Postgres with 1hr revalidation

### Decisions made
- Article overlay uses pushState (not parallel routes) for URL update — simpler, back button works
- Claw mechanic is desktop-only hover interaction — on mobile, cards just click through
- Guest access gate counts words across ArticleText blocks, triggers blur at ~200 words

---

## 2026-04-13 — FRONTEND mode (Phase 2: Polish)

**Session goal:** Visual polish — starfield, parallax fix, readability

### Added
- `components/layout/Starfield.tsx` — canvas-based 200-star field with twinkling and multi-plane scroll parallax (near stars drift faster). Fixed behind all content at z-0.

### Fixed
- Planet parallax now relative to each section's viewport position (was using global scrollY, causing sections to fly off the further down the page)
- Lab flyout card: dark text on yellow background for readability. Auto-detects light accent colours and switches text/badge/CTA colours accordingly.

---

## 2026-04-13 — FRONTEND mode (Phase 2: Homepage)

**Session goal:** Build homepage planet scroll, module flyouts, hero, mobile layout

### Added
- `lib/animation/homepage.ts` — all Framer Motion variants (hero stagger, planet section reveal, module card scale+fade, floating character bob, mobile card fade-in)
- `hooks/useParallax.ts` — scroll-driven Y offset at configurable factor
- `hooks/useScrollReveal.ts` — IntersectionObserver-based one-shot reveal
- `components/home/Hero.tsx` — staggered heading + body text with gradient bg (black → teal)
- `components/home/PlanetSection/` — full component with types, parallax planet, scroll reveal, hover/click flyout cards, README for Josh
- `components/home/FloatingCharacter.tsx` — subtle vertical bob animation, Duffy asset slot
- `components/home/MobileHome.tsx` — linear card layout (TV, Magazine carousel, Shop grid, Events, Lab) with staggered fade-in
- `lib/data/homepage.ts` — server-side data fetch from Postgres (articles, events, lab_items) with fallback placeholder data
- Homepage wired: Hero → 4 PlanetSections (Magazine/Events/Shop/Lab) with floating chars between → Footer (desktop). MobileHome for mobile.
- `revalidate = 3600` on homepage (1 hour cache)

### Decisions made
- Shop items are Shopify products (not in DB yet) — placeholder data for now, Phase 6 will fetch from Storefront API
- Data fetching gracefully falls back to placeholder content if DB has no published rows
- Mobile layout has no parallax/planets — linear cards per spec

---

## 2026-04-13 — SCAFFOLDER mode (session 2: pivot + design)

**Session goal:** Pivot from Supabase to Railway Postgres + Auth.js + Drizzle. Redesign nav to match brand.

### Changed
- **Stack pivot**: removed Supabase entirely, replaced with Railway Postgres (Drizzle ORM) + Auth.js (NextAuth v5)
- Auth: Google OAuth via Auth.js with JWT sessions, DrizzleAdapter for user/account/session tables
- DB: Drizzle schema covers all 12 tables (auth + app), pushed to Railway Postgres
- AuthContext now wraps next-auth `SessionProvider` instead of Supabase client
- SubscribeModal uses `signIn('google')` instead of Supabase OAuth
- LanguageModal calls `/api/profile/language` server route instead of Supabase client
- Health check pings Postgres directly
- Nav redesign to match Tim's designs: utility bar (circle logo left, Theme dropdown + actions right), main bar (hamburger left, ralph wordmark center, basket right), nav items in brand pink
- Brand pink updated to #FF2098 (matched from logo), background to black
- ScrollIndicator fades on scroll
- Apple OAuth removed from MVP scope

### Added
- `lib/auth.ts` — NextAuth config with Google provider, DrizzleAdapter, JWT callbacks, auto profile creation
- `lib/db/schema.ts` — full Drizzle schema (users, accounts, sessions, profiles, articles, events, event_rsvps, tv_vod, lab_items, homepage_config, webhook_log, verification_tokens)
- `lib/db/index.ts` — lazy-init Drizzle client
- `drizzle.config.ts` — Drizzle Kit config for migrations
- `app/api/auth/[...nextauth]/route.ts` — Auth.js route handler
- `app/api/profile/language/route.ts` — language preference update
- `components/home/ScrollIndicator.tsx` — fades on scroll
- Real logo assets: `ralph-logo.png` (circle), `ralph-wordmark.png` (script)

### Removed
- `@supabase/ssr`, `@supabase/supabase-js` packages
- `lib/supabase/client.ts`, `lib/supabase/server.ts`
- `app/auth/callback/route.ts` (replaced by Auth.js route)
- Apple OAuth provider (deferred to post-MVP)

### Decisions made
- Railway Postgres over Supabase: fewer moving parts, DB in same Railway project, no vendor lock-in
- Auth.js over Supabase Auth: works with any Postgres, mature ecosystem
- Google-only OAuth for MVP: Apple requires $99/yr developer account
- JWT sessions over database sessions: faster, no DB round-trip per request

---

## 2026-04-13 — SCAFFOLDER mode (session 1: initial scaffold)

**Session goal:** Scaffold ralph-world and build the global shell (Phase 1)

### Added
- Next.js 16 App Router project with TypeScript strict, Tailwind v4
- Theme system: CSS custom properties for `cosy-dynamics` (dark) and `light` themes, scaffolded `8-bit-nostalgia` and `1980s-fever-dream` as empty blocks
- `ThemeContext` with localStorage persistence, `data-theme` on `<html>`, `BackgroundLayer` placeholder for immersive themes
- `ThemeToggle` dropdown with gradient colour swatches per theme
- Supabase Auth: browser client (`lib/supabase/client.ts`), server client (`lib/supabase/server.ts` with cookies), `AuthContext` with user/profile/subscriptionStatus
- `CartContext` placeholder with full interface (Shopify integration in Phase 6)
- Two-bar desktop navigation: utility bar (theme toggle, Play with Ralph, Get started/login, language) + main nav bar (hamburger, logo, basket, nav items with coloured underlines, mascot placeholder)
- Mobile navigation: hamburger, three-dot, basket row + logo + nav items + full-screen overlay menu
- `LanguageModal` dropdown: English / Japanese / Hindi with localStorage + Supabase profile sync
- `SubscribeModal` full-screen 3-page flow: tier selection (free/paid) → social signup (Google/Apple/email) → account completion
- `Footer` with dark variant (pink arch + characters + logo) and light variant (social links + sign up)
- `CartDrawer` slide-from-right panel
- Health check API route at `/api/health` (Supabase ping)
- Auth callback route at `/auth/callback` (OAuth code exchange)
- Providers wrapper (`app/providers.tsx`): ThemeProvider → AuthProvider → CartProvider
- Placeholder SVGs: `ralph-logo.svg`, `mascot-nav.svg`
- Stub pages for all sections: TV, Magazine, Events, Shop, Lab, Play
- `.env.example` with all required environment variables
- `railway.toml` with healthcheck config

### Decisions made
- Used Next.js 16 (latest) instead of 14 — App Router API fully compatible, benefits from latest React features
- Tailwind v4 CSS-first config (`@theme inline`) instead of `tailwind.config.ts` — matches scaffolded project setup
- Playfair Display as display font placeholder — to be replaced when brand fonts confirmed
- Cart context fully typed but methods stubbed — awaiting Phase 6 Shopify integration
- Subscribe modal paid tier button present but not wired to Shopify yet — Phase 6

### Known issues
- No `.env.local` — Supabase, Broadcaster, and Shopify credentials needed before auth works
- Google OAuth and Apple OAuth must be configured in Supabase dashboard
- Supabase redirect URL (`/auth/callback`) must be allowlisted in Supabase dashboard
- ralph logo SVG is placeholder — Duffy to provide final asset
- Nav mascot SVG is placeholder — Duffy to provide
- Third social login provider in subscribe modal is placeholder ("####")

<!-- Add new sessions above this line using the template below -->
