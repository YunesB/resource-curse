"""World Bank Indicators API (api.worldbank.org/v2). Open, no key."""

import json
import os
import urllib.request

RAW_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'raw')


def raw_path(indicator: str, country: str = 'KAZ', source: int | None = None) -> str:
    safe = country.replace(';', '-')
    suffix = f'_s{source}' if source else ''
    return os.path.join(RAW_DIR, f'wb_{indicator}_{safe}{suffix}.json')


def series(indicator: str, country: str = 'KAZ', start: int = 1990, end: int = 2030, source: int | None = None) -> dict:
    """{year: value} for one indicator and country (or ';'-joined countries → {iso3: {year: v}}).

    `source` picks a database other than WDI, e.g. 3 for the Worldwide Governance Indicators.
    """
    os.makedirs(RAW_DIR, exist_ok=True)
    path = raw_path(indicator, country, source)
    if not os.path.exists(path):
        url = (
            f'https://api.worldbank.org/v2/country/{country}/indicator/{indicator}'
            f'?format=json&per_page=20000&date={start}:{end}'
        )
        if source:
            url += f'&source={source}'
        print(f'  downloading world bank {indicator} ({country}) …')
        with urllib.request.urlopen(url, timeout=120) as resp:
            data = json.load(resp)
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False)
    with open(path, encoding='utf-8') as f:
        data = json.load(f)
    rows = data[1] if len(data) > 1 and data[1] else []
    out: dict = {}
    for r in rows:
        if r['value'] is None:
            continue
        iso = r['countryiso3code']
        out.setdefault(iso, {})[int(r['date'])] = r['value']
    if ';' not in country:
        return out.get(country, {})
    return out
