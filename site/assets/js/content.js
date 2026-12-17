/* Rob@ contenido del sitio (es-CO): fuente única para textos compartidos, contacto y proyectos.
   Escrito en español natural para clientes y equipos de mercadeo en Colombia.
   La versión inicial en inglés queda archivada en content.en.js.

   DATOS DE MUESTRA (reemplazar antes de publicar):
   - PLACE: base configurada en Bogotá · Remoto (hora de Colombia).
   - EMAIL y WHATSAPP: marcadores con data-assumed en las páginas.
   - FORM_ENDPOINT: vacío = sin backend conectado aún. Ver contact.html para conectar un servicio.
   - PROJECTS: respaldo local. En producción assets/js/sanity.js trae los proyectos en vivo
     desde Sanity (proyecto w6medegk, dataset production) y reemplaza esta lista.

   CONTENIDO EN VIVO (Sanity Studio): https://roba-portafolio.sanity.studio/
   Los campos editables por proyecto son: título, slug, cliente, año, categoría, código,
   servicio, rondas de cambios, resumen, entregables, portada y galería (4 imágenes). */
(function (root) {
  var ROBA = {
    SANITY: { projectId: 'w6medegk', dataset: 'production', apiVersion: '2024-10-01' },
    PLACE: { label: 'Bogotá · Remoto', timeZone: 'America/Bogota' },
    REEL_READY: true,
    EMAIL: 'hola@roba.example',
    WHATSAPP: 'https://wa.me/?text=' + encodeURIComponent('Hola Rob@, quiero cotizar un proyecto de video.'),
    FORM_ENDPOINT: '', // ej. 'https://formspree.io/f/xxxxxx' cuando conecten el formulario
    TURNAROUND: '48h', // tiempo de muestra (BRIEF.md): marcado con data-assumed
    SERVICES: ['Contenido para redes', 'Edición de video', 'Comerciales y pauta', 'Campañas completas'],
    TAGS: ['Campañas', 'Comerciales', 'Contenido', 'Edición'],
    HEADLINES: [
      ['Primera entrega en 48h', 'cambios sin límite'],
      ['Nos mandas el material', 'en dos días hay video'],
      ['Pide otro ajuste', 'no cobramos extras']
    ],
    PROJECTS: [
      /* caso de muestra: reemplazar con trabajo real */
      { slug: 'diablita', tagline: 'Que pique de verdad.', title: 'Diablita Picante', client: 'Salsa Diablita', tag: 'Campañas', year: 2026,
        code: 'Q1/F26', service: 'Campaña', revisions: 9,
        lede: 'Lanzamiento de una salsa picante artesanal: un comercial de 30 segundos, seis versiones verticales para Reels y TikTok y fotos de producto para tienda y domicilios.',
        deliverables: ['Campaña', 'Comercial 30s', 'Piezas 9:16', 'Foto producto'],
        alt: {
          cover: 'Puesto de tacos de noche frente a un camión rojo, una joven probando un taco junto a una botella de salsa picante',
          '01': 'Botella de salsa picante sobre hielo rodeada de ajíes rojos frescos',
          '02': 'Grupo de amigos comiendo tacos y riendo en una mesa nocturna',
          '03': 'Ají rojo goteando salsa picante sobre fondo oscuro',
          '04': 'Joven vestida de rojo sosteniendo una botella de salsa picante de noche'
        } },
      /* caso de muestra: reemplazar con trabajo real */
      { slug: 'night-run', tagline: 'Chapinero corre de noche.', title: 'Correr de Noche', client: 'Pace Club Bogotá', tag: 'Comerciales', year: 2026,
        code: 'Q2/F26', service: 'Comercial', revisions: 6,
        lede: 'Pieza principal de 60 segundos para convocar nuevos corredores en Chapinero y tres cortes de 15 segundos pensados para pauta en Instagram.',
        deliverables: ['Comercial 60s', 'Cortes de pauta', 'Color'],
        alt: {
          cover: 'Corredores vestidos de rojo cruzando un puente peatonal de noche sobre las luces del tráfico',
          '01': 'Grupo de corredores atravesando una avenida de noche',
          '02': 'Tenis de correr pisando un charco sobre el asfalto mojado',
          '03': 'Corredores estirando junto a una columna de concreto debajo de un puente',
          '04': 'Retrato nocturno de una corredora con chaleco rojo'
        } },
      /* caso de muestra: reemplazar con trabajo real */
      { slug: 'dos-leches', tagline: 'Un helado para cada día.', title: 'Treinta Días de Antojo', client: 'Heladería Dos Leches', tag: 'Contenido', year: 2025,
        code: 'Q3/F25', service: 'Contenido', revisions: 4,
        lede: 'Un mes entero de redes resuelto en dos jornadas de grabación: treinta videos cortos con flash directo, listos para publicar todos los días.',
        deliverables: ['Contenido mensual', '30 Reels', 'Fotografía'],
        alt: {
          cover: 'Amigos con un perro sentados en el andén frente a una heladería rosada comiendo cono',
          '01': 'Mano sosteniendo un cono de helado de fresa con cereza frente al cielo azul',
          '02': 'Amigos compartiendo helados en la barra rosada de una heladería',
          '03': 'Copas de helado y conos sobre una mesa roja vistos desde arriba',
          '04': 'Niño riendo con camiseta de rayas y una paleta de fresa en la mano'
        } },
      /* caso de muestra: reemplazar con trabajo real */
      { slug: 'luna-verde', tagline: 'Cuatro cámaras, una sola toma.', title: 'Sesión en Estudio', client: 'Luna Verde', tag: 'Edición', year: 2025,
        code: 'Q4/F25', service: 'Edición', revisions: 7,
        lede: 'Concierto íntimo grabado a cuatro cámaras: edición del set completo para YouTube y tres clips verticales cortados al golpe de la batería.',
        deliverables: ['Edición multicámara', 'Color', 'Clips para redes'],
        alt: {
          cover: 'Grabación de una banda en vivo dentro de un estudio con la cantante al micrófono',
          '01': 'Cantante frente al micrófono bajo luces rojas y verdes',
          '02': 'Baterista en pleno golpe durante la grabación en vivo',
          '03': 'Manos del público levantadas frente a las luces de tarima',
          '04': 'Primer plano de una guitarra eléctrica roja en vivo'
        } }
    ]
  };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(p, n) {
    if (p && p.images && p.images[n]) return p.images[n];
    return 'assets/img/work/' + p.slug + '/' + n + '.jpg';
  }
  ROBA.imgSrc = img;

  /* Collage estilo Atypikal para cada proyecto: piezas sobre una línea vertical divisoria. */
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
      '<span class="pc pc--sticker" data-depth=".7" aria-hidden="true"><b>' + p.revisions + '</b>cambios</span>' +
      '<svg class="pc pc--scribble" data-depth=".5" viewBox="0 0 220 90" aria-hidden="true"><path d="M6 62c18-26 40-44 58-40 16 4-8 34 8 36 22 2 40-46 62-44 18 2 6 30 22 30 14 0 26-14 40-26m0 0-14 2m14-2-2 14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="pc pc--label" data-depth=".3" aria-hidden="true">' + esc(p.code) + ' · ' + esc(p.client) + '</span>' +
    '</div>';
  };
  ROBA.esc = esc;

  root.ROBA = ROBA;
  if (typeof module === 'object' && module.exports) module.exports = ROBA;
})(typeof window !== 'undefined' ? window : globalThis);
