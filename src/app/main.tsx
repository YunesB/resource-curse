import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { startAnalytics } from '@/shared/lib/analytics'
import { App } from './app'
import './styles.css'

if (import.meta.env.PROD && import.meta.env.VERCEL_ENV === 'production') startAnalytics()

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Vite dev serves an empty root. The published home page already contains the story.
if (root.hasChildNodes() && location.pathname === '/') hydrateRoot(root, app)
else createRoot(root).render(app)
