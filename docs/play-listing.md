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
| Icon (512 x 512) | `android/listing/play-icon-512.png` (a full opaque square: Play rounds the corners itself; `npm run icons` makes it) |
| Feature graphic (1024 x 500) | `android/listing/feature-graphic.png` |
| Phone screenshots (1080 x 1920) | `android/listing/phone-*.png`, in name order |
| 7-inch tablet screenshots (1920 x 1080) | `android/listing/tablet7-*.png`, in name order |
| 10-inch tablet screenshots (2560 x 1440) | `android/listing/tablet10-*.png`, in name order |

Claims are exact: the game has no ads, no purchases, no account and no
analytics (the zone's Cloudflare Web Analytics was turned off on 20261218),
so nothing about the player is collected. Keep the copy in step if any of
that changes.

## Short description (78 of 80)

Fence off the paddock and pen the mob. A quick arcade game with no ads at all.

## Full description (1272 of 4000)

Jumbuck is a quick arcade game set in an Australian paddock. The mob is loose, and you build fences to pen them into less and less of it. Claim three quarters of the paddock to clear the level.

There are no ads, nothing to buy, no account and no tracking. Just you, a paddock and a mob that won't sit still.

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

Checked 20261218: the game makes no requests of its own beyond loading its
files (no account, no sign-in, no API calls; best scores and settings stay
in the phone's storage), and Cloudflare's Web Analytics is off for the zone
(Harry, 20261218), so no beacon is added to the page either.

- Does your app collect or share any of the required user data types? **No.**

That ends the form. Data that never leaves the phone (best scores,
settings) is not "collected" in Play's sense. If analytics or a sign-in is
ever added, this answer changes before the release that adds it.
