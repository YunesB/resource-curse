import { readFile, writeFile } from 'node:fs/promises'
import { build, loadEnv } from 'vite'
import { metadata, siteOrigin } from './site.mjs'

const env = loadEnv('production', process.cwd(), ['SITE_URL', 'VERCEL_'])
const origin = siteOrigin(env)
const preview = env.VERCEL_ENV === 'preview'
if (!origin)
  console.info('Local preview. Set SITE_URL for absolute social URLs, canonical and sitemap.')

// Build the real React tree with the same Vite transforms, aliases and frozen data as the client.
await build({
  logLevel: 'warn',
  build: {
    copyPublicDir: false,
    ssr: 'src/app/render.tsx',
    outDir: 'node_modules/.tmp/kern-render',
    emptyOutDir: true,
  },
})
const { chapters, render, stepCount } = await import('../node_modules/.tmp/kern-render/render.js')
const story = render()
const template = await readFile('dist/index.html', 'utf8')
const title = template.match(/<title>([^<]+)<\/title>/)?.[1]
const description = template.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1]
if (!title || !description) throw new Error('Expected title and description in index.html')
const head = metadata({ title, description, origin, preview, chapters })
const root = '<div id="root" tabindex="-1">'
if (!template.includes(root) || story.match(/<article\b[^>]*\sid="/g)?.length !== stepCount)
  throw new Error('Incomplete story markup')
const ids = [...story.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])
const anchors = new Set(['root', ...ids])
if (anchors.size !== ids.length + 1) throw new Error('Duplicate story anchor')
for (const [, id] of story.matchAll(/\shref="\/?#([^"]+)"/g)) {
  if (!anchors.has(id)) throw new Error('Missing story anchor #' + id)
}
const html = template
  .replace('</head>', () => head + '\n  </head>')
  .replace(root, () => root + story)
await writeFile('dist/index.html', html)

const indexable = origin && !preview
let robots = 'User-agent: *\nAllow: /\n'
if (indexable) {
  robots += `Sitemap: ${origin}/sitemap.xml\n`
  await writeFile(
    'dist/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${origin}/</loc></url>
</urlset>
`,
  )
}
await writeFile('dist/robots.txt', robots)
console.log(`Rendered ${chapters.length} chapters and ${stepCount} passages into dist/index.html`)
