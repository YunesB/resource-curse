"""Capture and verify one set of observations. Only download() touches the network."""

import csv
import hashlib
import io
import json
import math
import re
import subprocess
from datetime import date, datetime, timezone

from sources import fred, transparency, worldbank

COUNTRIES = {'KAZ': 'Казахстан', 'AZE': 'Азербайджан', 'NOR': 'Норвегия'}
CURRENCIES = {'KAZ': 'KZT', 'AZE': 'AZN', 'NOR': 'NOK'}
KAZ_ONLY = {'realgdp', 'realpc', 'realmanuf', 'nonGold', 'exportGrowth'}
START, END = 2000, 2025
WGI = [f'GOV_WGI_{dim}.{suffix}' for dim in ('GE', 'RQ', 'CC', 'RL', 'PV', 'VA')
       for suffix in ('EST', 'SE', 'SR')]
SOURCES = {
    'worldbank': 'World Bank, World Development Indicators',
    'wgi': 'World Bank, Worldwide Governance Indicators',
    'ti-cpi': 'Transparency International, Corruption Perceptions Index',
    'brent': 'FRED, Europe Brent spot price (DCOILBRENTEU), annual mean',
}
BUCKETS = {'wb': 'worldbank', 'wgi': 'wgi', 'ti': 'ti-cpi'}
PRICE_UNIT = 'US$ за баррель'


def digest(body):
    return hashlib.sha256(body).hexdigest()


def compact(value):
    """Keep the precision used in the original series and charts."""
    value = float(f'{value:.6g}')
    return int(value) if value.is_integer() else value


def csv_bytes(rows, excel=False):
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=rows[0].keys(), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue().encode('utf-8-sig' if excel else 'utf-8')


def read_csv(body):
    reader = csv.DictReader(io.StringIO(body.decode('utf-8-sig')), strict=True)
    rows = list(reader)
    if (not rows or len(reader.fieldnames) != len(set(reader.fieldnames))
            or any(None in r or None in r.values() for r in rows)):
        raise ValueError('Empty CSV or malformed columns')
    return rows


def unit(indicator, geo):
    if indicator['code'] == 'PA.NUS.FCRF':
        return f'{CURRENCIES[geo]}/USD'
    return indicator['unit']


def requests(indicators):
    """The two WDI panels have intentionally different country coverage."""
    base, context = [], []
    for ind in indicators:
        if ind['source'] == 'wb':
            (context if ind['id'] in KAZ_ONLY else base).append(ind['code'])
    return {
        'worldbank.json': (base, list(COUNTRIES), START, END, 2),
        'context.json': (context, ['KAZ'], START, END, 2),
        'wgi.json': (WGI, list(COUNTRIES), START, END, 3),
    }


def urls(indicators):
    return {
        **{name: worldbank.url(*args) for name, args in requests(indicators).items()},
        'cpi.xlsx': transparency.URL,
        'brent.csv': fred.URL,
    }


def download(name, url):
    print(f'  fetching {name}', flush=True)
    body = subprocess.check_output([
        'curl', '-q', '--fail', '--silent', '--show-error', '--location', '--proto', '=https',
        '--max-time', '120', '--retry', '2', '--max-filesize', '25000000', url,
    ])
    return body, datetime.now(timezone.utc).isoformat(timespec='seconds')


def bounds(estimate, se):
    return round(estimate - 1.64 * se, 7), round(estimate + 1.64 * se, 7)


def capture(indicators, fetch=download):
    """Keep raw bodies and tidy outputs in memory until the whole build passes."""
    raw, downloads = {}, {}
    tidy = {bucket: [] for bucket in SOURCES}
    lookup = {ind['code']: ind for ind in indicators if ind['source'] in BUCKETS}
    for name, url in urls(indicators).items():
        body, when = fetch(name, url)
        if not body:
            raise ValueError(f'{name}: empty response')
        raw[name] = body
        downloads[name] = {'url': url, 'fetched_utc': when, 'sha256': digest(body)}

    def add(bucket, file, code, geo, year, value, **extra):
        meta = downloads[file]
        tidy[bucket].append({
            'indicator': code, 'geo': geo, 'year': year, 'value': value,
            'unit': PRICE_UNIT if bucket == 'brent' else unit(lookup[code], geo),
            'source': SOURCES[bucket], 'fetched': meta['fetched_utc'][:10],
            'release': meta['release'], **extra,
        })

    for name, args in requests(indicators).items():
        release, values = worldbank.parse(raw[name], *args)
        downloads[name]['release'] = release
        if name == 'wgi.json':
            expected = {(code, geo, year) for code in WGI for geo in COUNTRIES
                        for year in range(START, END + 1) if year != 2001}
            if values.keys() != expected:
                raise ValueError('WGI: incomplete estimate, standard error or source count')
        for (code, geo, year), value in sorted(values.items()):
            if name != 'wgi.json':
                add('worldbank', name, code, geo, year, compact(value))
            elif code.endswith('.EST'):
                base = code.removesuffix('.EST')
                se = values[base + '.SE', geo, year]
                sources = values[base + '.SR', geo, year]
                lower, upper = bounds(value, se)
                add('wgi', name, code, geo, year, value, se=se, lower=lower, upper=upper,
                    sources=sources)

    downloads['cpi.xlsx']['release'] = f'CPI {transparency.RELEASE}'
    for (geo, year), value in sorted(transparency.scores(raw['cpi.xlsx'], COUNTRIES).items()):
        add('ti-cpi', 'cpi.xlsx', transparency.CODE, geo, year, value)

    # FRED's CSV has no release field. Identify the extract by date and hash.
    downloads['brent.csv']['release'] = 'DCOILBRENTEU'
    for year, (value, days) in fred.annual_means(raw['brent.csv'], START, END).items():
        add('brent', 'brent.csv', fred.CODE, 'WLD', year, value, days=days)

    files = {f'{bucket}.csv': csv_bytes(rows) for bucket, rows in tidy.items()}
    manifest = {
        'years': [START, END],
        'downloads': downloads,
        'tidy': {name: {'sha256': digest(body), 'rows': len(tidy[name[:-4]])}
                 for name, body in files.items()},
    }
    files['manifest.json'] = (json.dumps(manifest, indent=2) + '\n').encode()
    return files, raw


def observation_keys(rows):
    return {(r['indicator'], r['geo'], r['year']) for r in rows}


def validate(files, indicators):
    """Check the same invariants on the freshly captured and the offline snapshot."""
    manifest = json.loads(files['manifest.json'])
    if manifest['years'] != [START, END]:
        raise ValueError('Snapshot year range changed')
    downloads = manifest['downloads']
    for name, url in urls(indicators).items():
        record = downloads[name]
        when = datetime.fromisoformat(record['fetched_utc'])
        if (record['url'] != url or when.tzinfo != timezone.utc
                or not re.fullmatch('[0-9a-f]{64}', record['sha256'])):
            raise ValueError(f'{name}: invalid download metadata or changed query')
        if name.endswith('.json') and date.fromisoformat(record['release']) > when.date():
            raise ValueError(f'{name}: invalid release date')
    if downloads['worldbank.json']['release'] != downloads['context.json']['release']:
        raise ValueError('WDI: inconsistent releases')
    lookup = {i['code']: i for i in indicators if i['source'] in BUCKETS}
    tidy = {}
    for bucket in SOURCES:
        name = f'{bucket}.csv'
        meta, body = manifest['tidy'][name], files[name]
        if digest(body) != meta['sha256']:
            raise ValueError(f'{name}: checksum mismatch')
        rows = tidy[bucket] = read_csv(body)
        if len(rows) != meta['rows'] or len(rows) != len(observation_keys(rows)):
            raise ValueError(f'{name}: missing or repeated rows')
        for r in rows:
            code, geo, year, value = r['indicator'], r['geo'], int(r['year']), float(r['value'])
            if not START <= year <= END or not math.isfinite(value):
                raise ValueError(f'{name}: invalid year or value')
            if bucket == 'brent':
                file, expected_unit = 'brent.csv', PRICE_UNIT
                if (code != fred.CODE or geo != 'WLD' or not fred.MIN_DAYS <= int(r['days']) <= 366
                        or value <= 0):
                    raise ValueError(f'{name}: invalid Brent annual mean')
            else:
                ind = lookup[code]
                if (geo not in COUNTRIES or BUCKETS[ind['source']] != bucket
                        or (ind['id'] in KAZ_ONLY and geo != 'KAZ')):
                    raise ValueError(f'{name}: unexpected series {code}/{geo}')
                expected_unit = unit(ind, geo)
                file = 'context.json' if ind['id'] in KAZ_ONLY else 'worldbank.json'
                if bucket == 'ti-cpi':
                    file = 'cpi.xlsx'
                    if year < 2012 or not value.is_integer() or not 0 <= value <= 100:
                        raise ValueError(f'{name}: invalid CPI score')
                if bucket == 'wgi':
                    file = 'wgi.json'
                    se = float(r['se'])
                    if (not math.isfinite(se) or se <= 0 or int(r['sources']) <= 0
                            or bounds(value, se) != (float(r['lower']), float(r['upper']))):
                        raise ValueError(f'{name}: invalid WGI uncertainty')
            record = downloads[file]
            if (r['unit'] != expected_unit or r['source'] != SOURCES[bucket]
                    or r['release'] != record['release'] or r['fetched'] != record['fetched_utc'][:10]):
                raise ValueError(f'{name}: wrong unit or provenance for {code}/{geo}')
        if bucket != 'brent':
            expected = {code for code, i in lookup.items() if BUCKETS[i['source']] == bucket}
            if {r['indicator'] for r in rows} != expected:
                raise ValueError(f'{name}: missing series')
    if (len(tidy['wgi']) != (END - START) * len(COUNTRIES) * (len(WGI) // 3)
            or any(r['year'] == '2001' for r in tidy['wgi'])):
        raise ValueError('Unexpected WGI coverage')
    if (len(tidy['brent']) != END - START + 1
            or len(tidy['ti-cpi']) != len(COUNTRIES) * (END - 2012 + 1)):
        raise ValueError('Missing Brent or CPI year')
    return tidy


def guard_coverage(previous, current):
    def content(rows):
        keys = ('value', 'se', 'lower', 'upper', 'sources', 'days')
        return {(r['indicator'], r['geo'], r['year']): tuple(r.get(k) for k in keys) for r in rows}

    for bucket, rows in previous.items():
        old, new = content(rows), content(current[bucket])
        lost = old.keys() - new.keys()
        revised = sum(old[key] != new[key] for key in old.keys() & new.keys())
        print(f'  {bucket}: {len(new.keys() - old.keys())} added, {revised} revised, {len(lost)} lost')
        if lost:
            raise ValueError(f'{bucket}: would drop {len(lost)} observations, first: {min(lost)}')
        if bucket in ('wgi', 'worldbank') and rows[0]['release'] > current[bucket][0]['release']:
            raise ValueError(f'{bucket}: older release')
    counts = {r['year']: int(r['days']) for r in current['brent']}
    if any(counts[r['year']] < int(r['days']) for r in previous['brent']):
        raise ValueError('Brent: would lose daily quotes')
