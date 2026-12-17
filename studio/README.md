# Rob@ — Sanity Studio

Sanity Studio del portafolio de Rob@. Los proyectos que se crean o editan aquí aparecen en vivo
en la portada (`site/index.html`) y en la página de trabajo (`site/work.html`).

- **Studio desplegado:** https://roba-portafolio.sanity.studio/
  (redirige al dashboard de Sanity: https://www.sanity.io/@ow5rssdga/studio/r6x3mwodf2xv14vqtbaedndj/default)
- **Proyecto Sanity:** `w6medegk` (organización `ow5rssdga`)
- **Dataset:** `production` (público, lectura sin token)
- **API version:** `2024-10-01`

## Qué se puede editar por proyecto (schema `project`)

| Campo | Uso en el sitio |
|---|---|
| Título, slug | Nombre del caso y URL (`work.html#slug`) |
| Cliente, año, categoría | Fila del proyecto y filtros (Año / Tipo) |
| Código, servicio, rondas de cambios | Etiqueta del collage y datos del overlay |
| Resumen, entregables | Texto de portada y detalle del caso |
| Portada (imagen + alt) | Imagen principal del collage y overlay |
| Galería (4 imágenes + alt) | Piezas 01–04 del collage y tira de miniaturas |
| Orden, destacado | Orden en el portafolio y visibilidad en la portada |

## Comandos

```bash
cd studio
npm install
npm run dev       # Studio local en http://localhost:3333
npm run deploy    # Re-desplegar a https://roba-portafolio.sanity.studio/
npm run seed      # Volver a subir los 4 casos de muestra (requiere SANITY_TOKEN)
```

El token de escritura NO está en el repo. Vive fuera del proyecto en
`~/.config/rob-sanity/token` (permisos 600) y se pasa como variable de entorno:

```bash
SANITY_AUTH_TOKEN="$(cat ~/.config/rob-sanity/token)" npx sanity deploy
SANITY_TOKEN="$(cat ~/.config/rob-sanity/token)" npm run seed
```

## Cómo lo lee el sitio

`site/assets/js/sanity.js` hace una consulta pública (sin token) al CDN de Sanity:

```
https://w6medegk.api.sanity.io/v2024-10-01/data/query/production?query=...
```

Transforma las imágenes del CDN (`cdn.sanity.io/images/...` con `auto=format`) y avisa a
`site/assets/js/site.js` con el evento `roba:projects`, que vuelve a pintar portada, lista de
trabajo, filtros y overlay. Si Sanity no responde, el sitio usa la lista local de
`site/assets/js/content.js` como respaldo.

### CORS

Sanity solo permite lecturas desde orígenes registrados. Ya están agregados:
`http://127.0.0.1:4173`, `http://localhost:4173` y `http://localhost:3333` (Studio local).
Cuando Cloudflare Pages asigne el dominio final, agrégalo también:

```bash
npx sanity cors add https://<tu-dominio>.pages.dev --no-credentials -y
```
