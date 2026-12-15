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
      document.getElementById(hash.slice(1))?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function Layout() {
  return (
    <>
      <ScrollManager />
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
