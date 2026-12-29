import { useContext, useLayoutEffect, useRef, useState } from 'react'
import {
  StrengthBar,
  RULE,
  RANGES,
  splitLinks,
  shiftLabel,
  comparisonLabel,
  STRENGTH_LABEL,
  formatAgreement,
  formatReason,
  linkDirection,
  methodLink,
  pairYears,
  rateLink,
  type Link,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import {
  WITH_DATA,
  METHOD_MOVERS,
  IN_BOTH,
  SHIFT_ROWS,
  SHIFT_GROUPS,
  WEAKER_ROWS,
  type ShiftRow,
} from '../model/rows'
import {
  BOUNDARIES,
  ORIGINAL_BOUNDARY,
  EXCLUDED,
  EXCLUDED_WEAKER,
  LAST_BOUNDARY,
  COMMON_INDICATORS,
  FIVE_COMPARISON,
} from '../model/boundaries'
import { ScrollHint } from '@/shared/ui/scroll-hint'
import { BoundaryView } from '../model/boundary-view'
import { BoundaryPlot } from './boundary-plot'
import './link-shift.css'
import { MembershipTable, ThreeLists } from './indicator-lists'

export type ShiftState =
  'before' | 'after' | 'rates' | 'sample' | 'lists' | 'total' | 'common' | 'recount' | 'boundary'

export type Pair = {
  extra?: boolean
  label: string
  note?: string
  description?: string
  before: Link
  after: Link
}
const revenue: Pair = {
  label: 'Выручка от экспорта',
  description: 'Как за год изменилась выручка от продажи всех товаров и услуг за рубеж в долларах.',
  before: methodLink('exp', 'changes-p1'),
  after: methodLink('exp', 'changes-p2'),
}
const examples = {
  before: [
    {
      label: 'Курс доллара в тенге',
      before: methodLink('kzt', 'changes-p1'),
      after: methodLink('kzt', 'changes-p2'),
    },
    revenue,
  ],
  after: [
    {
      label: 'Объём экспорта',
      extra: true,
      description:
        'Рост объёма экспорта без учёта цен. В итог по показателям входит только изменение выручки.',
      before: rateLink('exportGrowth', 'p1'),
      after: rateLink('exportGrowth', 'p2'),
    },
    revenue,
  ],
  rates: [
    {
      label: 'Темп роста ВВП',
      extra: true,
      description: 'На сколько процентов за год вырос или сократился выпуск без учёта цен.',
      note: `Здесь сопоставляем темп роста ВВП с изменением цены нефти за год (${formatSigned(rateLink('growth', 'p1').r!, 3)} в 2007–2016 годах). На вкладке «Все 15» в столбце значений сравнивали тот же темп с самой ценой нефти (${formatSigned(methodLink('growth', 'levels-p1').r!, 3)}).`,
      before: rateLink('growth', 'p1'),
      after: rateLink('growth', 'p2'),
    },
    {
      label: 'Изменение темпа роста ВВП',
      description:
        'Из темпа роста за этот год вычитаем темп за прошлый год. Разница измеряется в процентных пунктах.',
      before: methodLink('growth', 'changes-p1'),
      after: methodLink('growth', 'changes-p2'),
    },
  ],
} satisfies Record<string, Pair[]>

function compare(a: number, b: number) {
  if (a === b) return 'та же'
  return b < a ? 'ослабла' : 'усилилась'
}

function Details({ description, before, after, note }: Pair) {
  return (
    <section>
      {note && <p className="ls-note">{note}</p>}
      {description && <h4>{description}</h4>}
      {[before, after].map((link) => (
        <div key={link.period}>
          <p>
            {pairYears(link)} · {link.points.length}{' '}
            {plural(link.points.length, 'год', 'года', 'лет')}
          </p>
          {link.r === null ? (
            formatReason(link)
          ) : (
            <>
              <b data-strength={link.strength}>{STRENGTH_LABEL[link.strength]}</b> ·{' '}
              {linkDirection(link)}
              <p>
                Коэффициент {formatSigned(link.r, 3)}
                {link.sign !== null && ` · ${formatAgreement(link)}`}
              </p>
            </>
          )}
        </div>
      ))}
      {before.r !== null && after.r !== null && (
        <p>
          Связь с ценой нефти {compare(before.magnitude, after.magnitude)}.{' '}
          {before.r * after.r < 0 && 'Направление сменилось. '}Сравниваем расстояния до нуля без
          учёта знака — {formatNumber(before.magnitude, 3)} и {formatNumber(after.magnitude, 3)}.{' '}
          {after.magnitude < before.magnitude &&
            before.strength === after.strength &&
            'Связь ослабла внутри одной категории. '}
          Ниже {formatNumber(RULE.moderate, 1)} связь слабая, от {formatNumber(RULE.moderate, 1)} до{' '}
          {formatNumber(RULE.strong, 1)} — умеренная, от {formatNumber(RULE.strong, 1)} — сильная.
        </p>
      )}
      <p>
        Чем ближе коэффициент к нулю, тем слабее связь. Плюс означает движение в одну сторону, минус
        — в разные.
      </p>
    </section>
  )
}

type Select = (pair: Pair) => void

function Examples({
  state,
  select,
  open,
}: {
  state: keyof typeof examples
  select: Select
  open: () => void
}) {
  const pairs: Pair[] = examples[state]
  return (
    <div className="ls-pairs">
      <div className="ls-topline">
        {state === 'before' ? (
          <>
            <p>Связь с ценой нефти</p>
            <button type="button" className="ls-enlarge" aria-haspopup="dialog" onClick={open}>
              Какие 4 совпали? ↗
            </button>
          </>
        ) : (
          <p>Связь с изменением цены нефти за год</p>
        )}
      </div>
      {pairs.map((pair) => (
        <button key={pair.label} type="button" aria-haspopup="dialog" onClick={() => select(pair)}>
          <strong>
            {pair.label} <span aria-hidden>↗</span>
          </strong>
          {state !== 'before' && (
            <span className="ls-scope" data-included={!pair.extra}>
              {!pair.extra ? 'Берём в расчёт' : 'Для сравнения'}
            </span>
          )}
          <StrengthBar link={pair.before} />
          <StrengthBar link={pair.after} />
          {pair.before.r !== null && pair.after.r !== null && (
            <span className="ls-result">
              Связь {compare(pair.before.magnitude, pair.after.magnitude)}
            </span>
          )}
        </button>
      ))}
      <p>
        {state === 'before'
          ? 'У курса связь стала слабой. У выручки она чуть ослабла, но осталась сильной.'
          : state === 'after'
            ? 'С 2017 года связь с объёмом усилилась, но с выручкой она по-прежнему теснее.'
            : 'С темпом роста связь ослабла. С изменением темпа — усилилась.'}
      </p>
    </div>
  )
}

const lastCut = LAST_BOUNDARY.year

function Sample({ open }: { open: () => void }) {
  return (
    <div className="ls-sample">
      <div className="ls-topline">
        <span>Связь с ценой нефти</span>
        <button type="button" className="ls-enlarge" aria-haspopup="dialog" onClick={open}>
          Сверить списки ↗
        </button>
      </div>
      <section>
        <b className="display">
          {METHOD_MOVERS.length} из {WITH_DATA.length}
        </b>
        <div>
          <h4>Два способа расчёта</h4>
          <span>
            Взяли изменения за год вместо значений. Хотя бы в одном периоде категория стала выше или
            ниже.
          </span>
        </div>
      </section>
      <section>
        <b className="display">
          {WEAKER_ROWS.length} из {SHIFT_ROWS.length}
        </b>
        <div>
          <h4>Два периода</h4>
          <span>
            По годовым изменениям связь после 2016-го слабее. Число хоть немного ближе к нулю.
          </span>
        </div>
      </section>
      <div className="ls-overlap">
        <h4>В обе восьмёрки вошли {IN_BOTH.length} показателя</h4>
        <ul>
          {IN_BOTH.map(({ ind }) => (
            <li key={ind.id}>{shiftLabel(ind)}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const yearsPerSide = LAST_BOUNDARY.year - ORIGINAL_BOUNDARY.year
const order = [...SHIFT_GROUPS.lower, ...SHIFT_GROUPS.same, ...SHIFT_GROUPS.higher]
const excluded = order
  .filter((row) => EXCLUDED.includes(row))
  .map((row) => ({ row, short: splitLinks(row.ind.id, lastCut).after }))
  .sort((a, b) => b.short.points.length - a.short.points.length)
function yearCount(n: number) {
  return `${n} ${plural(n, 'год', 'года', 'лет')}`
}
type CheckState = 'total' | 'common' | 'recount' | 'boundary'
type CheckProps = { select: Select; showList: (state: CheckState) => void }

function pairFor(row: ShiftRow, state: CheckState): Pair {
  const { ind, before, after } = row
  let note
  if (state === 'common') {
    const removed = excluded.find((e) => e.row === row)
    if (removed) {
      const { short } = removed
      note = `Исключаем из общего списка. После ${lastCut}-го есть только ${yearCount(short.points.length)} данных (${pairYears(short)}). Нужно хотя бы ${yearCount(RULE.minYears)}. Ниже исходный расчёт с границей в ${ORIGINAL_BOUNDARY.year}-м.`
    } else {
      note = 'Показатель остаётся. Для всех семи вариантов хватает данных в обоих периодах.'
    }
  }
  if (state === 'recount') {
    if (FIVE_COMPARISON.categoryOnly.includes(row))
      note = `Только в первой пятёрке. Связь перешла в более слабую категорию. После ${lastCut}-го есть данные лишь за ${yearCount(splitLinks(ind.id, lastCut).after.points.length)}, а нужно ${RULE.minYears}.`
    else if (FIVE_COMPARISON.allSplitsOnly.includes(row))
      note =
        'Только во второй пятёрке. Связь ослабла, но осталась сильной. Для всех семи границ хватает данных.'
    else if (FIVE_COMPARISON.both.includes(row))
      note =
        'В обеих пятёрках. Связь перешла в более слабую категорию, и данных хватает для всех семи границ.'
  }
  return {
    label: shiftLabel(ind),
    note,
    description: comparisonLabel(ind, 'changes'),
    before,
    after,
  }
}

function Recount({ select, showList }: CheckProps) {
  const { both, categoryOnly, allSplitsOnly } = FIVE_COMPARISON
  function names(rows: ShiftRow[]) {
    return rows.map((row) => (
      <button
        key={row.ind.id}
        type="button"
        aria-haspopup="dialog"
        onClick={() => select(pairFor(row, 'recount'))}
      >
        {shiftLabel(row.ind)} <span aria-hidden>↗</span>
      </button>
    ))
  }
  return (
    <div className="ls-recount">
      <dl>
        <div>
          <dt>Сколько показателей проверяем?</dt>
          <dd className="display">
            {SHIFT_ROWS.length} − {EXCLUDED.length} = {COMMON_INDICATORS.length}
          </dd>
        </div>
        <div>
          <dt>У скольких связь ослабла?</dt>
          <dd className="display">
            {WEAKER_ROWS.length} − {EXCLUDED_WEAKER.length} = {ORIGINAL_BOUNDARY.weaker.length}
          </dd>
        </div>
      </dl>
      <section>
        <div className="ls-topline">
          <h4>В обеих пятёрках</h4>
          <button
            type="button"
            className="ls-enlarge"
            aria-haspopup="dialog"
            onClick={() => showList('recount')}
          >
            Сверить числа ↗
          </button>
        </div>
        <div className="ls-shared">{names(both)}</div>
      </section>
      <div className="ls-fifths">
        <section>
          <h4>Первая пятёрка</h4>
          <p>Связь перешла в более слабую категорию</p>
          {names(categoryOnly)}
        </section>
        <section>
          <h4>Вторая пятёрка</h4>
          <p>Связь ослабла, есть данные для 7 границ</p>
          {names(allSplitsOnly)}
        </section>
      </div>
    </div>
  )
}

function ShortSeries({ select, showList }: CheckProps) {
  return (
    <div className="ls-short">
      <div className="ls-year-title">
        Конец первого периода
        <b className="display">
          {yearsPerSide} + 1 + {yearsPerSide} = {BOUNDARIES.length}
        </b>
      </div>
      <div className="ls-dates" aria-label="Семь вариантов границы">
        {BOUNDARIES.map(({ year }) => (
          <span
            key={year}
            data-original={year === ORIGINAL_BOUNDARY.year || undefined}
            data-last={year === lastCut || undefined}
          >
            {year === ORIGINAL_BOUNDARY.year && <em>Исходная</em>}
            {year === lastCut && <em>Последняя</em>}
            {year}
          </span>
        ))}
      </div>
      <div className="ls-short-head">
        <span>
          Изменения за {lastCut + 1}–{RANGES.p2.changes[1]} годы
        </span>
        <span>Нужно {RULE.minYears} лет</span>
      </div>
      {excluded.map(({ row, short }) => (
        <button
          key={row.ind.id}
          data-removed="true"
          aria-haspopup="dialog"
          type="button"
          onClick={() => select(pairFor(row, 'common'))}
        >
          <span>
            <s>{shiftLabel(row.ind)}</s> <span aria-hidden>↗</span>
          </span>
          <span>{pairYears(short)}</span>
          <b>{yearCount(short.points.length)}</b>
        </button>
      ))}
      <div className="ls-topline">
        <div className="ls-totals">
          <p>
            Осталось{' '}
            <b className="display">
              {SHIFT_ROWS.length} − {EXCLUDED.length} = {COMMON_INDICATORS.length}
            </b>
          </p>
        </div>
        <button
          className="ls-enlarge"
          type="button"
          aria-haspopup="dialog"
          onClick={() => showList('common')}
        >
          Кого убрали? ↗
        </button>
      </div>
    </div>
  )
}

function Summary({ select, showList }: CheckProps) {
  const { lower, same, higher } = SHIFT_GROUPS
  function group(label: string, rows: ShiftRow[]) {
    return (
      <section>
        <h4>
          <b className="display">{rows.length}</b> {label}
        </h4>
        <div>
          {rows.map((row) => (
            <button
              key={row.ind.id}
              type="button"
              aria-haspopup="dialog"
              onClick={() => select(pairFor(row, 'total'))}
            >
              {shiftLabel(row.ind)} <span aria-hidden>↗</span>
            </button>
          ))}
        </div>
      </section>
    )
  }
  return (
    <div className="ls-summary">
      <div className="ls-topline">
        <div className="ls-totals">
          <p>
            Связь ослабла{' '}
            <b className="display">
              {lower.length} + {same.length} = {WEAKER_ROWS.length}
            </b>
          </p>
        </div>
        <button
          type="button"
          className="ls-enlarge"
          aria-haspopup="dialog"
          onClick={() => showList('total')}
        >
          Сверить числа ↗
        </button>
      </div>
      {group('Перешли в более слабую категорию', lower)}
      {group('Связь ослабла, но осталась сильной', same)}
      {group('Связь усилилась', higher)}
    </div>
  )
}

// A full-size, one-column alternative to the compact chart. Each row opens
// in place, so the reader can compare several calculations without losing position.
function LargeList({ state }: { state: CheckState }) {
  const [boundary] = useContext(BoundaryView)!
  const current = state === 'boundary' ? boundary : ORIGINAL_BOUNDARY
  const full = state === 'total'
  const rows =
    state === 'common'
      ? excluded.map(({ row }) => row)
      : full
        ? order
        : order.filter((row) => !EXCLUDED.includes(row))
  const total = full ? WEAKER_ROWS.length : current.weaker.length
  return (
    <div className="ls-list">
      {(state === 'boundary' || state === 'common') && (
        <div className="ls-recap">
          <p>
            <b>Один список для семи дат.</b> В 2020–2025 годах нужно шесть изменений. У выручки и
            импорта их пять, у долга и налоговых сборов четыре. Эти строки исключаем для всех дат.
          </p>
          {state === 'boundary' && (
            <p>
              <b>
                Почему {ORIGINAL_BOUNDARY.weaker.length} из {COMMON_INDICATORS.length}?
              </b>{' '}
              При границе в 2016-м связь ослабла у {WEAKER_ROWS.length} из {SHIFT_ROWS.length}. У
              трёх исключённых показателей связь ослабла, у налоговых сборов усилилась. Из восьми
              ослаблений осталось пять.
            </p>
          )}
          <p>
            <b>Почему 2013–2019?</b> Берём поровну дат вокруг 2016-го, когда нефть была дешевле, чем
            в соседние годы. Если сдвинуть границу на четыре года назад, до 2012-го, данных хватит.
            На четыре года вперёд, до 2020-го, уже нет. После него всего пять лет.
          </p>
        </div>
      )}
      {state === 'recount' && (
        <div className="ls-recap">
          <p>
            <b>Сколько показателей проверяем?</b> Из всех 12 убрали выручку от экспорта, импорт,
            долг и налоговые сборы. Для семи границ у них мало данных. Осталось {SHIFT_ROWS.length}{' '}
            − {EXCLUDED.length} = {COMMON_INDICATORS.length}.
          </p>
          <p>
            <b>У скольких связь ослабла?</b> Снова начинаем с исходного списка. В нём было восемь
            ослаблений. Из четырёх исключённых связь ослабла у трёх. У налоговых сборов она
            усилилась. Осталось {WEAKER_ROWS.length} − {EXCLUDED_WEAKER.length} ={' '}
            {ORIGINAL_BOUNDARY.weaker.length}.
          </p>
          <p>
            <b>В обеих пятёрках</b> —{' '}
            {FIVE_COMPARISON.both
              .map(({ ind }) => {
                const label = shiftLabel(ind)
                return label.startsWith('ВВП') ? label : label.toLowerCase()
              })
              .join(', ')}
            . В первой к ним добавлялся долг. У него связь стала слабой, но лет мало. Во второй к
            ним добавился ВВП в долларах. Связь ослабла внутри сильной категории, и данных хватает.
          </p>
        </div>
      )}
      <h4>
        {state === 'common'
          ? 'Четыре исключённых показателя'
          : `Граница в ${current.year}-м · Слабее у ${total} из ${rows.length}`}
      </h4>
      {state === 'common' ? (
        <p>
          При границе в 2016-м у трёх связь ослабла, у налоговых сборов усилилась. Откройте строку,
          чтобы проверить годы и числа.
        </p>
      ) : (
        <p>
          Сравниваем годовые изменения цены нефти и каждого показателя.{' '}
          {state === 'boundary'
            ? 'Стрелка вниз означает, что во втором периоде коэффициент ближе к нулю. Связь ослабла, даже если сам показатель вырос.'
            : 'Засчитываем любое приближение коэффициента к нулю.'}{' '}
          Откройте строку, чтобы сверить числа.
        </p>
      )}
      {rows.map((row) => {
        const original = pairFor(row, state)
        const pair =
          state === 'boundary' ? { ...original, ...splitLinks(row.ind.id, current.year) } : original
        const removed = state === 'common'
        return (
          <details key={row.ind.id}>
            <summary>
              <span>
                {pair.label}
                {removed && <small>Исключаем из списка</small>}
              </span>
              <span>
                {(full || removed ? WEAKER_ROWS.includes(row) : current.weaker.includes(row.ind))
                  ? 'ослабла'
                  : 'усилилась'}
              </span>
            </summary>
            <Details {...pair} />
          </details>
        )
      })}
    </div>
  )
}

const dialogTitles = {
  sample: 'Две восьмёрки',
  lists: 'Три восьмёрки',
  common: 'Кого исключили и почему?',
  total: 'Расчёт по показателям',
  recount: 'Как получилось 5 из 8',
  boundary: `Почему эти ${COMMON_INDICATORS.length}?`,
}

export function LinkShift({ state }: { state: ShiftState }) {
  const [detail, setDetail] = useState<Pair | keyof typeof dialogTitles>()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current
    if (!node || !detail) return
    node.showModal()
    node.scrollTop = 0
  }, [detail])
  const actions = { select: setDetail, showList: setDetail }
  const title = typeof detail === 'string' ? dialogTitles[detail] : detail?.label
  return (
    <div className="ls">
      {state === 'sample' ? (
        <Sample open={() => setDetail('sample')} />
      ) : state === 'lists' ? (
        <ThreeLists open={() => setDetail('lists')} />
      ) : state === 'common' ? (
        <ShortSeries {...actions} />
      ) : state === 'boundary' ? (
        <BoundaryPlot {...actions} />
      ) : state === 'recount' ? (
        <Recount {...actions} />
      ) : state === 'total' ? (
        <Summary {...actions} />
      ) : (
        <Examples state={state} select={setDetail} open={() => setDetail('sample')} />
      )}
      <dialog
        ref={dialog}
        className="ocp-dialog ls-dialog"
        aria-label={title}
        onClose={() => setDetail(undefined)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
      >
        <div>
          <header className="display">
            {title}
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </header>
          {detail === 'sample' || detail === 'lists' ? (
            <MembershipTable all={detail === 'lists'} />
          ) : typeof detail === 'string' ? (
            <LargeList state={detail} />
          ) : (
            detail && <Details {...detail} />
          )}
          {detail && <ScrollHint />}
        </div>
      </dialog>
    </div>
  )
}
