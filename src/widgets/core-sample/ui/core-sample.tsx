import { useLayoutEffect, useRef } from 'react'
import { oilPoint, OIL_POINTS } from '@/entities/resource-curse'
import { formatNumber, formatShare } from '@/shared/lib/format'
import { mountScene } from './scene'
import './core-sample.css'

const start = OIL_POINTS[0].year
const end = OIL_POINTS.at(-1)!.year
const drop = 1 - oilPoint(2016).brent / oilPoint(2014).brent

function PriceDrop() {
  return (
    <>
      <p className="core-kicker">
        Нефть сорта Brent <span>/</span> 2014 — 2016
      </p>
      <p className="core-stat display">
        <span>Нефть подешевела на</span> {formatShare(drop)}
      </p>
    </>
  )
}

/** The same twenty observations are accessible in the first chapter's data table. */
export function CoreSample({ title, lede }: { title: string; lede: string }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => mountScene(ref.current!), [])
  function advance() {
    const section = ref.current!
    const run =
      section.offsetHeight - section.querySelector<HTMLElement>('.core-frame')!.offsetHeight
    const toDrop = section.getBoundingClientRect().top + run * 0.48
    const insight = section.querySelector<HTMLElement>('.core-insight')!
    if (run && toDrop > run * 0.1 && insight.style.opacity !== '1') {
      window.scrollBy({ top: toDrop, behavior: 'smooth' })
      return
    }
    // Keep the comparison reachable on static layouts. Move keyboard focus as
    // well as the viewport before the outgoing cover becomes inert.
    const next = document.getElementById(run ? 'problem' : 'intro-insight')
    next?.focus({ preventScroll: true })
    next?.scrollIntoView({ behavior: run ? 'smooth' : 'instant' })
  }

  return (
    <>
      <section ref={ref} className="core" aria-labelledby="core-title">
        <div className="core-frame">
          <div className="core-sky" aria-hidden>
            <svg viewBox="0 0 1600 900" preserveAspectRatio="none">
              {Array.from({ length: 36 }, (_, i) => (
                <path
                  key={i}
                  transform={`translate(0 ${i * 12})`}
                  d={`M -20 ${700 - i * 3}
                C 360 ${630 - i * 5}, 520 ${850 - i * 3}, 795 ${570 - i * 5}
                S 1060 ${265 - i * 4}, 1270 ${275 - i * 4} S 1480 ${30 - i * 7}, 1660 ${-65 - i * 6}`}
                />
              ))}
            </svg>
          </div>
          <div className="core-layout">
            <div className="core-heading">
              <p className="core-kicker">
                Казахстан <span>/</span> {start} — {end}
              </p>
              <h1 id="core-title" className="display">
                {title}
                <span>.</span>
              </h1>
              <p className="core-lede">
                Насколько Казахстан зависит от нефти? Может ли страна расти медленнее из-за того,
                что богата нефтью?
              </p>
            </div>
            <div className="core-insight">
              <PriceDrop />
              <p className="core-lede">{lede}</p>
            </div>
            <div
              className="core-specimen"
              role="slider"
              tabIndex={0}
              aria-label="Средняя цена нефти сорта Brent за год. Выберите год"
              aria-describedby="core-key"
              aria-orientation="vertical"
              aria-valuemin={start}
              aria-valuemax={end}
              aria-valuenow={2014}
              aria-valuetext={`2014 год, ${formatNumber(oilPoint(2014).brent, 2)} доллара за баррель`}
            />
            <div className="core-bottom">
              <button type="button" className="core-next" onClick={advance}>
                <span>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
                    <path d="M10 2V17M4 11L10 17L16 11" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </span>
                <span>Листайте вниз</span>
              </button>
              <p className="core-key" id="core-key">
                <span aria-hidden>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                Керн — образец породы из скважины. Здесь один слой — один год. Цену показывает
                только цвет. Чем темнее слой, тем дороже баррель Brent.
              </p>
            </div>
          </div>
          <canvas aria-hidden />
        </div>
      </section>
      <div id="intro-insight" className="core-plain" tabIndex={-1}>
        <div>
          <PriceDrop />
        </div>
        <p>{lede}</p>
      </div>
    </>
  )
}
