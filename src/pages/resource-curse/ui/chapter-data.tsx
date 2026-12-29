import { useContext } from 'react'
import { IncomeChangeExample, IncomeCheck } from '@/widgets/indicator-board'
import {
  incomeSample,
  incomeSampleLabel,
  MethodView,
} from '@/widgets/indicator-board/model/method-view'
import { BoundaryView, ORIGINAL_BOUNDARY } from '@/widgets/link-shift'
import {
  GOVERNANCE_YEARS,
  KZT_LINKS,
  indicator,
  kazSeries,
  source,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned } from '@/shared/lib/format'
import {
  STEPS,
  FIGURES,
  type Step,
  type BudgetStep,
  type OilStep,
  type QuestionStep,
  type TheoryStep,
} from '../model/chapters'
import { ChartTable } from '@/shared/ui/chart'
import finance from '@/shared/data/finance.json'
import { BudgetView } from '../model/budget-view'
import {
  ALTERNATIVES_TABLE,
  BOARD_TABLE,
  BOUNDARY_TABLE,
  splitTable,
  SAMPLE_TABLE,
  LISTS_TABLE,
  COMMON_TABLE,
  courseTable,
  COVERAGE_TABLE,
  EXPORT_COMPARISON,
  EXPORT_YEARS,
  GROWTH_COMPARISON,
  FISCAL_TABLE,
  MONTHLY_TABLE,
  OMISSIONS_TABLES,
  GOVERNANCE_TABLE,
  GROWTH_TABLE,
  METHOD_TABLE,
  perPersonTable,
  OIL_TABLE,
  READ_TABLE,
  SHIFT_TABLE,
  SHOCK_TABLE,
} from '../model/tables'

const theory = STEPS.filter((s): s is TheoryStep => s.chapter === 'theory')
const works = [...new Set(theory.flatMap((s) => s.works ?? []))]

function OilTables({ step }: { step: OilStep }) {
  return (
    <>
      <div className="ocp-oil-years">
        <ChartTable table={OIL_TABLE} expanded={step.state === 'brent' || step.state === 'kzt'} />
      </div>
      <ChartTable table={SHOCK_TABLE} expanded={step.state === 'shock'} />
      <details className="chart-table" open={step.state === 'figures'}>
        <summary>Структура экономики и курс</summary>
        <ul>
          {FIGURES.map((f) => (
            <li key={f.text}>
              <b>{f.value}</b> {f.text}.{' '}
              <span>
                {f.sub} · {f.src}
              </span>
              {f.detail && <span>{f.detail}</span>}
            </li>
          ))}
        </ul>
      </details>
      {step.state === 'figures' ? (
        <p>
          У каждой полосы свои 100%. Для топлива это вся выручка от экспорта товаров, для
          обрабатывающей промышленности — весь ВВП, для переводов из Нацфонда — все доходы
          республиканского бюджета.
        </p>
      ) : (
        <p>
          В таблице индексов за 100 принято значение каждого показателя в 2014 году. Индекс равен
          отношению к этому значению, умноженному на 100.
        </p>
      )}
    </>
  )
}

function StudyList({ step }: { step: TheoryStep | QuestionStep }) {
  const ids = step.works ?? works
  return (
    <ul className="ocp-studies">
      {ids.map((id) => {
        const study = source(id)
        return (
          <li key={id}>
            <b>{study.cite}</b>
            <p>{study.claim}</p>
            {study.url ? (
              <a className="link" href={study.url} target="_blank" rel="noreferrer">
                {study.title} ↗
              </a>
            ) : (
              <span>{study.title}</span>
            )}
          </li>
        )
      })}
      {step.data?.map((item) => (
        <li key={item.url}>
          <a className="link" href={item.url} target="_blank" rel="noreferrer">
            {item.provider} · {item.label} ↗
          </a>
        </li>
      ))}
    </ul>
  )
}

function QuestionData({ step }: { step: QuestionStep }) {
  const selection = useContext(BoundaryView)
  const view = useContext(MethodView)
  if (step.graphic === 'method') {
    const { tables, omit2015, period } = view![0]
    const all = !!tables[step.method]
    const sample = step.state === 'matrix' ? null : incomeSample(step.method, !all && omit2015)
    const firstYear = KZT_LINKS.levels[period].from
    const example = sample ? (
      <>
        <p>
          {sample.mode === 'levels'
            ? `ВВП в ценах каждого года делим на число жителей. При пересчёте в международные доллары учитываем разницу цен между странами. В 2008 и 2014 годах цена барреля была почти одинаковой. ВВП на человека отличался примерно на ${formatNumber(Math.round((kazSeries('gdppc')[2014] - kazSeries('gdppc')[2008]) / 100) * 100)} международных долларов.`
            : !all && omit2015
              ? 'Из расчёта исключили только изменение за 2015 год. Изменение за 2016-й по-прежнему считаем относительно 2015-го.'
              : 'Каждый год сравниваем с предыдущим. Кнопка «Без 2015» убирает из расчёта только изменение за 2015 год.'}
        </p>
        <p>
          {incomeSampleLabel(sample)} · {sample.points.length} пар ·{' '}
          <b>{formatSigned(sample.r!)}</b>
        </p>
        {sample.mode === 'changes' && <IncomeChangeExample />}
        <ChartTable table={perPersonTable(sample)} expanded={!all} />
        <IncomeCheck sample={sample} />
      </>
    ) : (
      <>
        <p>
          В первой полосе берём все годы, как в главе 4. Во второй убираем точку за {firstYear} год.
          В третьей сравниваем изменения за те же годы, что и во второй. Для изменения за{' '}
          {firstYear + 1}-й нужны цена нефти и курс за {firstYear}-й.
        </p>
        <ChartTable table={courseTable(period)} records expanded={!all} />
      </>
    )
    return (
      <>
        {!all && example}
        <ChartTable table={METHOD_TABLE} records expanded={all} />
        <p>
          Для 13 показателей можно сравнить два способа хотя бы в одном периоде. Для ИВК это только
          2017–2025 годы. Для зарплат и ставки ИПН у нас нет годовых данных. У 8 из 13 категория
          силы связи меняется. Учитываем и усиления, и ослабления. Каждый показатель считаем один
          раз, даже если категория меняется в обоих периодах.
        </p>
        <p>
          Только в первом периоде категория сменилась у одного показателя, только во втором — у
          пяти. В обоих периодах она сменилась у двух — ВВП на человека и изменения инфляции. Всего
          1 + 5 + 2 = 8 разных показателей.
        </p>
        <p>
          В строке «Темп роста ВВП» с ценой нефти сравниваем сам темп роста. С изменением цены
          сравниваем, на сколько процентных пунктов этот рост ускорился или замедлился.
        </p>
        <p>
          Для каждого показателя берём одни и те же годы в обоих расчётах. Для цены нефти, курса,
          ВВП в долларах, ВВП на человека, экспорта, импорта, резервов и военных расходов считаем
          логарифм отношения нового значения к прошлогоднему. Для остальных показателей вычитаем
          прошлогоднее значение, например для инфляции получаем разницу в процентных пунктах.
        </p>
        {all && example}
      </>
    )
  }
  if (step.graphic === 'shift' || step.graphic === 'check') {
    const notes = {
      before:
        'Верхняя пара полос — курс доллара, нижняя — выручка от экспорта. В каждой паре сравниваем годовые изменения с изменением цены нефти. Сверху показаны 2007–2016 годы, снизу — с 2017-го. Для курса данные есть до 2025-го, для выручки — до 2024-го.',
      after:
        'Сравниваем изменение цены нефти с ростом объёма экспорта и с изменением выручки в долларах. С 2017 по 2024 год цена нефти и выручка менялись в одну сторону семь раз из восьми. Коэффициент учитывает ещё и размер изменений.',
      rates:
        'В первой строке берём темп роста ВВП и изменение цены нефти за год. Во вкладке «Все 15» в столбце значений брали тот же темп и саму цену нефти. Поэтому числа различаются. Во второй строке здесь сравниваем изменение цены с изменением темпа роста ВВП. Только эту строку учитываем в подсчёте ослаблений.',
      sample:
        'Сначала сравниваем сами значения и годовые изменения за одни и те же годы. Затем берём только изменения и сравниваем периоды. Сразу в обе восьмёрки попали курс доллара, ВВП на человека, изменение инфляции и военные расходы. Засчитываем год, когда известны изменения и цены нефти, и показателя. На коротком отрезке один год может сильно изменить вывод. Поэтому мы выбрали минимум в шесть таких лет для каждого периода. У индекса восприятия коррупции их хватает только во втором периоде.',
      common:
        'Пока делим годы после 2016-го. У выручки от экспорта, импорта и долга связь ослабла, у налоговых сборов усилилась. Исключаем их из всех семи вариантов, потому что после 2019-го у каждого меньше шести лет данных. Иначе при выборе года менялся бы и состав показателей.',
      lists:
        'В первом столбце считаем смену категории в любую сторону хотя бы в одном периоде. Во втором считаем любое ослабление по годовым изменениям после 2016-го. В третьем проверяем, есть ли шесть или больше лет с данными по обе стороны каждой из семи границ. В каждом столбце по восемь «Да». Первые четыре показателя входят во все три списка.',
      recount:
        'Пока оставили границу в 2016-м. Из пяти переходов в более слабую категорию убрали долг. Осталось четыре. Из трёх ослаблений внутри сильной категории убрали выручку и импорт. Остался ВВП в долларах. Итого 4 + 1 = 5. Налоговые сборы в число ослаблений не входили.',
      total:
        'Считаем, у скольких показателей связь с нефтью стала слабее после 2016-го. Это не мера зависимости всей экономики. Если коэффициент ближе к нулю, связь ослабла. У прямых инвестиций коэффициент сменил знак с +0,173 на −0,465. Второе число дальше от нуля. Связь усилилась. В разделе «Сравнение» был другой вопрос. Там меняли способ расчёта за одни и те же годы и считали все переходы между категориями, в том числе усиления.',
      boundary:
        'Выбранный год завершает первый период. В следующем году начинается второй. Подсветка показывает, где вывод о силе связи отличается от результата при границе в 2016-м. Стрелка вниз означает, что связь стала слабее. Сам показатель мог и вырасти. Считаем даже небольшое ослабление. Число таких случаев ничего не говорит о размере экономического эффекта.',
    }
    return (
      <>
        <p>{notes[step.state]}</p>
        {(step.state === 'common' || step.state === 'boundary') && (
          <p>
            В 2016-м нефть была дешевле, чем в 2015-м и 2017-м. Проверим по три даты с каждой
            стороны. Для границы в 2019-м есть ровно шесть изменений за 2020–2025 годы. Сам по себе
            2012-й годится — за 2007–2012 годы тоже шесть изменений. Но тогда нужна четвёртая дата
            справа, 2020-й. После него осталось только пять лет. Поэтому берём семь дат с 2013-го по
            2019-й.
          </p>
        )}
        {step.state === 'sample' && <ChartTable table={SAMPLE_TABLE} records expanded />}
        {step.state === 'lists' && <ChartTable table={LISTS_TABLE} records expanded />}
        {step.state === 'common' && <ChartTable table={COMMON_TABLE} records expanded />}
        {step.state === 'rates' && <ChartTable table={GROWTH_COMPARISON} records expanded />}
        {step.state === 'after' && (
          <>
            <ChartTable table={EXPORT_COMPARISON} records expanded />
            <ChartTable table={EXPORT_YEARS} expanded />
          </>
        )}
        {(step.state === 'recount' || step.state === 'boundary') && (
          <ChartTable
            table={splitTable(step.state === 'recount' ? ORIGINAL_BOUNDARY : selection![0])}
            records
            expanded
          />
        )}
        {step.state === 'boundary' && (
          <>
            <details className="chart-table">
              <summary>Как проверить расчёт для {selection![0].year} года</summary>
              <div className="ocp-reproduce">
                <p>
                  В файле{' '}
                  <a className="link" download href="/data/resource-curse-boundaries.csv">
                    «Все разбиения»
                  </a>{' '}
                  есть все 15 показателей. Сначала оставьте только те, у которых при каждой из семи
                  дат есть хотя бы шесть лет в обоих периодах. Проверьте столбцы <b>before_n</b> и{' '}
                  <b>after_n</b>. Таких показателей восемь.
                </p>
                <p>
                  Теперь выберите <b>boundary = {selection![0].year}</b>. В каждой строке сравните{' '}
                  <b>before_r</b> и <b>after_r</b> без знаков. Если второе число меньше, связь с
                  ценой нефти ослабла. Таких строк {selection![0].weaker.length} из 8. Одна из них —
                  курс доллара (<b>kzt</b>).
                </p>
                <p>
                  Чтобы получить эти числа из годовых изменений, откройте{' '}
                  <a className="link" href="/data/resource-curse-pairs.csv" download>
                    «Пары для расчёта»
                  </a>
                  . Выберите <b>scope = matrix</b>, <b>id = kzt</b> и <b>mode = changes</b>.
                  Оставьте оба значения <b>period</b> — этот столбец делит годы по исходной границе
                  в 2016-м.
                </p>
                <p>
                  По столбцу <b>year</b> разделите строки на 2007–{selection![0].year} и{' '}
                  {selection![0].year + 1}–2025 годы. В каждой группе найдите корреляцию Пирсона
                  между <b>x</b> и <b>y</b>. Для другого показателя замените <b>kzt</b> на его код
                  из «Всех разбиений».
                </p>
                <a className="link" href="#method">
                  Как считаем годовые изменения ↗
                </a>
              </div>
            </details>
            <p>
              Ещё одна проверка в главе 6 —{' '}
              <a className="link" href="#open-limits">
                как влияет пропуск одного года ↗
              </a>
            </p>
            <ChartTable table={BOUNDARY_TABLE} records expanded />
          </>
        )}
        <ChartTable
          table={SHIFT_TABLE}
          records
          expanded={step.state === 'before' || step.state === 'total'}
        />
        {step.state !== 'boundary' && <ChartTable table={BOUNDARY_TABLE} records />}
        <ChartTable table={ALTERNATIVES_TABLE} records />
        <p>
          Чем дальше коэффициент от нуля, тем сильнее связь с нефтью. Знак указывает направление.
          Обозначение Δ ln означает разность логарифмов значений за два соседних года.
        </p>
      </>
    )
  }
  if (step.state === 'report') return <StudyList step={step} />
  const [, base, latest] = GOVERNANCE_YEARS
  const limits = indicator('wgi_cc').intervals!.KAZ
  return (
    <>
      <p>
        Всемирный банк оценивает работу власти по опросам и мнениям экспертов. Здесь ноль служит
        ориентиром. Отрицательная оценка означает, что точка левее нуля. Среднее по странам за
        конкретный год может отличаться от нуля. У индекса восприятия коррупции из главы 3 своя
        шкала от 0 до 100.
      </p>
      <p>
        В квадратных скобках указан 90%-й доверительный интервал. Если повторять исследование на
        новых выборках, примерно 90 из 100 таких интервалов охватят истинное значение при верных
        предпосылках модели. Чем шире полоса, тем ниже точность оценки.
      </p>
      <p>
        У Казахстана по контролю коррупции интервал за {base} год заканчивается на{' '}
        {formatSigned(limits[base].upper, 3)}, а за {latest} год начинается с{' '}
        {formatSigned(limits[latest].lower, 3)}. Между ними всего{' '}
        {formatNumber(limits[latest].lower - limits[base].upper, 3)}. Вся новая полоса правее
        прежней, поэтому рост засчитываем. По размеру зазора нельзя судить, насколько изменилась
        жизнь людей. Если интервалы пересекаются, по одному этому признаку нельзя судить о
        статистической значимости разницы.
      </p>
      <ChartTable table={GOVERNANCE_TABLE} records expanded />
    </>
  )
}

function BudgetData({ step }: { step: BudgetStep }) {
  const [{ balance, coverage, omission, relativeToGDP }] = useContext(BudgetView)!
  if (step.state === 'growth')
    return (
      <>
        <div className="fi-data">
          <ChartTable table={GROWTH_TABLE} expanded />
        </div>
        <p>
          Всемирный банк учитывает разницу цен между странами. За один международный доллар в
          Казахстане можно купить столько же, сколько за доллар в США в 2021 году. В главе 5 ВВП на
          человека дан в текущих ценах каждого года. Здесь цены зафиксированы на уровне 2021 года.
        </p>
        <p>
          На линии каждый год сравниваем с 2006-м. Чтобы узнать, как изменился выпуск на человека с
          2014 по 2016 год, делим значение за 2016 год на значение за 2014-й и вычитаем единицу.
        </p>
        <ChartTable table={SHOCK_TABLE} />
      </>
    )
  if (step.graphic === 'outcome') {
    const [name, count, years] = COVERAGE_TABLE.rows[coverage]
    const chosen = step.state === 'fragile' ? omission.row.id : undefined
    const selected = OMISSIONS_TABLES.find(({ id }) => id === chosen)
    const year = omission.test.year
    return (
      <>
        {step.state === 'periods' ? (
          <>
            <p>
              <b>{name}</b> · {count === '—' ? 'нет данных по годам' : years}
            </p>
            <p>
              В таблице {COVERAGE_TABLE.rows.length} строк. Здесь все 15 показателей главы 3, цена
              Brent и три ряда по Нацфонду. Зелёные и сиреневые клетки показывают, за какие годы
              сравниваем изменения показателя и цены нефти. В серых есть только исходное значение, в
              тёмных данных нет.
            </p>
          </>
        ) : (
          <>
            <p>
              <b>«Без {year}»</b> означает, что пропускаем изменения показателя и цены нефти с{' '}
              {year - 1} по {year} год. {step.observation}
            </p>
            {selected && <ChartTable table={selected.table} expanded />}
            <p>
              Из 15 показателей у 13 достаточно данных за второй период. Для сравнения двух периодов
              в главе 5 подошли 12. У индекса восприятия коррупции в первом периоде всего четыре
              годовых изменения. Нужно хотя бы шесть.
            </p>
          </>
        )}
        <p>
          Темп роста реального ВВП и годовая инфляция уже выражены в процентах. Вычитаем
          прошлогодний темп из нынешнего. Разница в процентных пунктах (п. п.) показывает, на
          сколько ускорился или замедлился рост производства или цен.
        </p>
        <ChartTable table={COVERAGE_TABLE} expanded={step.state === 'periods'} />
        <details className="chart-table fi-omissions">
          <summary>
            {selected ? 'Другие показатели' : 'Пропуск одного годового изменения'} · 2017–2025
          </summary>
          {OMISSIONS_TABLES.filter(({ id }) => id !== chosen).map(({ id, table }) => (
            <ChartTable key={id} table={table} />
          ))}
        </details>
      </>
    )
  }
  const fund = finance.fund[balance]
  const taxShare = (year: 2023 | 2025) => {
    const row = finance.consolidated[year]
    const base = relativeToGDP ? row.gdp : row.total_tax
    const share = relativeToGDP ? row.nonoil_gdp_pct : row.nonoil_share_pct
    return `${formatNumber(row.nonoil_tax, 1)} ÷ ${formatNumber(base, 1)} ≈ ${formatNumber(share, relativeToGDP ? 2 : 1)}%`
  }
  return (
    <>
      {step.state === 'balance' && (
        <>
          <p>
            <b>Нацфонд · {balance} год · млрд ₸</b>
          </p>
          <p>
            Пунктир соединяет промежуточные итоги. Из поступлений вычитаем расходы и получаем{' '}
            {formatSigned(fund.inflows - fund.total_uses, 3)}. Прибавляем инвестиционный доход{' '}
            {formatNumber(fund.investment_income, 3)} (в том числе курсовая разница{' '}
            {formatSigned(fund.fx_in_investment, 3)}) и учитываем поправку{' '}
            {formatSigned(fund.other_adjustments, 3)}.
          </p>
          <p>
            Без поправки на инфляцию остаток вырос на{' '}
            <b>{formatNumber(fund.balance_change, 3)} млрд ₸</b>. Делим на тысячу и округляем до
            сотых — получаем <b>{formatNumber(fund.balance_change / 1000, 2)} трлн ₸</b>. Если
            складывать уже округлённые подписи на графике, итог может отличаться. {step.observation}
          </p>
        </>
      )}
      {step.state === 'gap' && (
        <p>
          Общий дефицит учитывает оба источника доходов. В сценариях без одного или обоих источников
          увеличиваем дефицит на сумму исключённых доходов при тех же расходах. Ненефтяной дефицит в
          отчёте рассчитан без обоих источников.
        </p>
      )}
      {step.state === 'taxes' && (
        <p>
          <b>
            {relativeToGDP ? 'Ненефтяные сборы к ВВП' : 'Доля ненефтяных сборов во всех налогах'}
          </b>
          . Суммы в млрд ₸.
          <br />
          2023 · {taxShare(2023)}
          <br />
          2025 · {taxShare(2025)}
        </p>
      )}
      <p>
        Республиканский бюджет — бюджет центрального правительства. Если добавить к его налогам
        сборы местных бюджетов, получим налоги государственного бюджета. В консолидированном бюджете
        учитываем ещё и налоги, поступившие в Нацфонд.
      </p>
      {step.graphic === 'taxes' && (
        <>
          <p>
            В 2025 году налоги консолидированного бюджета составили 26 913,4 млрд ₸, а
            государственного — 23 188,2 млрд ₸. Разница в 3 725,2 млрд ₸ совпадает после округления
            с прямыми налогами нефтяного сектора, поступившими в Нацфонд.
          </p>
          <p>
            В третьей главе 11,9% ВВП за 2023 год относятся к налогам центрального правительства.
            Здесь 13,63% ВВП за тот же год — ненефтяные налоги консолидированного бюджета. У него
            шире охват, поэтому сравнивать эти цифры как целое и часть нельзя.
          </p>
          <p>
            Разницу долей измеряем в процентных пунктах (п. п.). Делим ненефтяные сборы за каждый
            год на ВВП того же года и сравниваем доли до округления. С 2023 по 2025 год снижение
            составило примерно 1,1226 п. п. На графике это 1,12 п. п. По округлённым подписям 13,63%
            и 12,50% получилось бы 1,13 п. п.
          </p>
          <p>Данных об ИПН за 2024 год в нашей подборке нет.</p>
        </>
      )}
      <div className="fi-data">
        <ChartTable table={FISCAL_TABLE} expanded={step.state !== 'flows'} />
        <ChartTable table={MONTHLY_TABLE} expanded={step.state === 'flows'} />
      </div>
      <p>
        Чтобы узнать долю Нацфонда, делим его переводы на доходы республиканского бюджета со всеми
        трансфертами. Займы в доходы не входят.
      </p>
      <p>
        Почти все месячные суммы Нацбанка указаны в целых миллиардах тенге. Исключение — июнь 2022
        года (577,5 млрд ₸). За 2023 год сумма месяцев составляет 3 999 млрд ₸, а в годовом отчёте
        Нацфонда указано 4 000 млрд ₸. Причину расхождения источники не называют. Для годовых
        сравнений берём отчёт фонда.
      </p>
    </>
  )
}

function CorrelationExample() {
  const { points, r, label } = KZT_LINKS.levels.p1
  const mean = (axis: 'x' | 'y') => points.reduce((s, p) => s + p[axis], 0) / points.length
  const example = points.find((p) => p.year === 2016)!
  return (
    <details className="chart-table">
      <summary>
        Как из точек получить {formatSigned(r!)} за {label} годы
      </summary>
      <div className="ocp-reproduce">
        <p>
          За эти {points.length} лет баррель стоил в среднем ${formatNumber(mean('x'), 2)}, а доллар
          — {formatNumber(mean('y'), 2)} тенге. В 2016-м нефть была дешевле среднего ($
          {formatNumber(example.x, 2)}), а доллар дороже ({formatNumber(example.y, 2)} тенге).
        </p>
        <p>
          Из каждой цены вычитаем её среднее за весь период. Перемножаем две разницы за каждый год.
          В 2016-м минус умножаем на плюс и получаем минус. Если обе цены выше или обе ниже своих
          средних, получаем плюс.
        </p>
        <p>
          Сложим все произведения. Чтобы результат не зависел от единиц измерения, делим его на
          корень из произведения двух сумм квадратов отклонений — для нефти и для доллара. Получаем
          корреляцию {formatSigned(r!, 4)}, или {formatSigned(r!)} после округления.
        </p>
        <p>
          В электронной таблице это можно проверить функцией КОРРЕЛ (CORREL). Из файла{' '}
          <a className="link" download href="/data/resource-curse-pairs.csv">
            «Пары для расчёта»
          </a>{' '}
          возьмите столбцы x и y для строк с <b>scope = example</b>, <b>id = kzt</b>,{' '}
          <b>mode = levels</b> и <b>period = p1</b>.
        </p>
      </div>
    </details>
  )
}

export default function ChapterData({ step }: { step: Step }) {
  return (
    <>
      {step.chapter === 'problem' && <OilTables step={step} />}
      {step.chapter === 'theory' && <StudyList step={step} />}
      {step.chapter === 'open' && <BudgetData step={step} />}
      {step.chapter === 'questions' && <QuestionData step={step} />}
      {step.chapter === 'indicators' && <ChartTable table={BOARD_TABLE} records expanded />}
      {step.chapter === 'read' && (
        <>
          {step.state === 'pair' ? (
            <p>
              Обе линии показывают средние цены за год. Сверху — сколько долларов стоил баррель
              Brent, снизу — сколько тенге стоил доллар. Выберите год на графике или стрелками,
              чтобы увидеть обе цены.
            </p>
          ) : step.state === 'scatter' ? (
            <p>
              Каждая точка соответствует одной строке таблицы. По горизонтали отложена цена барреля
              Brent в долларах, по вертикали — цена доллара в тенге. Три рисунка над графиком
              показывают возможные варианты связи.
            </p>
          ) : (
            <>
              {step.state === 'p1' || step.state === 'p2' ? (
                <p>
                  Сравниваем среднюю цену нефти и средний курс доллара за каждый год. 2016 год
                  завершает первый период и открывает второй.
                </p>
              ) : (
                <p>
                  Считаем годы, когда нефть и тенге дорожали или дешевели вместе. Чтобы проверить
                  счёт, найдите в таблице годы, когда у изменений цены нефти и цены доллара разные
                  знаки. Например, если нефть дорожала, а доллар дешевел, тенге укреплялся.
                </p>
              )}
              <p>
                В расчёт входят только цветные точки. Прямая показывает общее направление связи. Чем
                дальше корреляция от нуля, тем сильнее связь. При минусе прямая идёт вниз, при плюсе
                — вверх.
              </p>
              <p>
                Кнопка «Без…» исключает из расчёта одну точку. Тогда пустой кружок показывает
                результат за все годы, цветной — без выбранного года. Кнопка «Вернуть»
                восстанавливает исходный расчёт.
                {step.state.startsWith('changes-') &&
                  ' Изменение за следующий год по-прежнему считаем от цены пропущенного года. Здесь мы сравниваем прошлые изменения, точность прогнозов курса не проверяем.'}
              </p>
            </>
          )}
          {(step.state === 'scatter' || step.state === 'p1') && <CorrelationExample />}
          <ChartTable table={READ_TABLE} expanded />
          <p>
            В первых двух столбцах после года указаны цены, в следующих двух — их изменения в
            процентах. Последние два столбца нужны для расчёта корреляции изменений. Для каждой цены
            берём натуральный логарифм отношения к прошлогодней цене. Так удвоение и падение вдвое
            получают одинаковый вес.
          </p>
        </>
      )}
    </>
  )
}
