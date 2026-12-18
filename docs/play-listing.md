# Jumbuck: Google Play store listing

Copy for the Play Console's main store listing, and the Data safety answers.
Pictures are in `android/listing/`, made by
`node tools/play/listing-shots.mjs` from the live site (BASE defaults to
production). The game in them is played by `engine/bot.ts`, the menu's own
attract-mode player, so every fence and claim is real.

| Field | Value |
|---|---|
| App name (30) | Jumbuck: pen the mob |
| Category | Game, Arcade |
| Tags | Arcade, Casual, Offline, Single player |
| Website | https://amhazinggames.com/ |
| Privacy policy | https://amhazinggames.com/privacy-policy/ |
| Icon (512 x 512) | `public/icon-512.png` |
| Feature graphic (1024 x 500) | `android/listing/feature-graphic.png` |
| Phone screenshots (1080 x 1920) | `android/listing/phone-*.png`, in name order |
| 7-inch tablet screenshots (1920 x 1080) | `android/listing/tablet7-*.png`, in name order |
| 10-inch tablet screenshots (2560 x 1440) | `android/listing/tablet10-*.png`, in name order |

"No tracking cookies" is exact: the site sets none. The only thing that
leaves the phone is Cloudflare Web Analytics, which the zone adds on a
first load and which counts visits without cookies (see Data safety below).
Don't widen the claim to "no tracking" or "collects no data" unless that
counter is off for Jumbuck's hosts.

## Short description (78 of 80)

Fence off the paddock and pen the mob. A quick arcade game with no ads at all.

## Full description (1280 of 4000)

Jumbuck is a quick arcade game set in an Australian paddock. The mob is loose, and you build fences to pen them into less and less of it. Claim three quarters of the paddock to clear the level.

There are no ads, nothing to buy, no account and no tracking cookies. Just you, a paddock and a mob that won't sit still.

HOW IT PLAYS
Tap the paddock and two kelpies run a fence out both ways until each end meets a fence. Swipe across or down to choose which way it goes. Once a fence is finished, any patch with no jumbucks in it is yours.

Time it well. If a jumbuck bumps a fence while it's still going up, that half falls down and you lose a life. Run out of time and you lose one too.

EVERY LEVEL, ONE MORE JUMBUCK
Level 1 starts with two jumbucks. Each level adds another and makes the mob a little quicker, with a bit more time on the clock to match. Clear a level with lives and time to spare and the bonus grows.

MADE FOR PHONES
• Turn your phone and the paddock turns with it, even mid-game
• Put the fence direction button in the bottom right, or bottom left where a thumb joystick would sit
• Sound effects with their own volume and switches
• Plays offline once it has loaded
• Best scores stay on your phone

Made in Australia by Amhazing, a small independent studio.

## Data safety

What leaves the phone, checked 20261218: the game makes no requests of its
own beyond loading its files (no account, no sign-in, no API calls; best
scores and settings stay in the phone's storage). The one thing sent is
Cloudflare's Web Analytics beacon, which the `amhazinggames.com` zone adds
to the page on a first load: the page address, load timings, and a country
Cloudflare works out from the connection. No cookies, no identifiers.

The answers depend on Harry's choice:

**If the beacon is turned off for Jumbuck's hosts** (Web Analytics, a rule
leaving out `jumbuck.` and `jumbuck-dev.`; then drop the two
`cloudflareinsights.com` entries from `public/_headers`):

- Does your app collect or share any of the required user data types? **No.**

**If the beacon stays:**

| Question | Answer |
|---|---|
| Collect or share required data? | Yes |
| All user data encrypted in transit? | Yes (HTTPS only) |
| Account creation | My app does not allow users to create an account |
| Data deletion request | No (nothing collected is tied to a person) |
| Data types | App activity → App interactions; App info and performance → Diagnostics; Location → Approximate location (the country from the connection) |
| Each type: collected / shared | Collected; not shared (Cloudflare is a service provider) |
| Processed ephemerally | No |
| Required or optional | Required (players can't turn it off) |
| Purpose | Analytics |

Either way: data that never leaves the phone (best scores, settings) is not
"collected" in Play's sense, and nothing is shared, sold or used for ads.
