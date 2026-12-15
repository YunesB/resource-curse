"""Arithmetic means of observed daily Brent quotes for complete calendar years."""

import csv
import io
import math
import statistics
from collections import defaultdict
from datetime import date

CODE = 'DCOILBRENTEU'
URL = f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={CODE}'
# In 2001 and 2002, FRED reports 194 non-missing quotes across 12 months.
MIN_DAYS = 180


def annual_means(body, start, end):
    rows = csv.DictReader(io.StringIO(body.decode('utf-8-sig')))
    if rows.fieldnames != ['observation_date', CODE]:
        raise ValueError('FRED: missing date or price column')
    years = defaultdict(list)
    seen, months = set(), defaultdict(set)
    for row in rows:
        day = date.fromisoformat(row['observation_date'])
        if not start <= day.year <= end:
            continue
        if day in seen or None in row:
            raise ValueError(f'FRED: duplicate date or extra field on {day}')
        seen.add(day)
        if row[CODE] in ('', '.'):
            continue  # weekends and public holidays
        price = float(row[CODE])
        if not math.isfinite(price) or price <= 0:
            raise ValueError(f'FRED: invalid price on {day}')
        years[day.year].append(price)
        months[day.year].add(day.month)
    result = {}
    for year in range(start, end + 1):
        prices = years[year]
        if len(months[year]) != 12 or len(prices) < MIN_DAYS:
            raise ValueError(f'FRED: incomplete year {year} ({len(prices)} daily quotes)')
        result[year] = round(statistics.mean(prices), 2), len(prices)
    return result
