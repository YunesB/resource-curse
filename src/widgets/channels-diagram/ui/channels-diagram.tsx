import { CHANNEL_NAME, ChannelMark, type ChannelId } from '@/entities/resource-curse'
import './channels-diagram.css'

export type ChannelsState = 'curse' | 'counter' | 'economy' | 'tax' | 'institutions' | 'all'

const ORDER: ChannelsState[] = ['curse', 'counter', 'economy', 'tax', 'institutions', 'all']

const CHANNELS: { id: ChannelId; mechanism: string; cite: string }[] = [
  {
    id: 'economy',
    mechanism: 'Валюта крепнет, несырьевым отраслям тяжелее; курс следует за ценой сырья',
    cite: 'Corden & Neary 1982 · Chen & Rogoff 2003',
  },
  {
    id: 'tax',
    mechanism: 'Бюджет наполняют недра, а не налоги — гражданам труднее спросить с власти',
    cite: 'Ross 2001',
  },
  {
    id: 'institutions',
    mechanism: 'Выгоднее делить ренту, чем производить; растёт коррупция',
    cite: 'Arezki & Brückner 2011 · Mehlum и др. 2006',
  },
]

/**
 * Oil at the top, the three channels it works through, the outcome at the
 * bottom. Each step of the theory chapter reveals one more piece.
 */
export function ChannelsDiagram({ state }: { state: ChannelsState | null }) {
  const at = state ? ORDER.indexOf(state) : -1
  const split = at >= 1
  const decided = at >= ORDER.indexOf('institutions')

  return (
    <div className="cd" data-state={state ?? 'none'}>
      <div className="cd-oil">
        <span className="cd-oil-name">Нефть и газ</span>
        <span className="cd-oil-sub">рента от недр</span>
      </div>

      <ol className="cd-channels">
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
                  <ChannelMark channel={c.id} size={13} />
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
          {decided ? 'Исход решают институты · Mehlum и др. 2006' : 'Что решает исход?'}
        </p>
        <div className="cd-outs">
          <div className="cd-out is-curse">
            <b>Проклятие</b>
            <span>медленнее рост, хуже управление, реже демократия</span>
          </div>
          <div className="cd-out is-blessing" aria-hidden={!split}>
            <b>Благословение</b>
            <span>Норвегия, Ботсвана</span>
          </div>
        </div>
      </div>
    </div>
  )
}
