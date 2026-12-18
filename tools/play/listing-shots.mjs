// Google Play store listing pictures: phone screenshots (1080 x 1920, 9:16),
// 7- and 10-inch tablet screenshots (16:9) of the live game in light mode,
// and the 1024 x 500 feature graphic.
//
//   BASE=https://jumbuck.amhazinggames.com node tools/play/listing-shots.mjs
//
// Writes android/listing/. Play takes 2 to 8 screenshots a device type, and a
// feature graphic with no alpha. FEATURE_ONLY=1 redraws just the graphic;
// ONLY=phone,tablet7 picks devices (default all three).
//
// The game in the pictures is played by engine/bot.ts, the same player as the
// menu's attract mode, bundled here and run in the page against the live
// game's own state: real fences, real claims, nothing drawn by hand.
import { build } from 'esbuild'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright') // the container's global install

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const BASE = process.env.BASE ?? 'https://jumbuck.amhazinggames.com'
const OUT = join(root, 'android', 'listing')
mkdirSync(OUT, { recursive: true })

// An Android phone, sized so a screenshot is exactly 1080 x 1920.
const PHONE = {
  viewport: { width: 360, height: 640 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  colorScheme: 'light',
}

// Android tablets held sideways, 16:9 as Play asks: 7-inch at 1920 x 1080 and
// 10-inch at 2560 x 1440.
const TABLET_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const TABLET_7 = { ...PHONE, viewport: { width: 960, height: 540 }, deviceScaleFactor: 2, userAgent: TABLET_UA }
const TABLET_10 = { ...PHONE, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, userAgent: TABLET_UA }

const DEVICES = { phone: PHONE, tablet7: TABLET_7, tablet10: TABLET_10 }
let device = PHONE
let prefix = 'phone'

const wait = (page, ms = 500) => page.waitForTimeout(ms)
const shot = (page, name) => page.screenshot({ path: join(OUT, `${prefix}-${name}.png`) })

// The bot, bundled for the page: window.__listingBot.{botTurn, createRng}.
const BOT = (
  await build({
    stdin: {
      contents: "export { botTurn } from './engine/bot'\nexport { createRng } from './engine/rng'\n",
      resolveDir: root,
      loader: 'ts',
    },
    bundle: true,
    format: 'iife',
    globalName: '__listingBot',
    footer: { js: 'window.__listingBot = __listingBot' },
    write: false,
  })
).outputFiles[0].text

const state = (page) =>
  page.evaluate(() => {
    const g = window.__jball.state
    return { status: g.status, claimed: g.interior ? g.claimed / g.interior : 0, fence: !!g.fence, level: g.level }
  })

async function fresh(browser) {
  const ctx = await browser.newContext(device)
  await ctx.addInitScript(BOT)
  const page = await ctx.newPage()
  await page.goto(BASE)
  await page.getByRole('button', { name: 'Play', exact: true }).waitFor()
  await wait(page, 1500)
  return { ctx, page }
}

async function startPlaying(page) {
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await wait(page, 500)
  const lets = page.getByRole('button', { name: 'Let’s go', exact: true })
  if (await lets.isVisible().catch(() => false)) {
    await lets.click()
    await wait(page, 500)
  }
}

/** Jump ahead to a level, as the drive does: count this one cleared, then deal the next. */
async function toLevel(page, level) {
  while ((await state(page)).level < level) {
    await page.evaluate(() => {
      const g = window.__jball.state
      g.fence = null
      g.status = 'cleared'
      window.__jball.nextLevel()
    })
    await wait(page, 300)
  }
}

/** Let the bot play (a move every 200 ms, as in attract mode) until `done` says stop. */
async function botPlay(page, done, ms) {
  await page.evaluate((seed) => {
    const rng = window.__listingBot.createRng(seed)
    window.__listingTimer = setInterval(() => window.__listingBot.botTurn(window.__jball.state, rng), 200)
  }, 7)
  const end = Date.now() + ms
  let s = await state(page)
  while (!done(s) && Date.now() < end) {
    await wait(page, 25)
    s = await state(page)
  }
  await page.evaluate(() => clearInterval(window.__listingTimer))
  return s
}

/** Mid-level with a fence going up (the kelpies at its ends) and this much ground claimed. */
const fencing = (atLeast) => (s) => s.status !== 'playing' || (s.fence && s.claimed >= atLeast)

async function deviceShots(browser) {
  // 1. Level 1, a fence going up, about a third claimed; then 3. the same
  // level played on until it is cleared: the result dialog.
  {
    const { ctx, page } = await fresh(browser)
    await startPlaying(page)
    let s = await botPlay(page, fencing(0.3), 90_000)
    await wait(page, 120)
    if (s.status === 'playing') await shot(page, '1-fencing')
    else console.log(`${prefix} 1: level ended ${s.status}`)
    s = await botPlay(page, (s) => s.status !== 'playing', 180_000)
    await wait(page, 1200)
    if (s.status === 'cleared') await shot(page, '3-cleared')
    else console.log(`${prefix} 3: level ended ${s.status}`)
    await ctx.close()
  }

  // 2. A bigger mob later on, more than half the paddock penned.
  {
    const { ctx, page } = await fresh(browser)
    await startPlaying(page)
    await toLevel(page, 4)
    const s = await botPlay(page, fencing(0.5), 180_000)
    await wait(page, 120)
    if (s.status === 'playing') await shot(page, '2-mob')
    else console.log(`${prefix} 2: level ended ${s.status}`)
    await ctx.close()
  }

  // 4. The menu, with the attract mode playing behind it.
  {
    const { ctx, page } = await fresh(browser)
    await wait(page, 6000)
    await shot(page, '4-menu')
    await ctx.close()
  }

  // 5. How to play.
  {
    const { ctx, page } = await fresh(browser)
    await page.getByRole('button', { name: 'How to play', exact: true }).click()
    await wait(page, 700)
    await shot(page, '5-how-to-play')
    await ctx.close()
  }

  // 6. Settings: sound and the direction button.
  {
    const { ctx, page } = await fresh(browser)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await wait(page, 700)
    await shot(page, '6-settings')
    await ctx.close()
  }
}

async function main() {
  const browser = await chromium.launch()
  const only = (process.env.ONLY ?? Object.keys(DEVICES).join(',')).split(',')
  if (!process.env.FEATURE_ONLY) {
    for (const name of only) {
      device = DEVICES[name]
      prefix = name
      if (!device) throw new Error(`unknown device ${name}`)
      await deviceShots(browser)
    }
  }

  // The feature graphic, 1024 x 500: the icon, the name, and the game in a phone.
  {
    const icon = readFileSync(join(root, 'public', 'icon-512.png')).toString('base64')
    const pic = readFileSync(join(OUT, 'phone-1-fencing.png')).toString('base64')
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.setContent(`<!doctype html><html><head><style>
      html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
      body { background: linear-gradient(135deg, #2f5d27 0%, #4f8a3c 100%); font-family: Inter, 'Helvetica Neue', Arial, sans-serif; color: #fff; position: relative; }
      .icon { position: absolute; left: 64px; top: 64px; width: 150px; height: 150px; border-radius: 34px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.3); }
      h1 { position: absolute; left: 60px; top: 228px; margin: 0; font-size: 104px; font-weight: 800; letter-spacing: -2px; }
      .bar { position: absolute; left: 64px; top: 352px; width: 460px; height: 12px; background: #ffe800; }
      p { position: absolute; left: 66px; top: 384px; margin: 0; font-size: 34px; font-weight: 600; width: 620px; line-height: 1.2; }
      .phone { position: absolute; right: 80px; top: 49px; width: 233px; height: 402px; box-sizing: border-box; border-radius: 28px; overflow: hidden; box-shadow: 0 14px 40px rgb(0 0 0 / 0.35); border: 8px solid #1a1a1a; background: #fff; }
      .phone img { width: 100%; display: block; }
    </style></head><body>
      <img class="icon" src="data:image/png;base64,${icon}" alt="">
      <h1>Jumbuck</h1>
      <div class="bar"></div>
      <p>Pen the mob, one fence at a time</p>
      <div class="phone"><img src="data:image/png;base64,${pic}" alt=""></div>
    </body></html>`)
    await wait(page, 300)
    await page.screenshot({ path: join(OUT, 'feature-graphic.png'), omitBackground: false })
    await ctx.close()
  }

  await browser.close()
  console.log(`android/listing/ written from ${BASE}`)
}

await main()
