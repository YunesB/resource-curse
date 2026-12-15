"""World Bank Indicators API. Fail on partial pages, errors and ambiguous keys."""

import json
import math
import os
import tempfile
import urllib.request
from datetime import date
from pathlib import Path

RAW_DIR = Path(__file__).resolve().parents[2] / 'data' / 'raw'


def url(codes, countries, start, end, source=2):
    return (f'https://api.worldbank.org/v2/country/{";".join(countries)}/indicator/{";".join(codes)}'
            f'?format=json&source={source}&per_page=20000&date={start}:{end}')


def parse(body, codes, countries, start, end, source=2):
    response = json.loads(body)
    if not isinstance(response, list) or len(response) != 2 or not response[1]:
        raise ValueError('World Bank: empty result or API error')
    meta, rows = response
    if (meta['page'] != 1 or meta['pages'] != 1 or len(rows) != meta['total']
            or meta.get('sourceid') not in (None, str(source), source)):
        raise ValueError('World Bank: incomplete result or wrong database')
    release = date.fromisoformat(meta['lastupdated']).isoformat()
    seen, values = set(), {}
    for row in rows:
        code, geo, year = row['indicator']['id'], row['countryiso3code'], int(row['date'])
        key = code, geo, year
        if code not in codes or geo not in countries or not start <= year <= end or key in seen:
            raise ValueError(f'World Bank: unexpected or repeated key {key}')
        seen.add(key)
        value = row['value']
        if value is not None:
            if type(value) not in (int, float) or not math.isfinite(value):
                raise ValueError(f'World Bank: invalid observation {key}')
            values[key] = value
    if {k[0] for k in values} != set(codes) or {k[1] for k in values} != set(countries):
        raise ValueError('World Bank: missing indicator or country')
    return release, values


def raw_path(indicator, country='KAZ', source=2, start=1990, end=2030):
    return RAW_DIR / f'wb_{indicator}_{country.replace(";", "-")}_s{source}_{start}-{end}.json'


def series(indicator, country='KAZ', start=1990, end=2030, source=2):
    """Range-specific cache used by the optional wages script only."""
    countries = country.split(';')
    path = raw_path(indicator, country, source, start, end)
    args = [indicator], countries, start, end, source
    if path.exists():
        _, values = parse(path.read_bytes(), *args)
    else:
        with urllib.request.urlopen(url(*args), timeout=120) as response:
            body = response.read()
        _, values = parse(body, *args)
        path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
            tmp.write(body)
        os.replace(tmp.name, path)
    result = {geo: {} for geo in countries}
    for (_, geo, year), value in values.items():
        result[geo][year] = value
    return result[country] if len(countries) == 1 else result
