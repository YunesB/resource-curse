import { CHANNEL_NAME, ChannelMark, type ChannelId } from '@/entities/resource-curse'
import './channels-diagram.css'

export type ChannelsState = 'curse' | 'counter' | 'economy' | 'tax' | 'institutions' | 'all'

const ORDER: ChannelsState[] = ['curse', 'counter', 'economy', 'tax', 'institutions', 'all']

const CHANNELS: { id: ChannelId; mechanism: string; cite: string }[] = [
  {
    id: 'economy',
    mechanism: 'Реальное укрепление валюты может осложнить конкуренцию другим экспортёрам.',
    cite: 'Corden & Neary 1982 · Chen & Rogoff 2003',
  },
  {
    id: 'tax',
    mechanism:
      'Если бюджет меньше зависит от налогов граждан, их влияние на власть может ослабнуть.',
    cite: 'Ross 2001 · Haber & Menaldo 2011',
  },
  {
    id: 'institutions',
    mechanism: 'Правила влияют на выбор между вложениями в производство и борьбой за ренту.',
    cite: 'Mehlum и др. 2006 · Arezki & Brückner 2011',
  },
]

/**
 * Oil at the top, the three channels it works through, the outcome at the
 * bottom. Each step of the theory chapter reveals one more piece.
 */
export function ChannelsDiagram({ state }: { state: ChannelsState | null }) {
  const at = state ? ORDER.indexOf(state) : -1
  const split = at >= 1
  const institutions = at >= ORDER.indexOf('institutions')

  return (
    <div className="cd" data-state={state ?? 'none'}>
      <div className="cd-oil">
        <span className="cd-oil-name">Нефть и газ</span>
        <span className="cd-oil-sub">рента от недр</span>
      </div>

      <ol className="cd-channels" aria-label="Три гипотезы">
        {CHANNELS.map((c, i) => {
          const reached = at >= 2 + i
          const current = state === c.id || state === 'all'
          return (
            <li
              key={c.id}
              className={`cd-channel${reached ? ' is-reached' : ''}${current ? ' is-current' : ''}`}
              aria-hidden={!reached}
            >
              <span className="cd-branch" />
              <div className="cd-card">
                <p className="cd-name">
                  <span aria-hidden>
                    <ChannelMark channel={c.id} size={13} />
                  </span>
                  {CHANNEL_NAME[c.id]}
                </p>
                <p className="cd-mech">{c.mechanism}</p>
                <p className="cd-cite">{c.cite}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className={`cd-outcome${split ? ' is-split' : ''}`}>
        <p className="cd-decides" aria-hidden={!split}>
          {institutions ? 'Одно из условий — качество институтов' : 'От чего зависит результат?'}
        </p>
        <div className="cd-outs">
          <div className="cd-out is-curse">
            <b>Риск</b>
            <span>Более медленный рост</span>
          </div>
          <div className="cd-out is-blessing" aria-hidden={!split}>
            <b>Возможность</b>
            <span>Более быстрый рост</span>
          </div>
        </div>
      </div>
    </div>
  )
}
