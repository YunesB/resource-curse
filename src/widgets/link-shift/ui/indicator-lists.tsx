import { useId, useState } from 'react'
import {
  RULE,
  STRENGTH_WORD,
  comparisonLabel,
  methodLink,
  movesWithMethod,
  pairYears,
  shiftLabel,
  splitLinks,
  type Link,
} from '@/entities/resource-curse'
import { formatSigned, plural } from '@/shared/lib/format'
import { COMMON_INDICATORS, LAST_BOUNDARY, LISTS, MEMBERSHIP } from '../model/boundaries'
import { METHOD_MOVERS, SHIFT_ROWS, WEAKER_ROWS, WITH_DATA } from '../model/rows'
import './indicator-lists.css'

type Member = (typeof MEMBERSHIP)[number]
const nameOf = ({ ind }: Member) =>
  ind.id === 'cpi' ? 'Индекс восприятия коррупции' : shiftLabel(ind)
const first = `${METHOD_MOVERS.length} из ${WITH_DATA.length}`
const second = `${WEAKER_ROWS.length} из ${SHIFT_ROWS.length}`

// One shared block and three additions. Every group is readable without
// opening the calculation, including on a narrow screen.
export function ThreeLists({ open }: { open: () => void }) {
  const groups = [
    [first, 'Другой способ изменил категорию', LISTS.method],
    [second, 'Связь ослабла после 2016-го', LISTS.weaker],
    [`${COMMON_INDICATORS.length} показателей`, 'Хватает лет для 7 границ', LISTS.eligible],
  ] as const
  const names = (rows: Member[]) => (
    <ul>
      {rows.map((row) => (
        <li key={row.ind.id} data-id={row.ind.id}>
          {nameOf(row)}
        </li>
      ))}
    </ul>
  )
  return (
    <div className="ls-sets">
      <section>
        <h4>
          <b>Общие для всех трёх</b>
          <button type="button" className="ls-enlarge" aria-haspopup="dialog" onClick={open}>
            Сверить списки ↗
          </button>
        </h4>
        {names(LISTS.shared)}
      </section>
      {groups.map(([title, reason, rows]) => (
        <section key={title}>
          <h4>
            <b>{title}</b>
            <span>{reason}</span>
          </h4>
          {names(rows)}
        </section>
      ))}
    </div>
  )
}

function result(link: Link) {
  return link.r === null
    ? `Мало лет (${link.points.length})`
    : `${formatSigned(link.r, 3)} · ${STRENGTH_WORD[link.strength]}`
}

function MembershipDetail({ row, all }: { row: Member; all: boolean }) {
  const { ind, before, after, weaker, eligible } = row
  const changed = [before, after].filter((link) => movesWithMethod(ind.id, link.period))
  const last = splitLinks(ind.id, LAST_BOUNDARY.year).after
  return (
    <div className="ls-proof">
      <strong>{comparisonLabel(ind, 'changes')}</strong>
      <p>
        <b>Сменилась ли категория?</b>{' '}
        {changed.length === 2
          ? 'Да, в обоих периодах. В первую восьмёрку показатель включаем один раз.'
          : changed.length === 1
            ? `Да. В ${pairYears(changed[0])} годах у самих значений и годовых изменений разные категории связи.`
            : 'При переходе от значений к изменениям категория осталась той же.'}
      </p>
      <dl>
        {[before, after].map((link) => (
          <div key={link.period} data-changed={changed.includes(link) || undefined}>
            <dt>{pairYears(link)}</dt>
            <dd>
              Значения <b>{result(methodLink(ind.id, `levels-${link.period}`))}</b>
            </dd>
            <dd>
              Изменения за год <b>{result(link)}</b>
            </dd>
          </div>
        ))}
      </dl>
      <p>
        <b>Ослабла ли связь после 2016-го?</b>{' '}
        {before.r === null || after.r === null ? (
          `Сравнить нельзя. В каждом периоде нужно хотя бы ${RULE.minYears} лет с данными.`
        ) : (
          <>
            По годовым изменениям было {formatSigned(before.r, 3)}, стало {formatSigned(after.r, 3)}
            .{' '}
            {weaker
              ? 'Число ближе к нулю. Связь ослабла.'
              : 'Число дальше от нуля. Связь усилилась.'}
          </>
        )}
      </p>
      {all && (
        <p>
          <b>Хватает ли лет для семи границ?</b>{' '}
          {eligible
            ? `При любой границе в каждом периоде есть хотя бы ${RULE.minYears} лет с данными.`
            : weaker === null
              ? 'Уже при границе в 2016-м слишком мало лет в первом периоде.'
              : `После ${LAST_BOUNDARY.year}-го есть только ${last.points.length} ${plural(last.points.length, 'год', 'года', 'лет')} с данными. Нужно хотя бы ${RULE.minYears}.`}
        </p>
      )}
    </div>
  )
}

function MembershipRow({ row, all }: { row: Member; all: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  return (
    <>
      <tr data-both={(row.method && row.weaker) || undefined}>
        <th scope="row">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={id}
            onClick={() => setExpanded(!expanded)}
          >
            {nameOf(row)} <span aria-hidden>›</span>
          </button>
        </th>
        <td data-counted={row.method || undefined}>{row.method ? 'Да' : 'Нет'}</td>
        <td data-counted={row.weaker || undefined}>
          {row.weaker === null ? 'Мало лет' : row.weaker ? 'Да' : 'Нет'}
        </td>
        {all && <td data-counted={row.eligible || undefined}>{row.eligible ? 'Да' : 'Нет'}</td>}
      </tr>
      <tr hidden={!expanded} id={id}>
        <td colSpan={all ? 4 : 3}>{expanded && <MembershipDetail row={row} all={all} />}</td>
      </tr>
    </>
  )
}

export function MembershipTable({ all }: { all: boolean }) {
  const revenue = MEMBERSHIP.find(({ ind }) => ind.id === 'exp')!
  return (
    <div className="ls-match" data-three={all || undefined}>
      {all ? (
        <p>Сменилась категория связи? Связь ослабла после 2016-го? Хватает лет для семи границ?</p>
      ) : (
        <p>
          <b>Курс доллара вошёл в оба списка.</b> Выручка от экспорта — только во второй. Оба
          способа дают сильную связь. После 2016-го она чуть ослабла, с{' '}
          {formatSigned(revenue.before.r!, 3)} до {formatSigned(revenue.after.r!, 3)}.
        </p>
      )}
      <p>Первые {LISTS.shared.length} строки общие. Нажмите на название для проверки.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Показатель</th>
            <th scope="col">
              <b>{first}</b>
              {all ? 'Два способа' : 'Категория сменилась?'}
            </th>
            <th scope="col">
              <b>{second}</b>
              {all ? 'Два периода' : 'Связь ослабла?'}
            </th>
            {all && (
              <th scope="col">
                <b>7 границ</b>Есть данные
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {MEMBERSHIP.map((row) => (
            <MembershipRow key={row.ind.id} row={row} all={all} />
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Всего</th>
            <td>{first}</td>
            <td>{second}</td>
            {all && <td>{COMMON_INDICATORS.length}</td>}
          </tr>
        </tfoot>
      </table>
      <p>
        По зарплатам и ставке ИПН нет годовых данных. У индекса восприятия коррупции в первом
        периоде лишь четыре годовых изменения. Сравнить способы можно по второму периоду.
      </p>
    </div>
  )
}
