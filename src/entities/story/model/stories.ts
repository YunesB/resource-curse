export type Story = {
  slug: string
  title: string
  question: string
  /** The theory the story tests. */
  frame: string
  status: 'ready' | 'planned'
  data: string
}

export const stories: Story[] = [
  {
    slug: 'neft-i-tenge',
    title: 'Нефть и тенге',
    question: 'Как быстро курс реагирует на изменение цены нефти?',
    frame: 'Месячные изменения курса и Brent с лагами до трёх месяцев',
    status: 'planned',
    data: 'FRED, Нацбанк',
  },
  {
    slug: 'nacfond',
    title: 'Нацфонд',
    question: 'На что пошли целевые трансферты и что изменилось после расходов?',
    frame: 'Бюджетные правила и исполнение программ',
    status: 'planned',
    data: 'Нацбанк, Минфин, ВАП',
  },
  {
    slug: 'centr-i-periferiya',
    title: 'Центр и периферия',
    question: 'Быстрее ли растут доходы в бедных регионах и сокращается ли разброс?',
    frame: 'Два показателя конвергенции на сопоставимых границах',
    status: 'planned',
    data: 'Талдау',
  },
  {
    slug: 'neravenstvo',
    title: 'Неравенство',
    question: 'Как менялись Джини и доля дохода верхних 10% населения?',
    frame: 'Сравнение распределений при одинаковых определениях дохода',
    status: 'planned',
    data: 'Талдау, WID',
  },
  {
    slug: 'instituty',
    title: 'Институты',
    question: 'Насколько сходятся оценки подотчётности Казахстана в разных источниках?',
    frame: 'Пересечение источников, погрешности и сроки публикации отчётов',
    status: 'planned',
    data: 'WGI, V-Dem, EITI',
  },
]
