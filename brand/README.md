# Rob@ — wordmark & emblem

**The idea.** The bowl of the @'s "a" is filled solid: a record light. Rob@'s name ends in a camera
that is always rolling, and the ring around it is the take that loops until it's right (unlimited
redos). The R, O and B stay quiet and neo-grotesk, so the red @ carries the whole brand. The emblem
is the same @ with its ring closed into a seal, and it doubles as the favicon.

Board: `board.png` (concepts + chosen direction) · Tests: `test-sheet.png` (16 px, one colour,
reversed, blur) and `tests/preview-sheet.png` (the skill's full test sheet).

## Files

| Path | What |
|---|---|
| `masters/robat-wordmark.svg` | ROB@ in ink with the red @ (`class="at"`), tight box, 934 × 256 |
| `masters/robat-lockup.svg` | Wordmark + emblem (the YARD pairing), 1029 × 256 |
| `masters/robat-emblem.svg` | Emblem, regular cut (thin ring), ink ring + red core |
| `masters/robat-emblem-small.svg` | Emblem, small-size cut (heavier ring, bigger core) for anything under 24 px |
| `masters/robat-favicon.svg` | Small-size cut on a light disc (#EFF0EE) |
| `masters/robat-at.svg` | The @ on its own |
| `variants/robat-{wordmark,lockup,emblem}-{ink,red,reversed,reversed-mono,white}.svg` | One-colour ink, one-colour red, reversed (ground letters + red @, for ink grounds), reversed one-colour (ground), paper white |
| `png/` | Wordmark, lockup and reversed wordmark at 2400 px wide; emblem at 1024; favicon at 16, 32, 48, 180 and 512, and `favicon.ico` (16/32/48) |
| `concepts/` | The three round-1 directions (A REC, chosen · B Redo loop · C Play) |
| `../site/assets/brand/` | Web files: `wordmark.svg`, `emblem.svg`, `emblem-small.svg`, `favicon.svg` |

All files are outlined paths: no `<text>`, rasters, filters, masks or strokes. They pass the skill's SVG audit at
100/100.

## Clear space

Let **x** be the diameter of the @'s solid core (≈ 0.4 × the wordmark's height). Keep x clear on every
side of the wordmark or lockup. Around the emblem alone, keep ¼ of its diameter.

## Lockup

The emblem is 30 % of the wordmark's height, top-aligned with the top of the @ (the O and @ overshoot line),
with a gap of 7 % of the wordmark's height. On the site the wordmark is about 8–9vw tall, so the emblem is about
2.5–2.7vw.

## Minimum size

| Asset | Digital | Print |
|---|---|---|
| Wordmark / lockup | 16 px tall | 6 mm tall |
| Emblem, regular cut | 24 px | 8 mm |
| Emblem, small-size cut / favicon | 16 px | 5 mm |

Below 24 px always use the small-size cut (`emblem-small.svg`). The regular cut's thin ring greys out at 16 px.

## Colour

| Name | HEX | RGB | CMYK (approx.) | Use |
|---|---|---|---|---|
| Rob@ red | `#B5343A` | 181 52 58 | 0 71 68 29 | The @ only (and the emblem's core) |
| Ink | `#141414` | 20 20 20 | 0 0 0 92 | Letters, emblem ring |
| Ground | `#EFF0EE` | 239 240 238 | 0 0 1 6 | Default background; reversed letters |
| Paper | `#FFFFFF` | 255 255 255 | 0 0 0 0 | Photo frames, print |

Approved: ink + red @ on ground or paper · reversed (ground + red @) on ink · one colour in ink, red, ground or
white. On a red ground (the CTA block) use the one-colour ground version. Red on ink is 3.1:1, which is fine for a
mark at display size, so the reversed version keeps the red @. Never recolour the letters red with an ink @, never
outline, stretch, rotate or re-track the word, and never put the full-colour version on a photo without a calm
area behind it.

## Web notes

- `wordmark.svg`: letters use `currentColor`; the @ is `<path class="at" fill="#b5343a">`. Inlined, the
  letters follow the CSS `color` and the @ stays red. To recolour the @, set `fill` (not `color`) on `.at`, e.g.
  `.cta .at { fill: currentColor }` for a one-colour mark. As an `<img>`, it shows black letters with the red @.
- `emblem.svg` and `emblem-small.svg` are one `currentColor` path.
- `favicon.svg` carries its own light disc, so it holds on dark tab bars. Use it as `<link rel="icon"
  href="assets/brand/favicon.svg" type="image/svg+xml">`, with `brand/png/favicon.ico` and `favicon-180.png`
  (apple-touch-icon) as fallbacks if you need them.

## Type and licence

R, O and B are Inter Display Regular (Rasmus Andersson, SIL Open Font License, which allows logo use), outlined,
tracked −2 %, with the R's leg redrawn to a true 60°. The @ is drawn from scratch. A free stand-in for PP Neue
Montreal: if the site sets text in a different neo-grotesk, the wordmark still sits well because it is a fixed
outline. This is not a trademark search: run one before registering the mark.
