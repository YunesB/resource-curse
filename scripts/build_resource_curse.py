"""Render the checked-in snapshot and manual inputs for «Ресурсное проклятие»."""

import json
import os
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import snapshot  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
MANUAL = ROOT / 'data' / 'manual'
TIDY = ROOT / 'data' / 'tidy'
RAW = ROOT / 'data' / 'raw' / 'resource-curse'
OUT_JSON = ROOT / 'src' / 'shared' / 'data' / 'resource-curse.json'
OUT_CSV_DIR = ROOT / 'public' / 'data'
CURRENCY_NAMES = {'KAZ': 'тенге', 'AZE': 'маната', 'NOR': 'норвежской кроны'}


def unique(rows, field):
    by_id = {r[field]: r for r in rows}
    if '' in by_id or len(by_id) != len(rows):
        raise ValueError(f'Empty or duplicate {field}')
    return by_id


def refs(value, sources, where):
    ids = [x.strip() for x in value.split(';') if x.strip()]
    missing = set(ids) - sources.keys()
    if missing:
        raise ValueError(f'{where}: unknown source(s) {sorted(missing)}')
    return ids


def manual_inputs():
    tables = {
        name: snapshot.read_csv((MANUAL / f'resource-curse-{name}.csv').read_bytes())
        for name in ('indicators', 'rule', 'events', 'sources')
    }
    unique(tables['indicators'], 'id')
    unique([i for i in tables['indicators'] if i['code']], 'code')
    return tables


def site_data(tables, tidy):
    sources = unique(tables['sources'], 'id')
    rule = {k: float(r['value']) for k, r in unique(tables['rule'], 'key').items()}
    if not (0 <= rule['moderate'] < rule['strong'] <= 1 and rule['min_years'].is_integer()
            and rule['min_years'] >= 2):
        raise ValueError('Invalid correlation thresholds')
    rule_refs = {x for r in tables['rule'] for x in refs(r['refs'], sources, r['key'])}
    series, intervals = {}, {}
    for bucket in ('worldbank', 'wgi', 'ti-cpi'):
        for r in tidy[bucket]:
            code, geo, year = r['indicator'], r['geo'], r['year']
            series.setdefault(code, {}).setdefault(geo, {})[year] = snapshot.compact(float(r['value']))
            if bucket == 'wgi':
                intervals.setdefault(code, {}).setdefault(geo, {})[year] = {
                    'lower': float(r['lower']), 'upper': float(r['upper']), 'sources': int(r['sources']),
                }

    indicators = []
    for ind in tables['indicators']:
        code = ind['code']
        if ind['role'] not in ('card', 'context', 'wgi'):
            raise ValueError(f'Unexpected role for {ind["id"]}')
        if (ind['role'] == 'wgi') != (ind['source'] == 'wgi'):
            raise ValueError(f'WGI role/source mismatch for {ind["id"]}')
        if ind['transform'] not in ('', 'diff', 'dlog'):
            raise ValueError(f'Unknown transform for {ind["id"]}')
        if ind['role'] == 'card' and ind['sign_support'] != 'planned':
            if not ind['transform'] or not series.get(code, {}).get('KAZ'):
                raise ValueError(f'Missing transform or Kazakhstan series for {ind["id"]}')
        signs = (ind['sign_2006_2016'], ind['sign_2016_2025'])
        if ind['sign_support'] not in ('', 'indirect', 'context', 'planned'):
            raise ValueError(f'Unexpected sign support for {ind["id"]}')
        if not set(signs) <= {'', '1', '-1'}:
            raise ValueError(f'Unexpected sign for {ind["id"]}')
        if (ind['sign_support'] == 'indirect') != any(signs):
            raise ValueError(f'Sign and hypothesis disagree for {ind["id"]}')
        if ind['source'] not in (*snapshot.BUCKETS, 'taldau', 'law', 'undp'):
            raise ValueError(f'Unknown data source for {ind["id"]}')
        item = {
            **{k: ind[k] for k in ('id', 'label', 'group', 'role', 'source')},
            **{k: ind[k] or None for k in ('code', 'unit', 'transform')},
            'sign': {'p1': int(signs[0]) if signs[0] else None, 'p2': int(signs[1]) if signs[1] else None},
            'refs': refs(ind['refs'], sources, ind['id']),
            'signSupport': ind['sign_support'] or None,
            'note': ind['note'] or None,
            'series': series.get(code, {}),
        }
        if ind['source'] == 'wgi':
            item['intervals'] = intervals[code]
        indicators.append(item)

    return {
        'updated': max(r['fetched'] for rows in tidy.values() for r in rows),
        'countries': snapshot.COUNTRIES,
        'rule': {
            'strong': rule['strong'], 'moderate': rule['moderate'],
            'minYears': int(rule['min_years']), 'refs': sorted(rule_refs),
        },
        'brent': {r['year']: float(r['value']) for r in tidy['brent']},
        'indicators': indicators,
        'events': [
            {'year': int(e['year']), 'when': e['when'], 'text': e['text'], 'url': e['source_url']}
            for e in tables['events']
        ],
        'sources': {key: {k: v or None for k, v in s.items() if k != 'id'} for key, s in sources.items()},
    }


def render(tables, tidy):
    data = site_data(tables, tidy)
    labels = {ind['code']: ind['label'] for ind in tables['indicators']}
    series, wgi = [], []
    for bucket in ('worldbank', 'wgi', 'ti-cpi'):
        for r in tidy[bucket]:
            code, geo = r['indicator'], r['geo']
            label = f'Курс {CURRENCY_NAMES[geo]} к доллару США' if code == 'PA.NUS.FCRF' else labels[code]
            row = {'label': label, 'indicator': code, 'country': snapshot.COUNTRIES[geo], **r}
            if bucket == 'wgi':
                wgi.append(row)
                row = {k: v for k, v in row.items() if k not in ('se', 'lower', 'upper', 'sources')}
                row['value'] = snapshot.compact(float(r['value']))
            series.append(row)
    csvs = {**tables, 'brent': tidy['brent'], 'series': series, 'wgi': wgi}
    files = {OUT_CSV_DIR / f'resource-curse-{name}.csv': snapshot.csv_bytes(rows, excel=True)
             for name, rows in csvs.items()}
    files[OUT_JSON] = json.dumps(data, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode()
    return files


def publish(outputs):
    """Stage all bytes before replacing any files, then replace each atomically."""
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        for index, (path, body) in enumerate(outputs.items()):
            path.parent.mkdir(parents=True, exist_ok=True)
            (Path(temp) / str(index)).write_bytes(body)
        for index, path in enumerate(outputs):
            os.replace(Path(temp) / str(index), path)


def load_tidy(indicators):
    names = ['manifest.json', *(f'{name}.csv' for name in snapshot.SOURCES)]
    return snapshot.validate({name: (TIDY / name).read_bytes() for name in names}, indicators)


def build(refresh=False):
    tables = manual_inputs()
    indicators = tables['indicators']
    outputs = {}
    if refresh:
        files, raw = snapshot.capture(indicators)
        tidy = snapshot.validate(files, indicators)
        if TIDY.exists() and any(TIDY.iterdir()):
            snapshot.guard_coverage(load_tidy(indicators), tidy)
        outputs.update({RAW / name: body for name, body in raw.items()})
        outputs.update({TIDY / name: body for name, body in files.items()})
    else:
        tidy = load_tidy(indicators)
    outputs.update(render(tables, tidy))
    publish(outputs)
    for name, rows in tidy.items():
        print(f'  tidy/{name}.csv: {len(rows)} rows')
    print(f'  {OUT_JSON.relative_to(ROOT)} and 7 public CSVs written')
    print('  build UTC', datetime.now(timezone.utc).isoformat(timespec='seconds'))


if __name__ == '__main__':
    build()
