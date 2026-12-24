import { useEffect } from 'react'
import { Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { ResourceCursePage } from '@/pages/resource-curse'
import { SiteFooter } from '@/widgets/site-footer'
import { SiteHeader } from '@/widgets/site-header'

function ScrollManager() {
  const { pathname, hash } = useLocation()
  const navigation = useNavigationType()
  useEffect(() => {
    // Leave native fragment navigation and history traversal to the browser.
    if (navigation === 'POP') return
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash, navigation])

  useEffect(() => {
    // Only the initial deep link may need correcting after the fonts rewrap the story.
    if (!location.hash) return
    const target = document.getElementById(location.hash.slice(1))
    if (!target) return
    const controller = new AbortController()
    const cancel = () => controller.abort()
    const { signal } = controller
    for (const event of ['pointerdown', 'wheel', 'keydown', 'hashchange'])
      window.addEventListener(event, cancel, { passive: true, signal })
    const frame = requestAnimationFrame(() => {
      void document.fonts.ready.then(() => {
        if (signal.aborted) return
        cancel()
        target.focus({ preventScroll: true })
        target.scrollIntoView({ behavior: 'instant' })
      })
    })
    return () => {
      cancel()
      cancelAnimationFrame(frame)
    }
  }, [])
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
