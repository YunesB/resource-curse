"""Taldau (taldau.stat.gov.kz) — the Bureau of National Statistics' open API.

No key needed. One request returns the whole cross-tab of an indicator for the
dimension combination given in `dics` (the combination must match one the
indicator is published in — see GetIndexAttributes / the site's "Классификации"
list). Responses are large (a full wage cross-tab is ~1.3 GB of JSON) but come
one row per line, so they are read line by line instead of with json.load.
"""

import json
import os
import urllib.request

API = 'https://taldau.stat.gov.kz/ru/Api'
RAW_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'raw')

# Period ids used by the API
ANNUAL = 7


def raw_path(index_id: int, period: int = ANNUAL) -> str:
    return os.path.join(RAW_DIR, f'taldau_{index_id}_p{period}.json')


def download(index_id: int, dics: str, period: int = ANNUAL) -> str:
    """Fetch an indicator into data/raw once; later runs reuse the file."""
    path = raw_path(index_id, period)
    if os.path.exists(path):
        return path
    os.makedirs(RAW_DIR, exist_ok=True)
    url = f'{API}/GetIndexData/{index_id}?period={period}&dics={dics}'
    print(f'  downloading taldau {index_id} ({dics}) …')
    tmp = path + '.part'
    with urllib.request.urlopen(url, timeout=1800) as resp, open(tmp, 'wb') as out:
        while chunk := resp.read(1 << 20):
            out.write(chunk)
    os.replace(tmp, path)
    return path


def _number(value):
    if value in (None, '', 'x', '-'):
        return None
    try:
        return float(value)
    except ValueError:
        return None


def iter_rows(path: str):
    """Yield (term_ids, term_names, {year: value}) for every parseable row."""
    with open(path, encoding='utf-8') as f:
        for line in f:
            line = line.strip().rstrip(',')
            if not line.startswith('{'):
                continue
            if line.endswith(']'):
                line = line[:-1]
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue  # a cut-off last line of an interrupted response
            values = {}
            for p in row.get('periods', []):
                v = _number(p.get('value'))
                if v is not None:
                    values[int(p['name'][:4])] = v
            yield row['terms'], row['termNames'], values
