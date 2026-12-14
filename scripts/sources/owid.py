"""Our World in Data grapher CSVs.

OWID answers scripted Python requests with 403, so the CSV is fetched once by hand
into data/raw and read from there:

  curl -L -o data/raw/owid-<slug>.csv \\
    'https://ourworldindata.org/grapher/<slug>.csv?v=1&csvType=full&useColumnShortNames=true'
"""

import csv
import os

RAW_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'raw')


def raw_path(slug: str) -> str:
    return os.path.join(RAW_DIR, f'owid-{slug}.csv')


def series(slug: str, column: str, countries: tuple) -> dict:
    """{iso3: {year: value}} for one column of a cached grapher CSV."""
    path = raw_path(slug)
    if not os.path.exists(path):
        raise SystemExit(
            f'  missing {path}\n  fetch it once with:\n'
            f"  curl -L -o {path} 'https://ourworldindata.org/grapher/{slug}.csv?v=1&csvType=full&useColumnShortNames=true'"
        )
    out: dict = {}
    with open(path, encoding='utf-8') as f:
        for row in csv.DictReader(f):
            if row.get('code') in countries and row.get(column):
                out.setdefault(row['code'], {})[int(row['year'])] = float(row[column])
    return out
