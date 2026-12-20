import { useEffect } from 'react'
import { Outlet, Route, Routes, useLocation } from 'react-router'
import { ResourceCursePage } from '@/pages/resource-curse'
import { SiteFooter } from '@/widgets/site-footer'
import { SiteHeader } from '@/widgets/site-header'

/** Top of the page on navigation, or the #anchor when the link has one. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (!target) return
      // Loading the story fonts can rewrap an earlier step and move the anchor.
      let cancelled = false
      const frame = requestAnimationFrame(() => {
        void document.fonts.ready.then(() => {
          // Deep links should not play through all earlier charts on the way to the target.
          if (cancelled) return
          target.focus({ preventScroll: true })
          target.scrollIntoView({ behavior: 'instant' })
        })
      })
      return () => {
        cancelled = true
        cancelAnimationFrame(frame)
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function Layout() {
  return (
    <>
      <ScrollManager />
      <a href="/#problem" className="skip-story">
        Перейти к первой главе
      </a>
      <SiteHeader />
      <Outlet />
      <SiteFooter />
    </>
  )
}

function NotFound() {
  return (
    <main className="mx-auto max-w-6xl px-5 pt-24 sm:px-8">
      <h1 className="display text-4xl font-bold">Такой страницы нет</h1>
      <p className="lede mt-4">Истории собраны на главной.</p>
    </main>
  )
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ResourceCursePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
