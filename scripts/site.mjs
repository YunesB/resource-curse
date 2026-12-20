/** A root deployment, never a preview hostname or an inferred repository name. */
export function siteOrigin({ SITE_URL, VERCEL_PROJECT_PRODUCTION_URL }) {
  const value = SITE_URL?.trim() || VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (!value) return ''
  const url = new URL(value.includes('://') ? value : 'https://' + value)
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  )
    throw new Error('SITE_URL must be an HTTP(S) site origin')
  return url.origin
}

export function metadata({ origin, preview, title, description, chapters }) {
  const page = origin + '/'
  const cover = page + 'kern-social.png'
  const alt =
    'Нефть, тенге и бюджет. Казахстан, 2006–2025. Слои керна показывают цену Brent по годам.'
  const tags = [
    '<meta name="robots" content="' +
      (preview ? 'noindex,follow' : 'index,follow,max-image-preview:large') +
      '" />',
    '<meta property="og:type" content="article" />',
    '<meta property="og:locale" content="ru_KZ" />',
    '<meta property="og:site_name" content="Керн" />',
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${cover}" />`,
    '<meta property="og:image:type" content="image/png" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${alt}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${cover}" />`,
    `<meta name="twitter:image:alt" content="${alt}" />`,
  ]
  if (origin)
    tags.push(
      `<link rel="canonical" href="${page}" />`,
      `<meta property="og:url" content="${page}" />`,
    )
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    inLanguage: 'ru',
    publisher: { '@type': 'Organization', name: 'Керн' },
    ...(origin && { url: page, mainEntityOfPage: page }),
    image: { '@type': 'ImageObject', url: cover, width: 1200, height: 630 },
    hasPart: chapters.map(({ id, name, question }) => ({
      '@type': 'WebPageElement',
      name,
      description: question,
      url: page + '#' + id,
    })),
  }
  tags.push(
    `<script type="application/ld+json">${JSON.stringify(article).replaceAll('<', '\\u003c')}</script>`,
  )
  return tags.join('\n    ')
}
