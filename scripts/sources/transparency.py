"""Transparency International's comparable CPI scores from the official XLSX."""

import io
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

RELEASE = 2025
URL = f'https://images.transparencycdn.org/images/CPI{RELEASE}_Results.xlsx'
CODE = 'corruption-perceptions-index'


def scores(body, countries):
    with ZipFile(io.BytesIO(body)) as book:
        sheets = ET.fromstring(book.read('xl/workbook.xml')).findall('.//{*}sheet')
        sheet = next(s for s in sheets if s.get('name') == f'CPI Timeseries 2012 - {RELEASE}')
        rel = next(v for k, v in sheet.attrib.items() if k.endswith('}id'))
        links = ET.fromstring(book.read('xl/_rels/workbook.xml.rels'))
        target = next(r.get('Target') for r in links if r.get('Id') == rel)
        table = ET.fromstring(book.read('xl/' + target))
        strings = [''.join(s.itertext()) for s in ET.fromstring(book.read('xl/sharedStrings.xml'))]
    cols, result = {}, {}
    for row in table.findall('.//{*}row'):
        cells = {}
        for cell in row.findall('{*}c'):
            value = cell.findtext('{*}v')
            if value:
                col = cell.get('r').rstrip('0123456789')
                cells[col] = strings[int(value)] if cell.get('t') == 's' else value
        if cells.get('B') == 'ISO3':
            cols = {k: int(v[-4:]) for k, v in cells.items() if re.fullmatch(r'CPI score [0-9]{4}', v, re.I)}
        geo = cells.get('B')
        if geo in countries:
            for col, year in cols.items():
                value = int(cells[col])
                if (geo, year) in result or not 0 <= value <= 100:
                    raise ValueError(f'TI: duplicate or invalid CPI for {geo} {year}')
                result[geo, year] = value
    if set(result) != {(geo, year) for geo in countries for year in range(2012, RELEASE + 1)}:
        raise ValueError('TI: incomplete country/year coverage')
    return result
