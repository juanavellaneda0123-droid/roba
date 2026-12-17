import {defineArrayMember, defineField, defineType} from 'sanity'

const TAGS = ['Campañas', 'Comerciales', 'Contenido', 'Edición']

export const project = defineType({
  name: 'project',
  title: 'Proyecto',
  type: 'document',
  groups: [
    {name: 'info', title: 'Información', default: true},
    {name: 'media', title: 'Imágenes'},
    {name: 'detail', title: 'Detalle del caso'},
    {name: 'order', title: 'Orden'},
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Título del proyecto',
      type: 'string',
      group: 'info',
      validation: (Rule) => Rule.required().max(80),
    }),
    defineField({
      name: 'slug',
      title: 'Slug (URL del caso, ej. diablita)',
      type: 'slug',
      group: 'info',
      options: {
        source: 'title',
        maxLength: 60,
        slugify: (input) =>
          input
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
            .slice(0, 60),
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'tagline',
      title: 'Frase corta (se ve al pasar el cursor sobre la tarjeta)',
      type: 'string',
      group: 'info',
      description: 'Ej. «Que pique de verdad.» Se muestra con la flecha ↳ encima del título.',
      validation: (Rule) => Rule.max(60),
    }),
    defineField({
      name: 'client',
      title: 'Cliente / marca',
      type: 'string',
      group: 'info',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'year',
      title: 'Año',
      type: 'number',
      group: 'info',
      validation: (Rule) => Rule.required().integer().min(2000).max(2100),
      initialValue: () => new Date().getFullYear(),
    }),
    defineField({
      name: 'tag',
      title: 'Categoría (filtro del portafolio)',
      type: 'string',
      group: 'info',
      options: {list: TAGS.map((t) => ({title: t, value: t})), layout: 'radio'},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'code',
      title: 'Código corto (ej. Q1/F26)',
      type: 'string',
      group: 'info',
      description: 'Etiqueta que aparece en el collage y en el detalle del caso.',
      validation: (Rule) => Rule.max(12),
    }),
    defineField({
      name: 'service',
      title: 'Servicio (ej. Campaña, Comercial, Edición)',
      type: 'string',
      group: 'info',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'revisions',
      title: 'Rondas de cambios incluidas',
      type: 'number',
      group: 'info',
      description: 'Número que sale en la calcomanía «cambios» del collage y en el detalle.',
      initialValue: 3,
      validation: (Rule) => Rule.integer().min(0).max(99),
    }),

    defineField({
      name: 'cover',
      title: 'Imagen de portada',
      type: 'image',
      group: 'media',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          title: 'Texto alternativo de la portada',
          type: 'string',
          validation: (Rule) => Rule.required(),
        }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'gallery',
      title: 'Galería del collage (4 imágenes: 01, 02, 03, 04)',
      type: 'array',
      group: 'media',
      description: 'Sube mínimo 4 imágenes. Se usan en orden para las piezas 01, 02, 03 y 04 del collage. Cada una necesita texto alternativo.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({
              name: 'alt',
              title: 'Texto alternativo',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
          ],
        }),
      ],
      validation: (Rule) => Rule.required().min(4).max(8),
    }),

    defineField({
      name: 'lede',
      title: 'Resumen del caso',
      type: 'text',
      rows: 4,
      group: 'detail',
      description: 'Una o dos frases que expliquen qué se hizo. Aparece en el detalle del caso.',
      validation: (Rule) => Rule.required().max(600),
    }),
    defineField({
      name: 'deliverables',
      title: 'Entregables',
      type: 'array',
      group: 'detail',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      description: 'Ej. Campaña, Comercial 30s, Piezas 9:16, Foto producto',
      validation: (Rule) => Rule.required().min(1).max(8),
    }),

    defineField({
      name: 'order',
      title: 'Orden en el portafolio (menor primero)',
      type: 'number',
      group: 'order',
      initialValue: 10,
      validation: (Rule) => Rule.integer().min(0).max(999),
    }),
    defineField({
      name: 'featured',
      title: 'Mostrar en la página de inicio',
      type: 'boolean',
      group: 'order',
      initialValue: true,
    }),
  ],
  orderings: [
    {
      title: 'Orden manual',
      name: 'manual',
      by: [{field: 'order', direction: 'asc'}, {field: 'year', direction: 'desc'}],
    },
    {
      title: 'Más recientes primero',
      name: 'recent',
      by: [{field: 'year', direction: 'desc'}, {field: 'order', direction: 'asc'}],
    },
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'client',
      year: 'year',
      tag: 'tag',
      media: 'cover',
    },
    prepare({title, subtitle, year, tag, media}) {
      return {
        title: title || 'Proyecto sin título',
        subtitle: [subtitle, year, tag].filter(Boolean).join(' · '),
        media,
      }
    },
  },
})
