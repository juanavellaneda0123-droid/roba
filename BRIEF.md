# Rob@ website: design brief (v1)

Shared brief for every agent working on the Rob@ site. Read it in full before you start.

## The client

- **Name:** Rob@ (said "Roba"). Always written `Rob@`. In wordmarks and giant type it may be set
  in caps as `ROB@`.
- **What it sells:** a creative studio that makes **content, video edits, marketing videos and
  campaigns** for businesses.
- **The promise (from the sitemap):** fast first cuts and **unlimited redos**. A turnaround of
  "48h" is a placeholder: mark it `data-assumed`.
- **Brand colour:** `#b5343a` (Rob@ red). It is the only accent.
- **Site plan:** `/home/juarchy/Work/Rob@/sitemap.html` defines 3 pages (Landing, Work, Contact)
  and the scenes on each. Follow its structure and copy ideas, but **not its dark look**. The
  look comes from the references below.

## The three references (the user chose these)

Captured screenshots are in `/home/juarchy/Work/Rob@/references/style/`
(`yard-*.jpg`, `atypikal-*.jpg`, `aino-*.jpg`). Look at them.

1. **LAYOUT: YARD, https://www.yard.me/works.** This is the main reference; the user said
   "the page will be really short, practically three pages, so I like the layout of YARD".
   - Light, calm ground (about `#EFF0EE`) and near-black ink. Lots of empty space.
   - A **giant wordmark top-left** (about 8–9vw tall) with a small circular emblem beside it.
   - A **stacked small-caps nav list** under the wordmark (WORK / SERVICES / CONTACT), with the
     current page in ink and the others greyed.
   - A **fixed top-right bar**: a city or place, a **live clock**, and a "●●● PLAY REEL" control
     (where YARD has "●●● INITIATIVES").
   - **Giant uppercase motto lines scattered across the screen**, offset, some bleeding off the
     edge, with an arrow glyph (YARD: "BE THERE / → DO GOOD / SPEAK RIGHT"), plus a small
     uppercase paragraph.
   - **Work listing:** filters in 3 columns ("ALL PROJECTS (n)" / CURATION / TAGS with counts),
     then one row per project: big title left, year, client, and "(N°5 / 7)" right. Under it is
     a **horizontal strip of square images edge to edge**, then "SEE PROJECT →".
   - One type family (a neo-grotesk set in **regular weight** for the giant type, not bold),
     with tight tracking, uppercase and small body caps.
   - **Footer:** a hairline, the giant wordmark repeating as a marquee, 4 link columns, and a
     tagline marquee along the bottom edge.
2. **IMAGERY AND HOW IT IS SHOWN: Atypikal, https://atypikal.co/**
   - A full-bleed campaign film or still with **giant type set vertically** over it
     (Atypikal: "NOT THE SAME").
   - Each project is a **collage**: photos layered and slightly rotated over **torn-paper
     backings in the brand colour** (Rob@ red `#b5343a`), polaroid and film-strip frames, a
     sticker or label, a scribbled signature, and a thin vertical split line.
   - A side index of dots with short project codes (e.g. `Q1/F26`).
   - The photography is bold and saturated campaign imagery: flash, night, people, product,
     street.
3. **MOTION: the ASCII animations of Aino, https://aino.agency/work**
   - Images and text are drawn as **ASCII/monospace glyphs** that resolve into the real picture
     or word. There is an ambient ASCII field that reacts to the cursor, and a scramble on
     hover. Aino's nav and metadata use a monospace face.
   - Our twist: `@` is the densest glyph in the ASCII ramp, and glyphs can be ink or Rob@ red.

## Design rules

- **Colour tokens:** ground `#EFF0EE`, ink `#141414`, muted `#8A8B87`, line `#141414` at
  hairline, red `#b5343a`, paper white `#FFFFFF` for photo frames. Use red sparingly: the `@`,
  active states, the torn paper, the CTA block and ASCII accents.
- **Type:** one neo-grotesk close to PP Neue Montreal (free, e.g. from Google Fonts or
  self-hosted; the site builder picks it) plus one monospace for metadata and ASCII. Giant
  display type is sized in `vw` with `clamp()`.
- **Language:** English for this version (keep copy in one place so a Spanish version is easy
  later).
- **Place and clock:** there is no confirmed city. Show "REMOTE · WORLDWIDE" plus a live clock in
  the visitor's own time. Keep it in one constant so the real city can be dropped in.
- **Contacts:** `hello@roba.example` and a WhatsApp link to a placeholder. Both are marked
  `data-assumed` and kept in one constant.
- **Projects are placeholders.** Rob@ has not supplied real work yet, so use these 4 invented
  projects and mark them in comments as placeholders to replace with real client work:

  | slug | Title | Client (invented) | Service tag | Year |
  |---|---|---|---|---|
  | `diablita` | DIABLITA LAUNCH | Diablita Hot Sauce | Campaigns | 2026 |
  | `night-run` | NIGHT RUN | Pace Club | Marketing videos | 2026 |
  | `dos-leches` | SUMMER IN 30 SECONDS | Dos Leches Heladería | Content | 2025 |
  | `luna-verde` | LUNA VERDE LIVE | Luna Verde (artist) | Edits | 2025 |

- **Accessibility and speed:** respect `prefers-reduced-motion` (no scramble or ASCII animation;
  images show directly). Every image has alt text, keyboard focus is visible, and nothing
  scrolls horizontally at 390px. Video is `autoplay muted loop playsinline` with a poster.

## Folder layout and contracts between agents

```
/home/juarchy/Work/Rob@/
  BRIEF.md                 this file
  sitemap.html             the site plan (do not edit)
  references/              style references (do not edit)
  brand/                   LOGO agent: masters, variants, board
  site/                    SITE agent owns the pages
    index.html  work.html  contact.html
    assets/brand/          LOGO agent writes the final SVGs here
    assets/js/ascii.js     ASCII agent owns this
    assets/css/ascii.css   ASCII agent owns this
    assets/img/...         imagery (stand-ins now, generated images later)
```

**Brand files** (the LOGO agent delivers them; until then the SITE agent may put simple
temporary SVGs at the same paths):
- `site/assets/brand/wordmark.svg`: the ROB@ wordmark. Uses `currentColor` for the letters, and
  the `@` carries `class="at"` so CSS can colour it red.
- `site/assets/brand/emblem.svg`: a small circular mark (like YARD's circle beside the
  wordmark), `currentColor`.
- `site/assets/brand/favicon.svg`.

**ASCII module** (the ASCII agent delivers it; the SITE agent only uses the attributes and never
edits these files). It loads with `<link rel="stylesheet" href="assets/css/ascii.css">` and
`<script src="assets/js/ascii.js" defer></script>`, auto-inits on DOMContentLoaded, and exposes
`window.RobaASCII.init(rootEl)` for content added later (for example the project overlay).
Without the script, or with reduced motion, everything shows normally.
- `data-ascii="image"` on an element that wraps one `<img>` (or `<video>` with a poster): draws
  it as ASCII glyphs on a canvas, which resolve into the real image when it enters the viewport.
  A short re-scramble plays on hover. Options: `data-ascii-color="ink|red"`,
  `data-ascii-density="<cell px>"`.
- `data-ascii="text"`: the text scrambles in through random glyphs when it enters view and
  again on hover. The real text stays in the DOM for screen readers.
- `data-ascii="field"`: fills the element with an ambient ASCII field that reacts to the cursor
  (repel or ripple). Used behind the preloader and the contact headline.
- `data-ascii="counter"` with `data-from`, `data-to` and optional `data-pad`: a rolling
  slot-machine number. Triggered when it enters view, or by `RobaASCII.play(el)`.
- `RobaASCII.preloader(el, {onDone})`: the 00→100 ASCII preloader, shown on the first visit only.

**Imagery file names** (the SITE agent references exactly these paths and fills them with
stand-in photographs now; generated images replace them later at the same path and size):
- `site/assets/img/hero/reel-poster.jpg`: 16:9, 2560×1440. The showreel poster.
- `site/assets/img/hero/reel-alt-1.jpg` and `reel-alt-2.jpg`: 16:9, used by "Redo this hero".
- `site/assets/img/work/<slug>/cover.jpg`: 16:9, 2400×1350.
- `site/assets/img/work/<slug>/01.jpg` to `04.jpg`: 1:1, 1200×1200 (the YARD strip and the
  Atypikal collage).
- Videos are optional later: `site/assets/video/reel.mp4` and `site/assets/video/<slug>.mp4`.
  Until they exist, use the poster and a "▶ Play reel" button that opens an overlay with the
  poster and a "reel coming soon" message.
