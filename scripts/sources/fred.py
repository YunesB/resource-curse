"""FRED (fred.stlouisfed.org): daily series as CSV, open, no key."""

import csv
import os
import statistics
import urllib.request

RAW_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'raw')


def raw_path(series_id: str) -> str:
    return os.path.join(RAW_DIR, f'fred_{series_id}.csv')


def annual_mean(series_id: str) -> dict:
    """{year: mean of the daily observations} — e.g. DCOILBRENTEU for Brent."""
    os.makedirs(RAW_DIR, exist_ok=True)
    path = raw_path(series_id)
    if not os.path.exists(path):
        print(f'  downloading fred {series_id} …')
        url = f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}'
        with urllib.request.urlopen(url, timeout=120) as resp, open(path, 'wb') as out:
            out.write(resp.read())
    by_year: dict = {}
    with open(path, encoding='utf-8') as f:
        for row in csv.DictReader(f):
            value = row.get(series_id)
            if value and value != '.':
                by_year.setdefault(int(row['observation_date'][:4]), []).append(float(value))
    return {year: statistics.mean(values) for year, values in by_year.items()}
