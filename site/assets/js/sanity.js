/* Rob@ · carga en vivo del portafolio desde Sanity (CDN público, sin token en el navegador).
   Consulta el dataset "production" del proyecto w6medegk, arma la misma forma que usaba
   content.js (slug, title, client, tag, year, code, service, revisions, lede, deliverables,
   alt, images) y avisa a site.js con el evento "roba:projects" para que vuelva a pintar
   la portada y la página de trabajo. Si Sanity no responde, se queda la lista local.
   También lee el singleton "siteMedia" (reel y fotos del hero) y cambia el video del hero,
   el del overlay "Ver reel" y las fotos del hero por las de Sanity; si falla o está vacío,
   se quedan assets/video/reel.mp4 y las fotos locales. */
(function () {
  'use strict';
  var R = window.ROBA || (window.ROBA = {});
  var S = R.SANITY || {};
  if (!S.projectId || !S.dataset || !window.fetch) return;

  var QUERY = '*[_type == "project" && defined(slug.current)] | order(order asc, year desc) {' +
    '_id, title, tagline, "slug": slug.current, client, year, tag, code, service, revisions, lede, deliverables, featured,' +
    ' "cover": cover{"url": asset->url, "alt": alt},' +
    ' "gallery": gallery[]{"url": asset->url, "alt": alt}' +
    '}';

  var url = 'https://' + S.projectId + '.api.sanity.io/v' + (S.apiVersion || '2024-10-01') +
    '/data/query/' + encodeURIComponent(S.dataset) + '?query=' + encodeURIComponent(QUERY);

  function cdn(u, opts) {
    if (!u) return '';
    // https://cdn.sanity.io/images/<project>/<dataset>/<id>-<dims>.<ext>
    var parts = u.split('/');
    var file = parts.pop();
    var ext = (file.match(/\.([a-z0-9]+)(?:\?|$)/i) || [, 'jpg'])[1];
    var base = file.replace(/\.[a-z0-9]+$/i, '');
    return 'https://cdn.sanity.io/images/' + S.projectId + '/' + encodeURIComponent(S.dataset) +
      '/' + base + '.' + ext + '?' + (opts || 'auto=format&q=80');
  }

  function mapProject(doc, i) {
    var g = doc.gallery || [];
    var alt = { cover: (doc.cover && doc.cover.alt) || doc.title || '' };
    var images = { cover: cdn(doc.cover && doc.cover.url, 'auto=format&fit=max&w=1600&q=80') };
    var names = ['01', '02', '03', '04'];
    for (var k = 0; k < 4; k++) {
      var item = g[k] || g[g.length - 1] || doc.cover || {};
      alt[names[k]] = item.alt || (doc.cover && doc.cover.alt) || doc.title || '';
      images[names[k]] = cdn(item.url, 'auto=format&fit=crop&w=1000&h=1000&q=80') || images.cover;
    }
    return {
      _id: doc._id,
      slug: doc.slug,
      title: doc.title || 'Proyecto',
      tagline: doc.tagline || '',
      client: doc.client || '',
      tag: doc.tag || 'Campañas',
      year: doc.year || new Date().getFullYear(),
      code: doc.code || '',
      service: doc.service || '',
      revisions: typeof doc.revisions === 'number' ? doc.revisions : 3,
      lede: doc.lede || '',
      deliverables: doc.deliverables || [],
      featured: doc.featured !== false,
      order: typeof doc.order === 'number' ? doc.order : (i + 1) * 10,
      alt: alt,
      images: images
    };
  }

  /* ---------- siteMedia: reel (hero + overlay), título del reel y fotos del hero ---------- */
  var MEDIA_QUERY = '*[_id == "siteMedia"][0]{reelTitle, "reelUrl": reelVideo.asset->url,' +
    ' "reelMime": reelVideo.asset->mimeType, heroSlides[]{..., "url": asset->url}}';
  var mediaUrl = 'https://' + S.projectId + '.api.sanity.io/v' + (S.apiVersion || '2024-10-01') +
    '/data/query/' + encodeURIComponent(S.dataset) + '?query=' + encodeURIComponent(MEDIA_QUERY);

  function isSanityCdn(u) { return typeof u === 'string' && /^https:\/\/cdn\.sanity\.io\//.test(u); }

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  function applyReel(src) {
    // Video de fondo del hero: site.js lee data-src al iniciar (y lo quita si hay
    // prefers-reduced-motion o REEL_READY es falso). Si ya lo cargó, se cambia en caliente;
    // si lo quitó, no se vuelve a poner.
    var hv = document.querySelector('.hero__video');
    if (hv) {
      hv.setAttribute('data-src', src);
      var cur = hv.getAttribute('src');
      if (cur && cur !== src) {
        var hero = hv.closest && hv.closest('.hero');
        var local = cur;
        hv.addEventListener('error', function fallback() {
          // Si el archivo de Sanity no carga, volver al reel local.
          if (hv.getAttribute('src') === src) { hv.src = local; hv.load(); hv.play && hv.play().catch(function () {}); }
        }, { once: true });
        hv.src = src;
        hv.load();
        if (hero && hero.classList.contains('has-video') && hv.play) hv.play().catch(function () {});
        else if (hero) hv.addEventListener('loadeddata', function () { hero.classList.add('has-video'); }, { once: true });
      }
    }
    // Video del overlay "Ver reel" (preload="none": solo se descarga al abrirlo).
    var boxes = document.querySelectorAll('.reelbox__media video');
    for (var i = 0; i < boxes.length; i++) {
      var bv = boxes[i];
      if (bv.getAttribute('src') === src) continue;
      var wasPlaying = !bv.paused;
      bv.setAttribute('src', src);
      bv.load();
      if (wasPlaying && bv.play) bv.play().catch(function () {});
    }
  }

  function applyTitle(title) {
    var els = document.querySelectorAll('#reelbox-title');
    for (var i = 0; i < els.length; i++) els[i].textContent = title;
  }

  function applySlides(list) {
    // Se cambian las fotos existentes en orden (site.js ya guardó la lista de <img> del
    // crossfade); si Sanity trae menos fotos, el resto se queda con las locales.
    var imgs = document.querySelectorAll('.hero__slides img');
    var n = Math.min(imgs.length, list.length);
    for (var i = 0; i < n; i++) {
      var sl = list[i], img = imgs[i];
      img.removeAttribute('srcset');
      img.src = cdn(sl.url, 'auto=format&fit=max&w=2560&q=80');
      img.setAttribute('srcset',
        cdn(sl.url, 'auto=format&fit=max&w=1280&q=80') + ' 1280w, ' +
        cdn(sl.url, 'auto=format&fit=max&w=1920&q=80') + ' 1920w, ' +
        cdn(sl.url, 'auto=format&fit=max&w=2560&q=80') + ' 2560w');
      img.setAttribute('sizes', '100vw');
      if (sl.alt) img.alt = sl.alt;
    }
  }

  R.mediaReady = fetch(mediaUrl, { headers: { Accept: 'application/json' } })
    .then(function (res) {
      if (!res.ok) throw new Error('Sanity respondió ' + res.status);
      return res.json();
    })
    .then(function (json) {
      var m = (json && json.result) || null;
      if (!m) return null;
      onReady(function () {
        if (isSanityCdn(m.reelUrl) && (!m.reelMime || /^video\//.test(m.reelMime))) applyReel(m.reelUrl);
        if (m.reelTitle) applyTitle(m.reelTitle);
        var sl = (m.heroSlides || []).filter(function (x) { return x && isSanityCdn(x.url); });
        if (sl.length) applySlides(sl);
      });
      R.SITE_MEDIA = m;
      return m;
    })
    .catch(function (err) {
      if (window.console && console.warn) console.warn('[Rob@] siteMedia no disponible, usando reel local:', err && err.message);
      return null;
    });

  R.sanityReady = fetch(url, { headers: { Accept: 'application/json' } })
    .then(function (res) {
      if (!res.ok) throw new Error('Sanity respondió ' + res.status);
      return res.json();
    })
    .then(function (json) {
      var docs = (json && json.result) || [];
      if (!docs.length) return [];
      var projects = docs.map(mapProject);
      R.PROJECTS = projects;
      R.SANITY_LIVE = true;
      try {
        window.dispatchEvent(new CustomEvent('roba:projects', { detail: { projects: projects } }));
      } catch (e) {
        var ev = document.createEvent('Event');
        ev.initEvent('roba:projects', false, false);
        ev.detail = { projects: projects };
        window.dispatchEvent(ev);
      }
      return projects;
    })
    .catch(function (err) {
      // La lista local de content.js se queda como respaldo.
      if (window.console && console.warn) console.warn('[Rob@] Sanity no disponible, usando datos locales:', err && err.message);
      return [];
    });
})();
