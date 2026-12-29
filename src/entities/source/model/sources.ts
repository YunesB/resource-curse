export type SourceStatus = 'series' | 'report'

export type DataSource = {
  name: string
  url: string
  gives: string
  access: string
  status: SourceStatus
}

export const sources: DataSource[] = [
  {
    name: 'Всемирный банк · Показатели мирового развития (WDI)',
    url: 'https://databank.worldbank.org/source/world-development-indicators',
    gives: 'Курс, ВВП, экспорт, цены, налоги и резервы',
    access: 'API, база 2',
    status: 'series',
  },
  {
    name: 'FRED · EIA',
    url: 'https://fred.stlouisfed.org/series/DCOILBRENTEU',
    gives: 'Дневные котировки Brent для годового среднего',
    access: 'CSV',
    status: 'series',
  },
  {
    name: 'Всемирный банк · Показатели госуправления (WGI)',
    url: 'https://www.worldbank.org/en/publication/worldwide-governance-indicators',
    gives: 'Шесть оценок госуправления, стандартные ошибки и число источников',
    access: 'API, база 3',
    status: 'series',
  },
  {
    name: 'Transparency International',
    url: 'https://www.transparency.org/en/cpi/2025/index/kaz',
    gives: 'Индекс восприятия коррупции, выпуск за 2025 год',
    access: 'XLSX',
    status: 'series',
  },
  {
    name: 'Нацбанк',
    url: 'https://nationalbank.kz/ru/news/operations-NF/rubrics/2304',
    gives: 'Ежемесячные трансферты из Нацфонда за 2020–2025 годы',
    access: 'Таблицы по месяцам',
    status: 'report',
  },
  {
    name: 'Минфин',
    url: 'https://www.gov.kz/org/minfin/documents/details/1032986?lang=ru',
    gives: 'Годовые отчёты Нацфонда и исполнение государственного бюджета',
    access: 'PDF и электронные таблицы',
    status: 'report',
  },
  {
    name: 'Высшая аудиторская палата',
    url: 'https://www.gov.kz/api/v1/public/assets/2026/9/28/38ffd5139703ddf13a1214e6ef6c07faa16f378c57263f6c9508d0653571f7f9_original.12430847.pdf',
    gives: 'Исполнение республиканского бюджета и налоги консолидированного бюджета',
    access: 'Заключение за 2025 год',
    status: 'report',
  },
  {
    name: 'Бюро национальной статистики',
    url: 'https://stat.gov.kz/upload/iblock/843/lkf9gwcayhajl1c73hhd21f4ex7os6kl/%D0%95-03-%D0%93%20%28%D1%80%D1%83%D1%81%29.pdf#page=257',
    gives: 'Структура экспорта и статистика добычи',
    access: 'Ежегодник, с. 109 и 257',
    status: 'report',
  },
  {
    name: 'EITI',
    url: 'https://eiti.org/board-decision/2025-43',
    gives: 'Сроки раскрытия информации в добывающих отраслях',
    access: 'Решения правления',
    status: 'report',
  },
]

export const STATUS_LABEL: Record<SourceStatus, { icon: string; text: string; color: string }> = {
  series: { icon: '↻', text: 'Загрузка скриптом', color: 'var(--tenge)' },
  report: { icon: '•', text: 'Ручная сверка', color: 'var(--oil)' },
}
