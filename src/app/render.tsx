import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { App } from './app'
import { CHAPTERS, STEPS } from '@/pages/resource-curse/model/chapters'

export const chapters = CHAPTERS.filter((chapter) => chapter.ready)
export const stepCount = STEPS.length

export function render() {
  return renderToString(
    <StaticRouter location="/">
      <App />
    </StaticRouter>,
  )
}
