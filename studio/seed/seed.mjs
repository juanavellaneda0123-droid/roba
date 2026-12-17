// Seeds the Sanity "production" dataset with the four sample projects used on the site,
// uploading their cover + gallery images to Sanity's CDN.
// Usage: SANITY_TOKEN=... node seed/seed.mjs   (or token file at ~/.config/rob-sanity/token)
import {createClient} from '@sanity/client'
import {createReadStream, readFileSync, existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '../..')
const require = createRequire(import.meta.url)
const ROBA = require(join(root, 'site/assets/js/content.js'))

const projectId = 'w6medegk'
const dataset = 'production'
const tokenFile = join(process.env.HOME || '', '.config/rob-sanity/token')
const token =
  process.env.SANITY_TOKEN ||
  (existsSync(tokenFile) ? readFileSync(tokenFile, 'utf8').trim() : '')

if (!token) {
  console.error('Missing SANITY_TOKEN (env or ~/.config/rob-sanity/token)')
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2024-10-01',
  token,
  useCdn: false,
})

function key(i) {
  return `g${String(i + 1).padStart(2, '0')}${Date.now().toString(36).slice(-4)}`
}

async function uploadImage(slug, file, alt) {
  const path = join(root, 'site/assets/img/work', slug, file)
  if (!existsSync(path)) throw new Error(`Missing image: ${path}`)
  const asset = await client.assets.upload('image', createReadStream(path), {
    filename: `${slug}-${file}`,
    title: alt,
  })
  return {_type: 'image', asset: {_type: 'reference', _ref: asset._id}, alt, _key: key(Math.random())}
}

const docs = []
for (const [i, p] of ROBA.PROJECTS.entries()) {
  console.log(`→ ${p.slug}: uploading images…`)
  const cover = await uploadImage(p.slug, 'cover.jpg', p.alt.cover)
  const gallery = []
  for (const n of ['01', '02', '03', '04']) {
    gallery.push(await uploadImage(p.slug, `${n}.jpg`, p.alt[n]))
  }
  docs.push({
    _id: `project-${p.slug}`,
    _type: 'project',
    title: p.title,
    tagline: p.tagline || '',
    slug: {_type: 'slug', current: p.slug},
    client: p.client,
    year: p.year,
    tag: p.tag,
    code: p.code,
    service: p.service,
    revisions: p.revisions,
    lede: p.lede,
    deliverables: p.deliverables,
    order: (i + 1) * 10,
    featured: true,
    cover,
    gallery,
  })
  console.log(`  ✓ ${p.slug} (${1 + gallery.length} images)`)
}

const tx = client.transaction()
for (const doc of docs) tx.createOrReplace(doc)
const res = await tx.commit()
console.log(`✔ Seeded ${docs.length} projects:`, res.documentIds.join(', '))
