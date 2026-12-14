export type SourceStatus = 'open' | 'partial' | 'closed'

export type DataSource = {
  name: string
  url: string
  gives: string
  access: string
  status: SourceStatus
}

/** Checked by script on 10.12.2026 — see docs/concept.md. */
export const sources: DataSource[] = [
  {
    name: 'Талдау',
    url: 'https://taldau.stat.gov.kz',
    gives:
      'Почти вся официальная статистика, часто до района: зарплаты, доходы, бедность, цены, миграция',
    access: 'JSON API без ключа',
    status: 'open',
  },
  {
    name: 'World Bank',
    url: 'https://data.worldbank.org/country/kazakhstan',
    gives: 'Макроэкономика, курс, инфляция, бедность; индексы качества госуправления (WGI)',
    access: 'JSON API без ключа',
    status: 'open',
  },
  {
    name: 'FRED',
    url: 'https://fred.stlouisfed.org/series/DCOILBRENTEU',
    gives: 'Цена Brent по дням и мировые ряды',
    access: 'CSV без ключа',
    status: 'open',
  },
  {
    name: 'Нацбанк РК',
    url: 'https://nationalbank.kz',
    gives: 'Курсы на любую дату; отчёты Нацфонда',
    access: 'Курсы — XML; Нацфонд — файлы',
    status: 'partial',
  },
  {
    name: 'Our World in Data',
    url: 'https://ourworldindata.org',
    gives: 'Нефть, энергетика, индекс человеческого развития',
    access: 'CSV без ключа',
    status: 'open',
  },
  {
    name: 'World Inequality Database',
    url: 'https://wid.world',
    gives: 'Доли топ-10% и топ-1% в доходах и богатстве',
    access: 'Архив целиком',
    status: 'open',
  },
  {
    name: 'UN Comtrade',
    url: 'https://comtradeplus.un.org',
    gives: 'Торговля по странам и товарам',
    access: 'Открытый предпросмотр; полный — по бесплатному ключу',
    status: 'partial',
  },
  {
    name: 'ЦИК',
    url: 'https://www.election.gov.kz',
    gives: 'Итоги выборов по регионам',
    access: 'HTML и PDF, нужен парсинг',
    status: 'partial',
  },
  {
    name: 'IMF, Energy Institute, EITI',
    url: 'https://www.imf.org/external/datamapper',
    gives: 'Прогнозы, мировая энергетика, платежи недропользователей',
    access: 'Блокируют скрипты, только вручную',
    status: 'closed',
  },
]

export const STATUS_LABEL: Record<SourceStatus, { icon: string; text: string; color: string }> = {
  open: { icon: '✓', text: 'Открыто', color: 'var(--ok)' },
  partial: { icon: '◐', text: 'Частично', color: 'var(--warn)' },
  closed: { icon: '✕', text: 'Вручную', color: 'var(--bad)' },
}
