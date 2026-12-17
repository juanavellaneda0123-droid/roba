/* Rob@ site content: the one place for shared copy, contacts and project data.
   A Spanish version later: copy this file to content.es.js, translate the strings, and point
   the Spanish pages at it. Page-specific copy lives in each page's HTML.

   PLACEHOLDERS (replace before launch):
   - PLACE: no confirmed city yet (BRIEF.md). Drop the real city in PLACE.label.
   - EMAIL and WHATSAPP: stand-ins on .example / without a number, marked data-assumed on the page.
   - FORM_ENDPOINT: empty = no backend. See contact.html for where to wire a form service.
   - PROJECTS: invented placeholder projects from BRIEF.md. Replace with real client work.
     Turnaround and revision counts are placeholders too (data-assumed on the page). */
(function (root) {
  var ROBA = {
    PLACE: { label: 'Remote · Worldwide', timeZone: null /* null = the visitor's own time */ },
    REEL_READY: true,
    EMAIL: 'hello@roba.example',
    WHATSAPP: 'https://wa.me/?text=' + encodeURIComponent('Hi Rob@, I have a video project.'),
    FORM_ENDPOINT: '', // e.g. 'https://formspree.io/f/xxxxxx' once a form service is set up
    TURNAROUND: '48h', // placeholder turnaround (BRIEF.md): marked data-assumed wherever shown
    SERVICES: ['Content creation', 'Video editing', 'Marketing videos', 'Campaigns'],
    TAGS: ['Campaigns', 'Marketing videos', 'Content', 'Edits'],
    HEADLINES: [
      ['Fast first cuts', 'unlimited redos'],
      ['Cut it fast', 'then redo it'],
      ['Make it loud', 'make it again']
    ],
    PROJECTS: [
      /* placeholder project: replace with real client work */
      { slug: 'diablita', title: 'Diablita Launch', client: 'Diablita Hot Sauce', tag: 'Campaigns', year: 2026,
        code: 'Q1/F26', service: 'Campaign', revisions: 9,
        lede: 'A launch campaign for a new hot sauce: one 30-second spot, six cutdowns for Reels and TikTok, and the stills for the shelf.',
        deliverables: ['Campaign', 'Spot', 'Cutdowns', 'Stills'],
        alt: {
          cover: 'A crowded night market by a red food truck, a woman biting a taco beside a hot sauce bottle',
          '01': 'A hot sauce bottle on ice surrounded by red chillies',
          '02': 'Friends laughing over plates of tacos at a night market table',
          '03': 'A red chilli dripping sauce against a dark ground',
          '04': 'A model in red holding up a bottle of hot sauce at night'
        } },
      /* placeholder project: replace with real client work */
      { slug: 'night-run', title: 'Night Run', client: 'Pace Club', tag: 'Marketing videos', year: 2026,
        code: 'Q2/F26', service: 'Marketing video', revisions: 6,
        lede: 'A marketing film for a running club that trains after dark: a 60-second hero film and a 15-second cut for paid social.',
        deliverables: ['Marketing video', 'Hero film', 'Paid social'],
        alt: {
          cover: 'Runners in red crossing an overpass at night above streaks of traffic light',
          '01': 'A crew of runners in red crossing a street at night',
          '02': 'Running shoes splashing through a puddle on wet tarmac',
          '03': 'The crew stretching beside a concrete pillar under a bridge',
          '04': 'Portrait of a runner in a red vest at night'
        } },
      /* placeholder project: replace with real client work */
      { slug: 'dos-leches', title: 'Summer in 30 Seconds', client: 'Dos Leches Heladería', tag: 'Content', year: 2025,
        code: 'Q3/F25', service: 'Content', revisions: 4,
        lede: 'A summer of content for an ice cream shop: thirty short vertical videos shot in flash, one a day, cut the same afternoon.',
        deliverables: ['Content', 'Vertical video', 'Flash stills'],
        alt: {
          cover: 'Friends and a dog sitting on the kerb outside a pink ice cream shop, cones in hand',
          '01': 'A hand holding a strawberry cone with a cherry against a blue sky',
          '02': 'Friends eating sundaes at a pink diner counter',
          '03': 'Sundaes and cones on a red table, seen from above',
          '04': 'A laughing kid in a striped shirt holding a strawberry popsicle'
        } },
      /* placeholder project: replace with real client work */
      { slug: 'luna-verde', title: 'Luna Verde Live', client: 'Luna Verde (artist)', tag: 'Edits', year: 2025,
        code: 'Q4/F25', service: 'Edit', revisions: 7,
        lede: 'A live session edited from four cameras into one full set and three single-song clips, each cut to the drummer.',
        deliverables: ['Edit', 'Multicam', 'Live session'],
        alt: {
          cover: 'A live session being filmed in a small studio, the singer at the mic and the band behind',
          '01': 'The singer at the mic under red and green stage light',
          '02': 'The drummer mid-hit behind the kit',
          '03': 'Crowd hands raised towards the stage',
          '04': "Close-up of a hand on a red guitar's fretboard"
        } }
    ]
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(p, n, extra) { return 'assets/img/work/' + p.slug + '/' + n + '.jpg'; }

  /* The Atypikal-style collage for one project: pieces layered across a thin vertical split line.
     Every piece is decorative except the photographs, which carry alt text. Two compositions,
     alternated by index (a / b). Pieces carry data-depth for the small scroll parallax. */
  ROBA.collageHTML = function (p, i) {
    var v = (i % 2) ? 'b' : 'a';
    var A = p.alt;
    function photo(n, cls, depth, ascii) {
      return '<figure class="pc ' + cls + '" data-depth="' + depth + '">' +
        '<div class="pc__img"' + (ascii ? ' data-ascii="image"' + (ascii === 'red' ? ' data-ascii-color="red"' : '') : '') + '>' +
        '<img src="' + img(p, n) + '" alt="' + esc(A[n]) + '" width="' + (n === 'cover' ? 2400 : 1200) + '" height="' + (n === 'cover' ? 1350 : 1200) + '" loading="lazy" decoding="async"></div></figure>';
    }
    return '<div class="collage collage--' + v + '" data-collage>' +
      '<span class="collage__split" aria-hidden="true"></span>' +
      '<span class="pc pc--torn" data-depth=".25" aria-hidden="true"></span>' +
      photo('cover', 'pc--main', '.12', 'ink') +
      photo('01', 'pc--polaroid pc--p1', '.45', 'ink') +
      photo('02', 'pc--polaroid pc--p2', '.6', 'red') +
      '<div class="pc pc--film" data-depth=".35" aria-hidden="true">' +
        ['03', '04', '01'].map(function (n) { return '<span class="pc--film__f" style="background-image:url(' + img(p, n) + ')"></span>'; }).join('') +
      '</div>' +
      '<div class="pc pc--phone" data-depth=".55" aria-hidden="true"><span class="pc--phone__bar"></span>' +
        '<span class="pc--phone__screen" style="background-image:url(' + img(p, '04') + ')"></span>' +
        '<span class="pc--phone__ui">' + esc(p.client) + '</span></div>' +
      '<span class="pc pc--sticker" data-depth=".7" aria-hidden="true"><b>' + p.revisions + '</b>redos</span>' +
      '<svg class="pc pc--scribble" data-depth=".5" viewBox="0 0 220 90" aria-hidden="true"><path d="M6 62c18-26 40-44 58-40 16 4-8 34 8 36 22 2 40-46 62-44 18 2 6 30 22 30 14 0 26-14 40-26m0 0-14 2m14-2-2 14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="pc pc--label" data-depth=".3" aria-hidden="true">' + esc(p.code) + ' · ' + esc(p.client) + '</span>' +
    '</div>';
  };
  ROBA.esc = esc;

  root.ROBA = ROBA;
  if (typeof module === 'object' && module.exports) module.exports = ROBA;
})(typeof window !== 'undefined' ? window : globalThis);
