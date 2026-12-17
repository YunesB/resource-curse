import { type CSSProperties, useId } from 'react'
import { ChannelMark, type ChannelId } from '@/entities/resource-curse'
import { META_ANALYSIS, papers } from '../model/studies'
import { ChannelModel } from './channel-model'
import { OilDrop } from './oil-drop'
import './channels-diagram.css'

export type ChannelsState = 'curse' | 'counter' | ChannelId | 'all'

const routes = [
  {
    id: 'economy',
    label: 'Экономика',
    color: '#85c8ff',
    path: 'M500 280C500 385 167 304 167 484',
    chain: ['Сырьевой бум', 'Рост издержек', 'Риск потери рынков'],
    topic: 'Brent и тенге',
    href: '#read',
  },
  {
    id: 'tax',
    label: 'Бюджет',
    color: '#7edfc3',
    path: 'M500 280V484',
    chain: ['Доходы от добычи', 'Меньше нужды в налогах', 'Слабее контроль?'],
    topic: 'Деньги Нацфонда',
    href: '#open',
  },
  {
    id: 'institutions',
    label: 'Институты',
    color: '#d0adff',
    path: 'M500 280C500 385 833 304 833 484',
    chain: ['Правила доступа', 'Выбор компаний', 'Вложения или рента?'],
    topic: 'Оценки управления',
    href: '#questions-3',
  },
] as const

function Pool() {
  return (
    <svg className="cd-pool" viewBox="0 0 600 130" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: 15 }, (_, i) => {
        const r = 15 + i * i * 1.31
        return (
          <ellipse
            key={i}
            cx="300"
            cy="65"
            rx={r}
            ry={r * 0.205}
            vectorEffect="non-scaling-stroke"
            opacity={0.85 - i * 0.055}
          />
        )
      })}
    </svg>
  )
}

function Study({ meta }: { meta: boolean }) {
  return (
    <div className="cd-study" key={meta ? 'meta' : 'original'}>
      {meta ? (
        <>
          <svg
            className="cd-lines cd-orbit"
            aria-hidden
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
          >
            <ellipse
              cx="500"
              cy="579"
              rx="405"
              ry="116"
              transform="matrix(1 -.17284 0 1 0 86.42)"
            />
          </svg>
          {papers.map(({ x, y }, i) => (
            <i
              key={i}
              className="cd-paper"
              style={{
                left: x / 10 + '%',
                top: y / 10 + '%',
                animationDelay: i * 12 + 'ms',
              }}
            />
          ))}
          <p className="cd-note cd-left">
            <b className="display">{papers.length}</b>исследования
          </p>
          <p className="cd-note cd-right">
            <b className="display">{META_ANALYSIS.estimates}</b>оценок
          </p>
          <p className="cd-caption">
            <span className="cd-dot" />
            Одна точка — одно исследование
          </p>
        </>
      ) : (
        <>
          <svg className="cd-lines" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden>
            <path d="M15 335H257L432 415M985 505H740L611 569" />
          </svg>
          <p className="cd-note cd-left">
            <b className="display">1971</b>
            <span>Экспорт сырья / ВВП</span>
          </p>
          <p className="cd-note cd-right">
            <b className="display">1971–1989</b>
            <span>Темп роста экономики</span>
          </p>
          <p className="cd-caption">По доле экспорта в ВВП нельзя судить о запасах в недрах.</p>
        </>
      )}
    </div>
  )
}

type Props = { state: ChannelsState; onSelect: (channel: ChannelId) => void }

function Routes({ state, onSelect }: Props) {
  const id = useId()
  const all = state === 'all'
  const selected = routes.find((route) => route.id === state)
  return (
    <>
      <svg
        className="cd-lines cd-paths"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          {routes.map((route, i) => (
            <linearGradient
              key={route.id}
              id={id + i}
              gradientUnits="userSpaceOnUse"
              x1="500"
              y1="280"
              x2={167 + 333 * i}
              y2="484"
            >
              <stop stopColor="#efb567" />
              <stop offset=".9" stopColor={route.color} />
            </linearGradient>
          ))}
        </defs>
        {routes.map((route, i) => {
          const active = all || route.id === state
          return (
            <g key={route.id} stroke={`url(#${id}${i})`} opacity={active ? 1 : 0.32}>
              <path d={route.path} strokeWidth={active ? 2 : 1} />
              {active && (
                <path
                  d={route.path}
                  className="cd-pulse"
                  strokeWidth={4}
                  pathLength="100"
                  strokeLinecap="round"
                />
              )}
            </g>
          )
        })}
      </svg>
      <div
        className="cd-map"
        role="group"
        aria-label={all ? 'Перейти к разбору данных' : 'Выбрать гипотезу'}
      >
        {routes.map((route) => {
          const current = route.id === state
          const style = { '--channel': route.color } as CSSProperties
          const body = (
            <>
              <span className="cd-model">
                <ChannelModel channel={route.id} />
              </span>
              <span className="cd-name">
                <span aria-hidden>
                  <ChannelMark channel={route.id} />
                </span>
                {route.label}
              </span>
            </>
          )
          return all ? (
            <a href={route.href} key={route.id} style={style}>
              {body}
              <span className="cd-topic">
                {route.topic} <span aria-hidden>↗</span>
              </span>
            </a>
          ) : (
            <button
              type="button"
              key={route.id}
              style={style}
              aria-pressed={current}
              onClick={() => onSelect(route.id)}
            >
              {body}
            </button>
          )
        })}
      </div>
      {selected && (
        <ol key={state} className="cd-chain" aria-label="Возможный механизм">
          {selected.chain.map((text, i) => (
            <li key={text}>
              {i > 0 && (
                <svg viewBox="0 0 24 18" aria-hidden fill="none">
                  <path d="M1 9H22M15 2L22 9L15 16" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              )}
              {text}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

export function ChannelsDiagram({ state, onSelect }: Props) {
  const study = state === 'curse' || state === 'counter'
  return (
    <div className="cd" data-mode={study ? state : 'routes'}>
      <Pool />
      <OilDrop />
      {study ? <Study meta={state === 'counter'} /> : <Routes state={state} onSelect={onSelect} />}
    </div>
  )
}
