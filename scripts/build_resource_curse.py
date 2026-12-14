"""Story «Ресурсное проклятие: диагноз через десять лет».

Data layers (see data/README.md):
  data/raw/     source responses, cached (gitignored)
  data/manual/  hand-kept inputs: indicator list with expected signs per period, the
                works behind each sign and the 2016 thesis verdicts, the rule for link
                strength, the bibliography, timeline events
  data/tidy/    one long CSV per source: indicator, geo, year, value, unit, source, fetched
  site          src/shared/data/resource-curse.json, public/data/resource-curse-*.csv

Correlations and link strength are computed in the browser, so the rule and the
reader's choices (period, levels or changes) stay interactive. The site curates:
every expected sign and threshold points to a published work in the bibliography.
"""

import csv
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sources import fred, owid, worldbank  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..')
MANUAL = os.path.join(ROOT, 'data', 'manual')
TIDY = os.path.join(ROOT, 'data', 'tidy')
OUT_JSON = os.path.join(ROOT, 'src', 'shared', 'data', 'resource-curse.json')
OUT_CSV_DIR = os.path.join(ROOT, 'public', 'data')

COUNTRIES = {'KAZ': 'Казахстан', 'AZE': 'Азербайджан', 'NOR': 'Норвегия'}
START, END = 2000, 2025
TIDY_FIELDS = ['indicator', 'geo', 'year', 'value', 'unit', 'source', 'fetched']
SOURCE_NAMES = {
    'wb': 'World Bank, World Development Indicators',
    'wgi': 'World Bank, Worldwide Governance Indicators',
    'owid': 'Transparency International via Our World in Data',
    'fred': 'FRED, Europe Brent spot price (DCOILBRENTEU), annual mean',
}


def read_csv(path):
    with open(path, encoding='utf-8') as f:
        return list(csv.DictReader(f))


def fetched(path):
    return datetime.date.fromtimestamp(os.path.getmtime(path)).isoformat()


def compact(value):
    """Six significant digits: enough for the charts, a third of the bytes."""
    value = float(f'{value:.6g}')
    return int(value) if value.is_integer() else value


def write_csv(path, fields, rows, excel=False):
    """excel=True adds a BOM so Excel opens Cyrillic correctly (reader downloads)."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', newline='', encoding='utf-8-sig' if excel else 'utf-8') as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)


def collect(indicators):
    """{indicator id: {iso3: {year: value}}} plus tidy rows grouped by source."""
    geo = ';'.join(COUNTRIES)
    values: dict = {}
    tidy: dict = {'worldbank': [], 'wgi': [], 'ti-cpi': [], 'brent': []}

    for ind in indicators:
        src, code = ind['source'], ind['code']
        if src in ('wb', 'wgi'):
            source_id = 3 if src == 'wgi' else None
            data = worldbank.series(code, geo, START, END, source=source_id)
            when = fetched(worldbank.raw_path(code, geo, source_id))
            bucket = 'wgi' if src == 'wgi' else 'worldbank'
        elif src == 'owid':
            data = owid.series(code, 'cpi_score', tuple(COUNTRIES))
            when = fetched(owid.raw_path(code))
            bucket = 'ti-cpi'
        else:
            continue  # taldau, law, undp: not collected yet (see the note column)
        values[ind['id']] = data
        for iso, by_year in sorted(data.items()):
            for year, value in sorted(by_year.items()):
                if START <= year <= END:
                    tidy[bucket].append({
                        'indicator': code, 'geo': iso, 'year': year, 'value': compact(value),
                        'unit': ind['unit'], 'source': SOURCE_NAMES[src], 'fetched': when,
                    })

    brent = {y: v for y, v in fred.annual_mean('DCOILBRENTEU').items() if START <= y <= END}
    when = fetched(fred.raw_path('DCOILBRENTEU'))
    for year, value in sorted(brent.items()):
        tidy['brent'].append({
            'indicator': 'DCOILBRENTEU', 'geo': 'WLD', 'year': year, 'value': round(value, 2),
            'unit': 'US$ за баррель', 'source': SOURCE_NAMES['fred'], 'fetched': when,
        })
    return values, brent, tidy


def refs(value, sources, where):
    """'a;b' -> ['a', 'b'], failing loudly on an id missing from the bibliography."""
    ids = [x.strip() for x in value.split(';') if x.strip()]
    missing = [x for x in ids if x not in sources]
    if missing:
        sys.exit(f'{where}: no such source in resource-curse-sources.csv: {", ".join(missing)}')
    return ids


def build():
    indicators = read_csv(os.path.join(MANUAL, 'resource-curse-indicators.csv'))
    rule_rows = read_csv(os.path.join(MANUAL, 'resource-curse-rule.csv'))
    events = read_csv(os.path.join(MANUAL, 'resource-curse-events.csv'))
    bibliography = read_csv(os.path.join(MANUAL, 'resource-curse-sources.csv'))
    sources = {s['id']: s for s in bibliography}
    rule = {r['key']: float(r['value']) for r in rule_rows}
    rule_refs = sorted({x for r in rule_rows for x in refs(r['refs'], sources, f'rule {r["key"]}')})

    values, brent, tidy = collect(indicators)

    for name, rows in tidy.items():
        write_csv(os.path.join(TIDY, f'{name}.csv'), TIDY_FIELDS, rows)
        print(f'  tidy/{name}.csv: {len(rows)} rows')

    site_indicators = []
    for ind in indicators:
        series = values.get(ind['id'], {})
        site_indicators.append({
            'id': ind['id'],
            'label': ind['label'],
            'group': ind['group'],
            'role': ind['role'],
            'source': ind['source'],
            'code': ind['code'] or None,
            'unit': ind['unit'] or None,
            'transform': ind['transform'] or None,
            # expected direction of the link with oil, per period (inflation flips with the 2015 float)
            'sign': {
                'p1': int(ind['sign_2006_2016']) if ind['sign_2006_2016'] else None,
                'p2': int(ind['sign_2016_2025']) if ind['sign_2016_2025'] else None,
            },
            # works behind the sign (or the WGI grouping); does the literature back the sign
            'refs': refs(ind['refs'], sources, ind['id']),
            'signSupport': ind['sign_support'] or None,
            'thesis': ind['thesis_verdict'] or None,
            'note': ind['note'] or None,
            'series': {
                iso: {str(y): compact(v) for y, v in sorted(by_year.items()) if START <= y <= END}
                for iso, by_year in sorted(series.items())
            },
        })

    data = {
        'updated': datetime.date.today().isoformat(),
        'countries': COUNTRIES,
        'rule': {
            'strong': rule['strong'],
            'moderate': rule['moderate'],
            'minYears': int(rule['min_years']),
            'refs': rule_refs,
        },
        'brent': {str(y): round(v, 2) for y, v in sorted(brent.items())},
        'indicators': site_indicators,
        'events': [
            {'year': int(e['year']), 'when': e['when'], 'text': e['text'], 'url': e['source_url']} for e in events
        ],
        'sources': {
            s['id']: {k: s[k] or None for k in ('cite', 'title', 'year', 'venue', 'url', 'claim')}
            for s in bibliography
        },
    }
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'  {os.path.relpath(OUT_JSON, ROOT)}: {os.path.getsize(OUT_JSON) // 1024} KB')

    # Downloads for readers: every series in one long table, plus Brent and the timeline
    labels = {i['code']: i['label'] for i in indicators if i['code']}
    rows = [
        {**r, 'label': labels.get(r['indicator'], r['indicator']), 'country': COUNTRIES.get(r['geo'], r['geo'])}
        for bucket in ('worldbank', 'wgi', 'ti-cpi')
        for r in tidy[bucket]
    ]
    write_csv(
        os.path.join(OUT_CSV_DIR, 'resource-curse-series.csv'),
        ['label', 'indicator', 'country', 'geo', 'year', 'value', 'unit', 'source', 'fetched'],
        rows,
        excel=True,
    )
    write_csv(os.path.join(OUT_CSV_DIR, 'resource-curse-brent.csv'), TIDY_FIELDS, tidy['brent'], excel=True)
    write_csv(
        os.path.join(OUT_CSV_DIR, 'resource-curse-events.csv'), ['year', 'when', 'text', 'source_url'], events, excel=True
    )
    write_csv(
        os.path.join(OUT_CSV_DIR, 'resource-curse-sources.csv'),
        ['id', 'cite', 'title', 'year', 'venue', 'url', 'claim'],
        bibliography,
        excel=True,
    )
    print('  public/data/resource-curse-*.csv written')


if __name__ == '__main__':
    build()
