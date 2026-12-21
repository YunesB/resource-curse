import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { metadata, siteOrigin } from './site.mjs'
import { pageUrl } from '../src/shared/lib/analytics.ts'

const page = {
  title: 'Керн',
  description: 'Нефть, тенге и бюджет',
  chapters: [{ id: 'problem', name: 'Глава 1', question: 'Что изменилось?' }],
  origin: 'https://kern.example',
  preview: false,
}

test('analytics keeps campaign attribution without anchors or arbitrary parameters', () => {
  assert.equal(
    pageUrl('https://kern.example/?utm_source=blog&token=123&query=test&utm_medium=link#oil-kzt'),
    'https://kern.example/?utm_source=blog&utm_medium=link',
  )
  assert.equal(pageUrl('https://kern.example/#downloads'), 'https://kern.example/')
})

test('use the production origin, never the temporary deployment hostname', () => {
  const env = { VERCEL_URL: 'preview.example' }
  assert.equal(siteOrigin(env), '')
  env.VERCEL_PROJECT_PRODUCTION_URL = 'kern.example'
  assert.equal(siteOrigin(env), page.origin)
  assert.equal(siteOrigin({ ...env, SITE_URL: ' https://site.example/ ' }), 'https://site.example')
  for (const SITE_URL of [
    'ftp://site.example',
    'https://user@site.example',
    'site.example/prefix',
    'site.example?ref=1',
    'site.example#problem',
  ]) {
    assert.throws(() => siteOrigin({ SITE_URL }))
  }
})

test('social cards and structured data refer to the same public story and cover', () => {
  const head = metadata(page)
  assert.ok(head.includes('rel="canonical" href="https://kern.example/"'))
  assert.ok(head.includes('property="og:url" content="https://kern.example/"'))
  for (const tag of ['og:image', 'twitter:image']) {
    assert.ok(head.includes(`"${tag}" content="https://kern.example/kern-social.png"`))
  }
  const article = JSON.parse(head.match(/<script type="application\/ld\+json">(.+)<\/script>/)[1])
  assert.equal(article.hasPart[0].url, page.origin + '/#problem')
  assert.equal(article.image.url, page.origin + '/kern-social.png')
  const png = readFileSync(new URL('../public/kern-social.png', import.meta.url))
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  for (const [key, offset] of [
    ['width', 16],
    ['height', 20],
  ]) {
    assert.equal(png.readUInt32BE(offset), article.image[key])
    assert.ok(head.includes(`property="og:image:${key}" content="${article.image[key]}"`))
  }
})

test('keep previews out of search results and avoid a fictitious canonical URL locally', () => {
  assert.match(metadata({ ...page, preview: true }), /content="noindex,follow"/)
  const local = metadata({ ...page, origin: '' })
  assert.doesNotMatch(local, /canonical|og:url|localhost|kern\.example/)
  assert.match(local, /content="\/kern-social\.png"/)
})
