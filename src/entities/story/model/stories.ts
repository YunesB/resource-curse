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
    question: 'Сколько тенге стоит баррель и кто платит за девальвации',
    frame: 'Ресурсное проклятие, шоки условий торговли',
    status: 'planned',
    data: 'FRED, Нацбанк',
  },
  {
    slug: 'nacfond',
    title: 'Нацфонд',
    question: 'Копилка для будущих поколений или кошелёк для текущего бюджета',
    frame: 'Фискальные правила, правило Хартвика',
    status: 'planned',
    data: 'Нацбанк, Минфин',
  },
  {
    slug: 'centr-i-periferiya',
    title: 'Центр и периферия',
    question: 'Догоняют ли регионы Астану и Алматы — и кто туда переезжает',
    frame: 'Конвергенция, новая экономическая география',
    status: 'planned',
    data: 'Талдау',
  },
  {
    slug: 'neravenstvo',
    title: 'Неравенство',
    question: 'Коэффициент Джини 0,29: насколько ровно живёт страна на самом деле',
    frame: 'Кривая Кузнеца',
    status: 'planned',
    data: 'Талдау, WID',
  },
  {
    slug: 'instituty',
    title: 'Институты',
    question: 'Казахстан среди соседей и других нефтяных стран',
    frame: 'Аджемоглу и Робинсон',
    status: 'planned',
    data: 'WGI, V-Dem',
  },
]
