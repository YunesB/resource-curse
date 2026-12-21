import { inject } from '@vercel/analytics'

// Retain campaign attribution, but never pass arbitrary query parameters or anchors.
export function pageUrl(raw: string) {
  const url = new URL(raw)
  url.hash = ''
  for (const key of [...url.searchParams.keys()]) {
    if (!['utm_source', 'utm_medium', 'utm_campaign'].includes(key)) url.searchParams.delete(key)
  }
  return url.href
}

export function startAnalytics() {
  if (
    navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)
  )
    return
  inject({ beforeSend: (event) => ({ ...event, url: pageUrl(event.url) }) })
}
