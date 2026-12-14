# Керн

Истории об экономике Казахстана на открытых данных: каждая история проверяет одну теорию
политэкономии на казахстанских цифрах. Концепт, источники и бэклог — в [docs/concept.md](docs/concept.md).

## Команды

```bash
npm run dev     # сайт, http://localhost:5173
npm run data    # пересобрать данные из источников (Python 3, без зависимостей)
npm run build   # tsc -b && vite build
npm run lint    # oxlint
```

`npm run data` скачивает сырые выгрузки в `data/raw/` один раз (Талдау отдаёт до 1,3 ГБ на
показатель) и дальше берёт их оттуда. Чтобы обновить источник, удалите его файл в `data/raw/`.

## Устройство

- `scripts/` — ETL. `sources/taldau.py` и `sources/worldbank.py` — клиенты API, `build_*.py` —
  по скрипту на историю. Результат: `src/shared/data/*.json` (импортируется сайтом) и
  `public/data/*.csv` (для скачивания).
- `src/` — Vite + React + TypeScript + Tailwind 4, Feature-Sliced Design:
  - `shared/ui/chart` — графики на SVG (`d3-scale`, `d3-shape`): линия, рейтинг, «горизонт»,
    точечная диаграмма, изменения год к году; у каждого есть подсказка и табличный вид;
  - `entities/story`, `entities/source` — данные и их типы;
  - `pages/home`.
- `prototypes/resource-curse/` — черновые прототипы графиков истории о ресурсном проклятии, в
  сайт не входят.
- Страница «Зарплаты» удалена 2026-12-14. Скрипт `scripts/build_wages.py` оставлен на случай блока
  «Проклятие с адресом», в `npm run data` он не входит.

## Талдау: как доставать данные

- Поиск показателя: `https://taldau.stat.gov.kz/ru/Search/SearchByKeyWord?pageId=20&keyword=…`,
  ID в ссылке `NewIndex/GetIndex/{id}`.
- Паспорт и разрезы: `/ru/Api/GetIndexAttributes?periodId=7&indexId={id}`.
- Данные: `/ru/Api/GetIndexData/{id}?period=7&dics=68,859,776,2813,576`. `dics` должен в точности
  совпадать с одной из опубликованных комбинаций разрезов, иначе вернётся `[]`. Период 7 — год.
- ID территорий иерархичны внутри старых (до 2018 года) областей. Районы, перешедшие в области
  Абай, Жетісу и Ұлытау, переназначены вручную в `scripts/build_wages.py`.
