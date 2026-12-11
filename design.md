# Stablerate design system

Every page and component in this repo follows this file. When you add something new, build it from the tokens and components below; if you need something that isn't here, add it here first.

The approved mockups live on the design canvas: https://claude.ai/artifact/TgbYyLAGgJ5zL9pzKGCkpT (one page per screen, web and mobile, dark and light).

## Principles

- **Data first.** Numbers are the product. Prices use tabular figures, align right in tables, and never wrap.
- **Flat.** No shadows (the one exception is the faint shadow under a selected pill), no gradients on surfaces. Buttons and selectors sit on `surface` with a 1px `line` border, never a solid colour fill. Depth comes from a 1px border and a slightly lighter surface.
- **Two accents, two jobs.** Cobalt marks what is selected, linked or highlighted. Orange is only for the one outlined call to action in a view, and for the active nav item.
- **Up and down are blue and orange,** never green and red, so they stay distinguishable for colour-blind readers. Always pair them with ▲/▼ or a sign.
- **Dark and light are both first-class.** Every colour is a token with a value in each theme. Never hard-code a hex in a component.
- **Mobile is designed, not squeezed.** Tables become stacked rows on small screens; touch targets are at least 44px tall.
- **Switching never reloads.** A button that changes what a page shows (coin, range, pair, tab, plan) updates the page in place, with no page load and no extra Back step. See [Switching views](#switching-views).

## Tokens

Defined as CSS variables in `src/app.css` and exposed to Tailwind through `@theme`, so `bg-surface`, `text-muted`, `border-line` and so on work everywhere. The theme is set by `data-theme="dark|light"` on `<html>`.

### Colour

| Token | Tailwind | Dark | Light | Use |
|---|---|---|---|---|
| `--bg` | `bg-bg` | `#000000` | `#ffffff` | Page background |
| `--surface` | `bg-surface` | `#0d0d0f` | `#f5f8fc` | Cards, inputs, menus |
| `--surface-2` | `bg-surface-2` | `#121317` | `#eef3fa` | Row hover, pressed states |
| `--fg` | `text-fg` | `#d8eaff` | `#0d0d0f` | Primary text, icons |
| `--muted` | `text-muted` | `#8a95a3` | `#565e66` | Secondary text, labels, axes |
| `--line` | `border-line` | `rgb(216 234 255 / 14%)` | `rgb(13 13 15 / 14%)` | Card borders, dividers |
| `--line-strong` | `border-line-strong` | `rgb(216 234 255 / 22%)` | `rgb(13 13 15 / 22%)` | Buttons, inputs |
| `--accent` | `text-accent` / `bg-accent` | `#1f58f2` | `#1f58f2` | Selected state, highlight words in headings |
| `--accent-fg` | `text-accent-fg` | `#7aa2ff` | `#1f58f2` | Links and accent text on the page background |
| `--accent-soft` | `bg-accent-soft` | `rgb(31 88 242 / 18%)` | `rgb(31 88 242 / 10%)` | Selected chip/tab fill |
| `--cta` | `text-cta` / `border-cta` | `#ff4105` | `#d63a05` | Outlined primary action, active nav |
| `--up` | `text-up` | `#7aa2ff` | `#1f58f2` | Price rose |
| `--down` | `text-down` | `#ff8a5c` | `#c73700` | Price fell, off-peg warnings |
| `--chart-buy` | — | `#5b8bff` | `#1f58f2` | Buy series |
| `--chart-sell` | — | `#f2662b` | `#c73700` | Sell series |
| `--chart-ref` | — | `#8a95a3` | `#565e66` | Reference (official or mid-market) line, always dashed |
| `--chart-grid` | — | `rgb(216 234 255 / 8%)` | `rgb(13 13 15 / 8%)` | Gridlines |
| `--logo` | — | `#ffffff` | `#172bed` | Logo mark fill |

The chart colours were checked for colour-blind separation and contrast against each theme's surface. Don't add series colours without re-validating; fold extra series into small multiples or "Other" instead.

### Type

- **Sans:** Inter (stand-in for Monument), weights 400 and 500 only. Stylistic sets `ss01`, `ss02` on.
- **Mono:** JetBrains Mono 400, used for labels, eyebrows, table headers and tags. Always uppercase with wide tracking: use the `.label` utility (`text-[11px] uppercase tracking-[0.16em] font-mono`).
- **Head:** Onest 600 (`--font-head`), for three things only:
  - Main menu links: `.nav-link`, 16px, `muted`; the current page and hover in `accent-fg`.
  - Card titles that name a card's contents (the homepage highlights, Quick convert, Top headlines, …) and the label on every figure card (`Kpi`; the exchange, stablecoin, on-chain and Fear & Greed figure cards): `.card-title`, 16px, sentence case, `fg`.
  - Selector pills: `.seg` / `.seg-item`, 14px (see `Chips`).
  - Every button, dropdown button and input box: `.btn` / `.field`, 14–15px, sentence case (see `Button`).
- **Search boxes** are the exception inside a `.field`: their text and placeholder are Inter 400 at 13px, so the placeholder fits and reads at a glance.
- Headings are weight 400 with tight tracking (`tracking-[-0.03em]`). One or two words in a heading may be set in `text-accent` for emphasis — never a whole heading.
- Numbers: add `tabular-nums` (the `.num` utility).

| Role | Desktop | Mobile |
|---|---|---|
| Page title (h1) | 64px / 1.02 | 34px / 1.06 |
| Section title (h2) | 36px | 26px |
| Card title | 18–24px | 17–20px |
| Body | 15px | 14px |
| Small / meta | 12–13px | 12px |
| Label (mono) | 9–11px | 9–10px |
| Menu link, highlight card title (Onest 600) | 16px | 16px |
| Selector pill (Onest) | 14px | 14px |
| Button, dropdown button (Onest 500) | 14px | 14px |

### Space, radius, layout

- Page max width `1400px`, horizontal padding `32px` desktop / `16px` mobile.
- Vertical rhythm between sections: `48px` desktop, `24–32px` mobile. Card padding `24px` (`16px` on mobile).
- Radius: cards `16px`, tags `6px`; buttons, dropdown buttons, input boxes, search boxes, selector tracks and pills are full pills (`999px`); a multi-line text box `16px`; avatars full.
- Breakpoint: the layout switches at Tailwind's `md` (768px); grids widen again at `lg` (1024px).

## Components

All live in `src/lib/components/`. Reuse them; don't restyle them inline.

| Component | What it is |
|---|---|
| `Logo` | The Stablerate mark (SVG only, filled with `--logo`) plus the wordmark set in Inter 500. |
| `Header` | Ticker strip, logo, main nav, search, country picker, theme toggle. No log in / sign up buttons. Below `lg` the nav is not in the header: it moves to `BottomNav`. |
| `NotificationBar` | The one-line notification bar at the top (name · message · link; a brand name is set in the header menu font, Onest, bold; the wording changes, it currently reads "BovaRefill · is now on Stablerate · View profile", linking to bovarefill.com; white text on a gradient in BovaRefill's brand orange, #8a2d0b to #fe5d1f, in both themes, with View profile as a white pill button in BovaRefill orange; the colour follows whoever the bar is announcing). On every page, pinned to the top with `StickyAd` (when an ad is booked) above it; the root layout pins both and publishes their height as `--pin-h`, so anything else that pins sits under them and jumps to a section land below them. Shown since 10 Dec 2026; `SHOW_NOTIFICATION_BAR` in the component turns it off, and with it off pinned headings sit at the very top. |
| `RatesTable` (pinning) | Scrolling down, the coin bar (coins · Share · Search) and the column headings stop under the top bar, the rows scroll beneath them, and they let go once the last row has passed. Phone and computer alike. The pinned headings are a copy of the table's own (same measured widths, slid sideways with the rows on a phone); the table's own heading row stays, out of sight, for screen readers. |
| Stablecoins table (pinning) | /stablecoins uses the same pinning as `RatesTable`: the "All stablecoins" title and the column headings pin under the notification bar (`--pin-h`) while the rows scroll, and let go after the last row. The pinned headings are a measured copy slid sideways with the rows. Phones get the full table too (no short list): it slides sideways with the Stablecoin column held on the left. |
| `BottomNav` | App-style tab bar below `lg` (canvas page "Mobile menu", Option A): Rates · Convert · Markets · Stables · More, Tabler icons at 22px, 11px labels, active tab in `--cta`. More opens a sheet above the bar with Networks, Blog, API, List your platform (and Advertise when `SHOW_ADVERTISE_PAGE` is on) and the sponsored menu link; More is lit while the sheet is open or on one of those pages. Escape, the scrim or navigating closes it. A spacer keeps the footer clear of the bar. |
| `Footer` | Brand name with "Stablecoin exchange rates for every local currency." under it (no data credit), then Product / Company / Legal columns. |
| `Button` | The one button style on the site (`.btn`), drawn like a selector track so the two sit level in a row: a pill (`999px`), 1px `border-line` on `bg-surface`, Onest 500 14px in sentence case, 44px tall (40px from `md`), 16px side padding, 16px icon before the text; icon-only buttons are circles (`w-11 md:w-10 px-0`). Hover: `border-line-strong` + `surface-2`. Every button uses it as is: Table, Export CSV, Share, Save image, Copy link, Convert, Official website, Visit website, app-store links, the theme toggle, the converter's swap button, and the dropdown buttons. Don't override its font, case, size or height on a page (`btn-sm` is kept only as an alias). Variants: `cta` (orange border and text), `on` / `aria-pressed` (selected: `surface-2`, weight 600, faint shadow). A row of options to pick one from is not a row of buttons: use `Chips`. |
| `Dropdown` | The only dropdown on the site: a button that opens a list under it, in the site's style. Search box on long lists, groups, round flags and coin logos, ↑/↓ + Enter, Esc or click outside to close. Looks: `tall` (converter From / To, a 52px pill box with the name and a second line), `field` (forms, a 48px pill box, submits via a hidden input); and two drawn as `Button` with the chevron after the value: `compact` (header currency, market pickers, sort) and `button` (exchange pair). The open list keeps 12px corners. Never use the browser's native `<select>` menu. The open list always stays on screen: it measures itself when it opens (and on resize) and slides sideways to keep 8px from both edges, and it is never wider than the screen minus 16px. |
| `ProUnlock` | "Stablerate Pro" block under a cut-off table (exchange Daily OHLC, market page Table view): fades the last rows, links to pro.monierate.com. Free tables show 10 rows at most; full history and CSV export are Pro only, never a download on Stablerate. |
| `Chips` | Single-select row of pills in one rounded track (`.seg` / `.seg-item`): track `border-line`, `bg-surface`, 4px padding, 4px gap; pills Onest 14px `muted`, 30px tall on desktop and 34px on phones, so the track is 40px / 44px, the same as a `Button`; the selected pill is `surface-2`, `fg`, weight 600, with a faint shadow. Links mark the selected pill with `aria-current="true"`, buttons with `aria-pressed`. Hand-built rows (blog categories, Buy / Sell, chart type, share-image order, ad length) use the same two classes. Scrolls horizontally on mobile. Used for coin, range, peg, type and region filters. Give it both `href` (the shareable link) and `onpick` (the in-place switch); see [Switching views](#switching-views). |
| `Card` | `bg-surface border border-line rounded-2xl`. |
| `Kpi` | Label (mono), value (large, tabular), optional sub-line. Laid out in a 2-col (mobile) / 3–6-col (desktop) grid. |
| `Tag` | Small mono label in a 1px border. Use for categories, "Sample data", peg. |
| `ProviderIcon` | Exchange logo from the Monierate CDN with an initials fallback. |
| `RateChart` | Buy/sell lines, shaded spread band, dashed reference line, crosshair tooltip on hover, HTML axis labels. |
| `Sparkline` | 1.5px line, no axes, for table rows. |
| `Watermark` | The faint Stablerate logo (mark + wordmark in `--fg` at `--wm` opacity: 7% dark, 6% light) so screenshots carry our brand. `aria-hidden`, ignores clicks. Already built into `RateChart`, `StackedTimeline`, `IndexGauge`, `ConverterCard` and `RatesTable`; any new chart or platform list gets one too (charts: centred, 26px; platform lists: one every ~6 rows, 44px desktop / 26px mobile, fixed to the card; cards: 18px). Never on blog or article images, link-preview images or row sparklines. |
| `IndexGauge` | The Fear & Greed half-circle gauge: five mood bands (fear orange, greed blue), knob at the score, score and mood in the middle. `lg` on /fear-and-greed, `sm` in the homepage Highlights, `xs` in the /stablecoins highlight tile (no axis labels, to fit a Kpi-sized tile; the 18px watermark stays). |
| `Marked` | Wrap any chart or data table/list not drawn by the components above in `<Marked rows={n}>` (or `kind="chart"`) to give it the watermark. Wrap the scroll box, not the table, so the logo stays put; `top` skips the header row. An empty list gets no logo. Not for prose lists, forms, FAQs or plan tables. |
| `ShareDialog` | "Share this list" from the rates table's Share button: draws a PNG in the browser (logo, date and time, title, a line saying how the list is ordered, up to 20 rows, then the footer "Showing 21–40 of 87 platforms. All live at stablerate.co/USDT-NGN" — or "All 13 platforms. Live at …" when every one fits — and a faint logo; no data credit) and offers Save image · Share (device share sheet) · Copy link. Three buttons pick what it shows: **Where you are** (default) starts at the first row at least half in sight under the pinned headings when Share was tapped, in the table's own order (column sort and search included) with its own row numbers, and moves up near the end so it still holds 20; **Best buy** (cheapest buy first) and **Best sell** (highest sell first) rank the whole list from 1. The title says "Best" only when the image starts at row 1 of a best-price order. The column the list is ordered by is in full colour, the other grey at 75% opacity (both full when it's ordered by spread, time or name). A computer (≥ 768px) gets a wide image (# · Exchange · Buy price · Sell price), a phone the narrow card (# · Exchange · Buy · Sell); 20 rows keep the phone image about a phone screenshot's shape. The preview scrolls inside the dialog so the buttons stay in view. Pop-up on desktop, bottom sheet on mobile. |
| `Faq` | Accordion using `<details>`; first item open. |
| `Breadcrumbs` | `Home / Section / Page`, muted with the current page in `fg`. |
| `Empty` | Centred muted sentence for empty filters and missing data. |
| `FormField` | Label, input / select / textarea and inline error. 48px tall, `bg-bg`, `border-line-strong`, accent border on focus, `text-down` for errors. Required fields get an orange `*`. |
| `AdBanner`, `StickyAd`, `SponsoredLink` | Ad slots. Render nothing unless an ad is booked in `src/lib/data/ads.json`, or the page is opened with `?ad=<slot>` (shows a sample, outlined in dashed accent; the Advertise page opens this in an `AdPreviewDialog` pop-up; that page is hidden, a 404, while `SHOW_ADVERTISE_PAGE` in `src/lib/ads.ts` is false). Always labelled Sponsored / Ad; links use `rel="sponsored"`. Banners: 970 × 90 desktop, 320 × 100 mobile. |
| `Honeypot`, `Turnstile` | Spam protection for every public form: a hidden field bots fill in, plus Cloudflare Turnstile when its keys are set. |

## Charts

- One y-axis only. Two measures with different scales go in two charts.
- Lines are 2px; sparklines 1.5px; reference lines dashed `4 4`.
- Buy is always `--chart-buy`, sell always `--chart-sell`, reference always `--chart-ref` dashed.
- Every chart with two or more series has a legend; axis labels are HTML, not SVG text, so they stay crisp when the SVG stretches.
- Every line or area chart gets a crosshair tooltip; bars get per-bar tooltips.
- Provide a table alternative (Table view toggle or a table below) for anything that matters for decisions.

## Switching views

Coin, currency pair, time range, tab, sort and plan buttons switch what the page shows. They must feel instant and must not behave like new pages:

- **No page load.** A plain click swaps the data on the page. It never navigates to a new page, so the header, scroll position and focus stay where they are.
- **No extra history.** The address updates with `replaceState`, so a copied link opens the same view. Back leaves the page; it doesn't step through every button pressed.
- **Already loaded, or loaded ahead.** If the page already holds the data (a range that slices loaded history), switch with no request. Otherwise fetch it from a small JSON endpoint under `src/routes/data/` and preload the neighbouring options in the background once the page has settled. Re-preload after each switch.
- **Real links underneath.** Each control keeps an `href` with the full query, so new tabs, shared links and visitors without JavaScript still work. Ctrl/⌘/Shift/middle clicks follow the link; only plain clicks switch in place. Turn off SvelteKit's hover preload on these links (`data-sveltekit-preload-data="off"`).
- **Show progress.** While a switch waits for data, fade the affected section (`opacity-40`, `aria-busy`); keep the old numbers until the new ones arrive. If the request fails, fall back to a normal page load.
- **Effects that update the address** must track only the values that make up the address (pair, amount). Remember the last address in a plain variable and call `replaceState` inside `untrack`; an effect that reads `page.url` or `page.state` re-runs on its own `replaceState` and freezes the page.
- **A picker on one page changes that page only.** The market page's picker changes its own address (`/markets/COIN-MARKET`); it never changes the site currency (header, cookie). Only the header picker does, and on a market page it also moves the page to the same coin in the new market.
- **The header currency picker switches in place where the page can** (homepage, `/COIN-LOCAL`, market pages). The page registers how with `switchCurrencyHere()` from `src/lib/site-currency.svelte.ts`. Hovering, pressing or keying to a currency in the picker preloads it (Dropdown `onpreview`), so the switch is usually instant. After the switch the header reads `siteCurrency` until the next navigation brings fresh layout data. `/` stays `/`, since it shows the visitor's own pair; `/USDT-NGN` moves to `/USDT-GHS`.
- **Market page addresses** are `/markets/COIN-MARKET` in upper case (`/markets/USDT-NGN`), built with `marketPath()` in `src/lib/markets.ts`. The coin is never a query parameter there; only the range is (`?range=7D`, left out for 30D). `/markets` opens the visitor's own pair, and the old `/charts?coin=…&market=…` links redirect permanently.
- **No `?coin=` in any address or link.** Each coin and currency's rates table has its own address, `stablerate.co/USDT-NGN` (and `/USDC-GHS`, `/BTC-NGN`, …); `stablerate.co` itself shows the visitor's own pair. Coin buttons move the address there in place, the share link and the sitemap use it, and old `/?coin=…&cur=…` links redirect to it. Links to exchange pages keep `?cur=` only and carry the coin as `data-coin`, which the root layout saves as the visitor's coin on click (stablecoins only).
- **When the server must reload** (the currency picker on other pages, the converter's pickers), use `goto(url, { replace: true, reset: false })` so it still adds no Back step and keeps the scroll position.
- **Show that a server reload is running** (canvas page "Loading states"). Wrap the work in `track()` from `src/lib/loading.svelte.ts`. Until it settles, the layout shows the top loading bar, fades everything under the header to 50% (`aria-busy`, clicks paused) and snaps it back when the new numbers arrive. The picker's button shows the spinner (Tabler `loader-2`, `accent-fg`) in place of its flag (Dropdown `loading`). The 3px cobalt top bar also shows on every page navigation. It appears after 150 ms, so fast loads don't flash.

Build it with `src/lib/inplace.ts`: `loader()` (fetch once, `seed` with the server's data, `preload` the rest), `setQuery()` / `setUrl()` (update the address's query, or the whole address, without a history entry) and `savePref()` (remember the visitor's coin or currency). The homepage coin buttons, `/markets/COIN-MARKET`, exchange pages and the stablecoin chart are the reference implementations.

## Forms

- One outlined `btn-cta` submit button per form, full width inside a `card`.
- Validate on the server (SvelteKit form actions) and show errors next to the field; keep what the person typed.
- After sending, replace the form with a short confirmation that says what happens next and gives the email address.
- Requests are saved to the `leads` table (and optionally posted to `LEADS_WEBHOOK_URL`). Never collect passwords or payment details in our own forms.

## Content and voice

- Plain words: "Buy price", "Sell price", "Spread", "Best place to buy". No jargon without a tooltip or FAQ entry.
- Say where numbers come from: rates from Monierate, market caps and supply from CoinGecko.
- Every page with prices carries "For information only, not financial advice."
- Missing data shows "—" and, where useful, an `Empty` message. Never invent a number.
- Blog covers and other editorial banners follow [docs/banner-guide.md](docs/banner-guide.md): a cut-out photo on the light "Ice morning" gradient, with at most four words in block labels. They are made with `scripts/banners/`. They are the one place a gradient is allowed.

## Data sources (for reference when designing)

- **Monierate:** local-currency stablecoin rates per exchange, pair summaries, composite index, history, volatility, spread analysis, exchange profiles. Coverage is read from `/rates/markets.json`, never hard-coded.
- **CoinGecko:** stablecoin prices in USD, market cap, supply, chains, peg history.
- **Converter (Monierate first, CoinGecko second; `src/lib/server/convert.ts`):** the exchanges' average where exchanges quote the pair, else Monierate's market rate through the dollar. A coin Monierate doesn't price (the profiled stablecoins in `stablecoins.json`, and the crypto in `CRYPTO` in `src/lib/currencies.ts`) takes CoinGecko's dollar price, and the source line says so ("DAI price from CoinGecko"). A pair Monierate can't price, or while it's down, uses CoinGecko alone ("Market rate · CoinGecko"). Wherever CoinGecko prices both sides, the "Both sources" box under the result shows its price and how far it is from the main one (canvas: Converter boards).
- **CoinGecko on-chain (GeckoTerminal):** DEX pools, 24-hour buys and sells per pool, supply per chain, holders (paid). Used by the stablecoin page's "supply and demand on-chain" section; method in `docs/stablecoin-onchain.md`. Buys and sells are of a pool's base token, so read them from the coin's side.
- **Maintained files:** `src/lib/data/stablecoins.json` (issuer, where it's based, backing, links) and `src/lib/data/exchanges.json` (profile extras: payment methods, FAQ).
- **Blog:** Markdown files in `src/content/blog/`.

## Adapting to the screen

Every page has to work at any width, not only at the two board sizes (390 phone, 1440 computer). The boards set the sizes at their ends; in between, things scale.

- **Headings scale with the screen.** Big type is one fluid size, not a phone size that jumps to a computer size at `md`: `text-[length:clamp(A,calc(…vw),B)]`, A at 390px wide, B from 1280px, a straight line in between (A = the phone board's size, B = the computer board's). Use it for anything 20px and up.
- **Figures shrink to fit, never get cut.** A big number in a card (key figures, index stats) uses `.fit` inside a `.fit-box` card (app.css), with `--n` = its length and `--fit-max` = its designed size. It shows at the designed size when it fits and only gets smaller when the card is narrow, down to 15px.
- **Words wrap, they are not cut.** No `truncate` on names, labels or the line under a figure: let them take a second line (`leading-snug`). Keep `truncate` only where one line is the design and the full text is shown elsewhere (e.g. a single-line dropdown button).
- **Grids step down before they squeeze.** Add columns only when each column still fits its content (e.g. currency lists: 2 → `lg:` 3 → `xl:` 4).
- **Wide tables slide sideways** inside their card, first column held on the left, headings pinned (see `RatesTable`, Stablecoins table). The page itself never scrolls sideways.
- **Check** at 360, 390, 600, 768, 1024, 1280 and 1440: nothing cut off with "…", nothing wider than the screen.

## Adding a page — checklist

1. Mock it up on the canvas (web + mobile, dark + light) and get approval first.
2. Use `Header`/`Footer` from the root layout and `Breadcrumbs` at the top.
3. Build from tokens and existing components; no raw hex values.
4. Check it at 390px and 1440px in both themes, and at the widths in between ([Adapting to the screen](#adapting-to-the-screen)): nothing cut off, nothing wider than the screen.
5. Every interactive control is a real `<button>`/`<a>` with a visible focus ring and an accessible name.
6. Every coin, range, pair, tab or filter control switches in place ([Switching views](#switching-views)). Before shipping, click each one and check: no page load, the address updates, and Back leaves the page.
7. SEO: the page uses `Seo` (`src/lib/components/Seo.svelte`) instead of its own `<title>`/meta tags: a title with the words people search for ("USDT to Naira rate today: live USDT/NGN prices"), a description under 160 characters that says the price is live and updated every 2 minutes, a canonical address from `canonical()` in `src/lib/seo.ts` (path plus only the query keys that change what the page is about), and schema.org data where one fits. **Never put live figures (rates, prices, amounts) in titles, descriptions, structured data or `llms.txt`**: search engines and AI tools should send people to the page for the current price, not quote a stale one. Wrap blocks of live figures in `data-nosnippet`. Pass `faq` only when its answers have no live figures. If the page has its own address worth finding, add it to `src/routes/sitemap.xml` in exactly its canonical form, and to `src/routes/llms.txt` if AI assistants should know it. Pages not worth indexing (search, errors) pass `noindex`.
