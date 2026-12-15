"""Archived story «Зарплаты»: average wages by year, region, district, industry and sex.

Inputs (downloaded once into data/raw):
  taldau 702972 — среднемесячная номинальная заработная плата одного работника
  taldau 702985 — фонд заработной платы работников (for each district's payroll mix)
  world bank PA.NUS.FCRF — official ₸/$ rate, period average
  world bank FP.CPI.TOTL.ZG — CPI inflation, annual average

Both Taldau indicators exclude small businesses ("без учета малых предприятий").
"""

import csv
import json
import math
import os
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sources import taldau, worldbank

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT_JSON = os.path.join(ROOT, 'src', 'shared', 'data', 'wages.json')
OUT_CSV_DIR = os.path.join(ROOT, 'public', 'data')

DICS = '68,859,776,2813,576'  # регион + ОКЭД + местность + размерность + пол
TOTAL = 'Всего'
RK = 741880
MINING = 'Горнодобывающая промышленность и разработка карьеров'
# Resource-based manufacturing counted with mining as the raw-materials sector
METALS = 'Металлургическое производство'
REFINING = 'Производство кокса и продуктов нефтепереработки'
PUBLIC = (
    'Государственное управление и оборона; обязательное социальное обеспечение',
    'Образование',
    'Здравоохранение и социальное обслуживание населения',
)

# Oblasts and cities of republican significance, as of 2025, with short labels
REGIONS = {
    247783: 'Акмолинская',
    248875: 'Актюбинская',
    250502: 'Алматинская',
    252311: 'Атырауская',
    253160: 'Западно-Казахстанская',
    255577: 'Жамбылская',
    256619: 'Карагандинская',
    258742: 'Костанайская',
    260099: 'Кызылординская',
    260907: 'Мангистауская',
    263009: 'Павлодарская',
    264023: 'Северо-Казахстанская',
    264990: 'Восточно-Казахстанская',
    268012: 'Астана',
    268020: 'Алматы',
    20242100: 'Шымкент',
    20243032: 'Туркестанская',
    77208139: 'Жетісу',
    77208140: 'Ұлытау',
    77208141: 'Абай',
}
CITIES = {268012, 268020, 20242100}

# Term ids are numbered inside the pre-2018 oblast they belonged to, so a
# district's parent is the nearest oblast id below it — except for the
# districts moved by the 2018 and 2022 reforms, listed here.
OLD_RANGES = sorted([247783, 248875, 250502, 252311, 253160, 255577, 256619, 258742,
                     260099, 260907, 261475, 263009, 264023, 264990, 268012, 268020])
MOVED = {
    77208141: [265067, 265009, 265001, 265327, 265691, 265933, 266012, 266177, 266788,
               267857, 77208142, 77258397, 77265110],                       # → область Абай
    77208139: [250503, 250538, 250542, 250611, 252088, 251488, 251325, 251435, 251666,
               251880],                                                       # → область Жетісу
    77208140: [256636, 256694, 256704, 257257, 258074],                       # → область Ұлытау
    264990: [77208143, 77258303, 77258304],                                   # новые районы ВКО
    250502: [20169323, 77260375],                                             # Кегенский, Алатау
    268012: [20169322, 77216130, 77356522],                                   # районы Астаны
    268020: [17807940],                                                       # Наурызбайский
    20242100: [20242101, 20242102, 20242103, 20242104, 77215757],             # районы Шымкента
    20243032: [20256655, 20256656, 77036054],                                 # Жетысай, Келес, Сауран
    247783: [77123369],                                                       # Косшы
}
MOVED_TO = {tid: parent for parent, ids in MOVED.items() for tid in ids}


def parent_of(tid: int) -> int | None:
    if tid in MOVED_TO:
        return MOVED_TO[tid]
    if 20243033 <= tid <= 20244243:
        return 20243032  # Туркестанская (renumbered in 2018)
    below = [r for r in OLD_RANGES if r < tid]
    return below[-1] if below and tid < 741880 else None


def pretty(name: str) -> str:
    """'ЖЫЛЫОЙСКИЙ РАЙОН' → 'Жылыойский район', 'ЖАНАОЗЕН Г.А.' → 'Жанаозен'."""
    n = name.strip()
    for prefix in ('Г.А.', 'Г.'):
        if n.startswith(prefix):
            n = n[len(prefix):]
    n = n.replace(' Г.А.', '')

    def word(w: str) -> str:
        if w in ('РАЙОН', 'ОБЛАСТЬ'):
            return w.lower()
        if w == 'ИМ.':
            return 'им.'
        return '-'.join(p[:1] + p[1:].lower() for p in w.split('-'))

    return ' '.join(word(w) for w in n.split())


def unit_type(tid: int, name: str) -> str:
    if tid in REGIONS:
        return 'region'
    parent = parent_of(tid)
    if 'Г.А.' in name:
        return 'city'
    if parent in CITIES:
        return 'city-district'
    return 'district'


def round_or_none(v, nd=0):
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    return round(v, nd) if nd else int(round(v))


def pearson(xs, ys):
    n = len(xs)
    if n < 2 or len(ys) != n:
        return None
    mx, my = sum(xs) / n, sum(ys) / n
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    return sxy / math.sqrt(sxx * syy) if sxx and syy else None


SECTIONS = {
    'Сельское, лесное и рыбное хозяйство': 'Сельское хозяйство',
    MINING: 'Горнодобывающая промышленность',
    'Обрабатывающая промышленность': 'Обрабатывающая промышленность',
    'Снабжение электроэнергией, газом, паром, горячей водой и кондиционированным воздухом': 'Энергетика',
    'Водоснабжение; водоотведение; сбор, обработка и удаление отходов, деятельность по ликвидации загрязнений': 'Водоснабжение и отходы',
    'Строительство': 'Строительство',
    'Оптовая и розничная торговля; ремонт автомобилей и мотоциклов': 'Торговля',
    'Транспорт и складирование': 'Транспорт и склады',
    'Предоставление услуг по проживанию и питанию': 'Гостиницы и общепит',
    'Информация и связь': 'Информация и связь',
    'Финансовая и страховая деятельность': 'Финансы и страхование',
    'Операции с недвижимым имуществом': 'Недвижимость',
    'Профессиональная, научная и техническая деятельность': 'Наука и консалтинг',
    'Деятельность в области административного и вспомогательного обслуживания': 'Административные услуги',
    PUBLIC[0]: 'Госуправление',
    PUBLIC[1]: 'Образование',
    PUBLIC[2]: 'Здравоохранение и соцуслуги',
    'Искусство, развлечения и отдых': 'Искусство и отдых',
    'Предоставление прочих видов услуг': 'Прочие услуги',
}


def norm(name: str) -> str:
    """Taldau spells some classes with double or trailing spaces."""
    return ' '.join(name.split())


def payroll_mix(mix: dict) -> dict:
    """Shares of payroll for fully observed groups only.

    Omitted and suppressed amounts are unknown, even if a residual is available.
    "public" is a legacy field for the three activities, regardless of employer ownership.
    """
    total = mix.get(TOTAL)

    def share(activities):
        values = [mix.get(name) for name in activities]
        if not total or total <= 0 or any(x is None or x < 0 for x in values):
            return None
        amount = sum(values)
        return amount / total if amount <= total else None

    return {'extractive': share((MINING, METALS, REFINING)), 'public': share(PUBLIC), 'estimated': False}


def median(values):
    return statistics.median(values) if values else None


def build():
    wage_path = taldau.download(702972, DICS)
    fund_path = taldau.download(702985, DICS)
    rate = worldbank.series('PA.NUS.FCRF')
    infl = worldbank.series('FP.CPI.TOTL.ZG')

    # --- wages: one pass over the 1.3 GB cross-tab ---------------------------
    by_unit: dict[int, tuple[str, dict]] = {}
    by_industry: dict[str, dict] = {}
    by_sex: dict[str, dict] = {}
    for terms, names, values in taldau.iter_rows(wage_path):
        region, activity, locality, size, sex = names
        if locality != TOTAL or size != TOTAL:
            continue
        if activity == TOTAL and sex == TOTAL:
            by_unit[terms[0]] = (region, values)
        if terms[0] == RK and sex == TOTAL and activity != TOTAL:
            by_industry.setdefault(norm(activity), values)
        if terms[0] == RK and activity == TOTAL:
            by_sex[sex] = values

    # --- payroll mix per unit (wage fund) -------------------------------------
    fund: dict[int, dict[str, float | None]] = {}
    keep = {TOTAL, METALS, REFINING, *SECTIONS}
    for terms, names, values in taldau.iter_rows(fund_path):
        _, activity, locality, size, sex = names
        activity = norm(activity)
        if locality != TOTAL or size != TOTAL or sex != TOTAL or activity not in keep:
            continue
        unit = fund.setdefault(terms[0], {})
        if unit.get(activity) is None:
            unit[activity] = values.get(2025)

    # --- national series -------------------------------------------------------
    rk = by_unit[RK][1]
    years = sorted(y for y in rk if y >= 2012)
    price = {}
    for y in years:
        price[y] = 100.0 if y == years[0] else price[y - 1] * (1 + infl[y] / 100)
    base = rk[years[0]]
    national = []
    for y in years:
        national.append({
            'year': y,
            'nominal': round_or_none(rk[y]),
            'rate': round(rate[y], 2),
            'usd': round_or_none(rk[y] / rate[y]),
            'real': round(rk[y] / base / (price[y] / 100) * 100, 1),
            'inflation': round(infl[y], 1),
            'men': round_or_none(by_sex.get('Мужской', {}).get(y)),
            'women': round_or_none(by_sex.get('Женский', {}).get(y)),
        })

    # --- regions and districts (2025) -----------------------------------------
    regions = []
    for tid, short in REGIONS.items():
        name, values = by_unit[tid]
        regions.append({
            'id': tid,
            'name': pretty(name),
            'short': short,
            'isCity': tid in CITIES,
            'wage': round_or_none(values.get(2025)),
        })
    regions.sort(key=lambda r: -r['wage'])

    units = []
    for tid, (name, values) in by_unit.items():
        if tid == RK or tid in REGIONS or values.get(2025) is None:
            continue
        parent = parent_of(tid)
        if parent not in REGIONS:
            continue
        mix = payroll_mix(fund.get(tid, {}))
        units.append({
            'id': tid,
            'name': pretty(name),
            'region': REGIONS[parent],
            'type': unit_type(tid, name),
            'wage': round_or_none(values[2025]),
            'wage2015': round_or_none(values.get(2015)),
            'extractive': round(mix['extractive'], 3) if mix['extractive'] is not None else None,
            'extractiveEstimated': mix['estimated'],
            'public': round(mix['public'], 3) if mix['public'] is not None else None,
        })
    units.sort(key=lambda u: -u['wage'])

    # --- industries (ОКЭД sections A–S) ---------------------------------------
    industries = []
    for full, short in SECTIONS.items():
        v = by_industry.get(full, {})
        if v.get(2025) is None:
            print(f'  ! no 2025 wage for section: {full}')
            continue
        industries.append({'name': short, 'full': full, 'wage': round_or_none(v[2025]),
                           'wage2015': round_or_none(v.get(2015))})
    industries.sort(key=lambda r: -r['wage'])

    # --- a few numbers the story text leans on --------------------------------
    rural = [u for u in units if u['type'] in ('district', 'city')]
    with_mix = [u for u in rural if u['extractive'] is not None]
    with_public = [u for u in rural if u['public'] is not None]
    top, bottom = rural[0], rural[-1]
    r_extr = pearson([u['extractive'] for u in with_mix], [math.log(u['wage']) for u in with_mix])
    r_public = pearson([u['public'] for u in with_public], [math.log(u['wage']) for u in with_public])
    heavy = [u for u in with_mix if u['extractive'] >= 0.25]
    light = [u for u in with_mix if u['extractive'] < 0.05]
    state = [u for u in with_public if u['public'] >= 0.5]
    facts = {
        'unitsCount': len(rural),
        'unitsWithMix': len(with_mix),
        'unitsWithPublic': len(with_public),
        'top': {'name': top['name'], 'region': top['region'], 'wage': top['wage']},
        'bottom': {'name': bottom['name'], 'region': bottom['region'], 'wage': bottom['wage']},
        'topBottomRatio': round(top['wage'] / bottom['wage'], 1),
        'corrExtractiveLogWage': round_or_none(r_extr, 2),
        'corrPublicLogWage': round_or_none(r_public, 2),
        'extractiveHeavy': {'count': len(heavy), 'medianWage': median([u['wage'] for u in heavy])},
        'extractiveLight': {'count': len(light), 'medianWage': median([u['wage'] for u in light])},
        'stateMajority': {'count': len(state), 'medianWage': median([u['wage'] for u in state])},
        'estimatedCount': sum(1 for u in with_mix if u['extractiveEstimated']),
        'womenToMen2025': round(national[-1]['women'] / national[-1]['men'], 3),
        'usdPeak': max(national, key=lambda r: r['usd']),
    }

    data = {
        'updated': '2026-12-10',
        'national': national,
        'regions': regions,
        'units': units,
        'industries': industries,
        'facts': facts,
    }
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)

    os.makedirs(OUT_CSV_DIR, exist_ok=True)
    # utf-8-sig: Excel opens Cyrillic correctly only with a BOM
    with open(os.path.join(OUT_CSV_DIR, 'wages-national.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, fieldnames=list(national[0].keys()))
        w.writeheader()
        w.writerows(national)
    with open(os.path.join(OUT_CSV_DIR, 'wages-districts-2025.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, fieldnames=['id', 'name', 'region', 'type', 'wage', 'wage2015', 'extractive', 'extractiveEstimated', 'public'])
        w.writeheader()
        w.writerows({**u, 'extractiveEstimated': int(u['extractiveEstimated'])} for u in units)

    print(f'  wages: {len(national)} years, {len(regions)} regions, {len(units)} units '
          f'({len(with_mix)} with payroll mix), {len(industries)} industries')
    print('  facts:', json.dumps(facts, ensure_ascii=False))


if __name__ == '__main__':
    build()
