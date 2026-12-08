# Banner design guide

How Stablerate blog covers (and any other editorial banner) are made. The kit lives in `scripts/banners/`. Every cover in `static/blog/` was made with it.

The style follows an editorial-thumbnail look: a real person, cut out, on a pale gradient, with one or two words in heavy block labels. It should feel realistic, grab attention in a feed, and still look calm, never crammed.

## The idea in one line

**One face, one feeling, at most four words.** The face carries the emotion, the label carries the topic, and the gradient keeps everything calm and on-brand.

## Canvas

- **1200 × 630**, JPG, about 40–90 KB. The same file is the post cover, the link preview (Open Graph) and the image in structured data.
- **Safe zone: x 215–985.** The site crops covers to 16:9, 16:10 and, on the blog list, an almost square thumbnail. Labels, flags and coins go inside the safe zone. Faces go inside it or, at most, cross the right line by a little. Only the logo, halos and atmosphere sit outside.
- Render with `--guides` to see the safe zone (red dashed lines).

## Background: the "Ice morning" gradient

Every banner sits on the same light gradient, built only from Stablerate's colours:

| Layer | Value | Job |
|---|---|---|
| Base | `linear-gradient(160deg, #f3f7ff 0%, #e5eeff 48%, #d3e3ff 100%)` | Ice-white to the brand's ice blue (`#d8eaff`), top left to bottom right |
| Light | white radial at the subject (`--glow-x`, default 60%) | A soft spotlight that lifts the subject |
| Cool corner | `rgb(200 220 255 / 0.7)` radial, top left | Depth behind the logo |
| Warm corner | `rgb(255 214 196 / 0.55)` radial, bottom right | A faint sunrise, the brand orange at a tenth of its strength |

**Why this gradient:**

- **Blue means trust and calm.** That is the promise of a stable coin and an honest rate site. Pale blue says it without the coldness of a saturated corporate blue.
- **The white centre light means clarity.** It reads as "nothing hidden", and it makes the cut-out look lit, not pasted.
- **The warm corner keeps it human.** Money pages in pure blue feel clinical. A hint of peach adds optimism (a morning, a fresh start) and echoes the orange call to action.
- **It is easy on the eyes.** The stops are close in lightness, so the gradient never competes. Faces and labels carry all the contrast. Ink text on it is about 16:1, and white on the cobalt label is about 5:1.

Never change the gradient per banner. Only move the light (`--glow-x`) to sit behind the subject.

## Colour roles

| Colour | Hex | Use on a banner |
|---|---|---|
| Cobalt | `#1f58f2` | The main label: a neutral word or the topic (ONE PLACE, STABLE?, RATES API, the country name) |
| Green | `#089981` | Gain, the buying side, the upbeat side of a pair (BUY, GREED) |
| Red | `#f23645` | Loss, warning, the selling side, the sceptical question (SELL, FEAR, NEW PRICE?, IT DEPENDS) |
| Ink | `#0d0d0f` | A neutral label that sets up the punchline (SAME COIN, EVERY RATE) |
| White | `#ffffff` | A small kicker label above the main one (WHERE TO BUY USDT) |
| Mark blue | `#172bed` | The logo mark only |

Green and red are the site's candlestick colours (`--candle-up` and `--candle-down` in light mode). **Banners are the one place they are used this way.** On the site itself, up and down stay blue and orange for colour-blind readers. A banner never relies on colour alone, because the word says it. Never put green and red labels in the same banner unless they are a pair of opposites (BUY/SELL, GREED/FEAR). The orange call-to-action colour is not used on banners.

## Type and labels

- **Font:** Onest 800, uppercase, tracking −0.025em, line height 0.98. The logo wordmark is Inter 500, and code is JetBrains Mono 500.
- **Labels are solid blocks.** White text on cobalt, green, red or ink, or ink on white, with a soft shadow in the label's own colour.
- **Sizes:** `lg` 88px (one word), default 76px, `md` 60px (long words such as SOUTH AFRICA), `sm` 44px (a kicker line).
- **Words:** one or two labels, **four words at most** in all, plus an optional kicker. A question or a contrast works best ("STABLE? / IT DEPENDS", "SAME COIN / NEW PRICE?", red "FEAR" vs green "GREED").
- **Never the article title.** The label is the hook; the title sits beside the image on the site.
- **No live figures.** No rates, prices, percentages or scores, not even made-up ones, because they date and get quoted. This follows the same rule as the SEO copy.

## Photography

**Sources.** Use free-licence photos only. Unsplash (standard licence, not Unsplash+) is the default, and Pexels is the alternative. Open the photo's own page and check its licence before use: no Unsplash+ badge, and not "Sponsored" stock that links to a paid site. Record the photographer in [Photo credits](#photo-credits). No AI-generated people.

**What to pick:**

- One person, waist-up or head-and-shoulders, with a **strong, readable expression**: delight, doubt, shock, worry, glee. A neutral portrait is not enough.
- A clean or simple background, which makes the cut cleaner.
- People who look like the market the article is about (a guide for Ghana shows someone who could be in Accra). General topics use a mix across the series.
- Hands that do something: pointing, holding a phone, holding cash, a shrug.
- Never a real public figure, never a person shown as endorsing Stablerate, and never a quote put in a pictured person's mouth.

**Cutting out.** `scripts/banners/cutout.swift` uses Apple's Vision subject lift (macOS 14+), which needs nothing installed:

```sh
swiftc -O scripts/banners/cutout.swift -o /tmp/cutout
/tmp/cutout photo.jpg cut.png
```

Then save the cut to `scripts/banners/cutouts/<what-it-shows>.webp`, at a height of 1400px or less and WebP quality 88.

**Edges.** A cut-out is anchored to the bottom of the canvas. Where the original photo cropped the person, do one of the following:

- let that edge run off the canvas (the right arm on *What is Stablerate*), or
- for a top crop, run the subject the full height (*How Stablerate gets its rates*), or
- fade it into the gradient with `fade-b`, `fade-l` or `fade-r`.

A hard, straight cut must never show in the middle of the canvas.

**Lift.** Every subject gets the cobalt-tinted drop shadow from `.cut`, plus a white `.halo` behind it. Nothing else: no outlines, no glow rings and no colour grading.

## Composition patterns

Pick one per banner.

| Pattern | Layout | Used on |
|---|---|---|
| **A. Hero + label** | Subject right, labels left, overlapping the subject's edge | What is Stablerate, How Stablerate gets its rates |
| **B. Duel** | One subject between two labels, or two subjects with one label each, as opposites | Buy and sell rates, Fear & Greed |
| **C. Subject + prop** | Subject plus one object that names the topic: a coin, banknotes, a one-line code card | What is a stablecoin, Price API |
| **Series** | Fixed template for a run of posts: the subject right; flag and USDT coin top left; white kicker; country name in cobalt | Where to buy and sell USDT (Nigeria, Ghana, Kenya, South Africa) |

**Props:**

- Coin icons (`coin-usdt.png`, `coin-usdc.png`, from CoinGecko) and round flags from `static/flags/`.
- Banknote cut-outs.
- At most one `.card`: one line of code or UI, never a figure.
- Three props at most. Third-party logos (exchanges, apps) only when the article is about that company, from its official kit.

**Logo.** It sits top left on every banner, at the same size and place. The render script adds it, so a cover file never draws it.

## Making a banner

1. Write the hook: one feeling, at most four words.
2. Find the photo (see Photography), check its licence, cut it out and add it to `scripts/banners/cutouts/`.
3. Copy the closest file in `scripts/banners/covers/` to `covers/<post-slug>.html`. The file name must match the post's slug. Change the subject, labels and positions.
4. Preview with the safe zone: `node scripts/banners/render.js <post-slug> --guides`. This writes to `scripts/banners/preview/`, which is not committed.
5. Render: `node scripts/banners/render.js <post-slug>`. This writes `static/blog/<post-slug>.jpg`. Set `cover: /blog/<post-slug>.jpg` in the post.
6. Check it at thumbnail size: are the face and the label still readable at 200px wide?

Run `node scripts/banners/render.js` with no slug to re-render every cover. Do this after any change to `banner.css`. It needs Google Chrome (or set `CHROME=`) and loads the fonts from Google Fonts.

## Checklist

- [ ] One person with a strong expression, from a free-licence photo, credited below
- [ ] At most four words in labels (plus an optional kicker), cobalt first; green for gain or buying, red for loss, warning or selling
- [ ] No figures, rates or scores
- [ ] Labels, flags and coins inside x 215–985; face inside or just past the right line
- [ ] No hard cut edge inside the canvas
- [ ] Standard gradient, light moved behind the subject
- [ ] Three props or fewer; logo top left (added by the script)
- [ ] File is 1200 × 630, under 100 KB, named after the post slug

## Photo credits

All from Unsplash, under the Unsplash licence. Coin icons are from CoinGecko; USDT and USDC are trademarks of Tether and Circle.

| Cut-out | Photographer | Photo |
|---|---|---|
| man-pointing-phone | wakky Paul | https://unsplash.com/photos/a-man-holding-a-smart-phone-and-pointing-at-it-IPKdZ2lPMo8 |
| man-cash-pointing-up | Rifki Kurniawan | https://unsplash.com/photos/a-man-holding-a-bunch-of-cash-and-a-peace-sign-I6zFdcfRtAc |
| woman-shrug-phone | Ninthgrid | https://unsplash.com/photos/a-woman-holding-a-cell-phone-in-her-right-hand-LLQY1s8HyYY |
| man-sceptical | Alexey Demidov | https://unsplash.com/photos/a-man-with-a-surprised-look-on-his-face-_Uh9ZE6ORQE |
| man-worried | Maiye Jeremiah | https://unsplash.com/photos/a-man-in-a-black-shirt-is-holding-his-head-5itE3YjbHbs |
| man-ecstatic | Timothy Dykes | https://unsplash.com/photos/man-in-green-crew-neck-shirt-smiling-yd4ubMUNTG0 |
| man-arms-crossed | Christoph Aigner | https://unsplash.com/photos/a-smiling-man-with-arms-crossed-on-gray-background-vhj1DvszLZU |
| man-kaftan-phone | Micheal Ogungbe | https://unsplash.com/photos/a-man-with-a-beard-and-glasses-holding-a-cell-phone-to-his-ear-BbcYuLpSO98 |
| woman-ankara-phone | Ahmed Nasiru | https://unsplash.com/photos/a-woman-holding-a-cell-phone-in-front-of-a-pink-background-Sl-LrWJNXV8 |
| man-jacket-phone | proudlyswazi | https://unsplash.com/photos/man-in-blue-jacket-holding-a-smartphone-outdoors-CCEolCaJzAo |
| woman-delighted | Wadi Lissa | https://unsplash.com/photos/woman-wearing-teal-shirt-with-hands-on-face-PnCTTH_mmYg |
| cash-rolls-usd-naira | Kingsley Mkpandiok | https://unsplash.com/photos/rolled-currency-bills-with-rubber-bands-Po--XdMoSis |
| dollar-fan (spare) | Blogging Guide | https://unsplash.com/photos/person-holding-fan-of-us-dollar-bill-TH4fII_mE_4 |
