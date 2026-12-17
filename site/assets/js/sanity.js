/* Rob@ · carga en vivo del portafolio desde Sanity (CDN público, sin token en el navegador).
   Consulta el dataset "production" del proyecto w6medegk, arma la misma forma que usaba
   content.js (slug, title, client, tag, year, code, service, revisions, lede, deliverables,
   alt, images) y avisa a site.js con el evento "roba:projects" para que vuelva a pintar
   la portada y la página de trabajo. Si Sanity no responde, se queda la lista local. */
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
