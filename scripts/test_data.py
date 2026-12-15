"""Offline checks for both build paths. Run with python3 -I scripts/test_data.py."""

import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parent))

import build_finance as finance  # noqa: E402
import build_resource_curse as story  # noqa: E402
import build_wages as wages  # noqa: E402
import snapshot  # noqa: E402
from sources import fred, transparency, worldbank  # noqa: E402


def wb_response(years, **changes):
    rows = [{'indicator': {'id': 'A'}, 'countryiso3code': 'KAZ',
             'date': str(year), 'value': year - 2000, **changes} for year in years]
    meta = {'page': 1, 'pages': 1, 'total': len(rows), 'lastupdated': '2026-11-11'}
    return json.dumps([meta, rows]).encode()


class Sources(unittest.TestCase):
    def test_worldbank_rejects_incomplete_and_unexpected_data(self):
        invalid = [
            b'', b'[{"message": "bad indicator"}]', wb_response([]),
            wb_response([2000, 2000]), wb_response([2026]),
            wb_response([2000]).replace(b'"pages": 1', b'"pages": 2'),
            wb_response([2000], value=None), wb_response([2000], value=float('nan')),
            wb_response([2000], countryiso3code='AZE'), wb_response([2000], indicator={'id': 'B'}),
        ]
        for body in invalid:
            with self.subTest(body=body), self.assertRaises(ValueError):
                worldbank.parse(body, ['A'], ['KAZ'], 2000, 2025)

    def test_worldbank_cache_key_includes_dates_and_database(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(worldbank, 'RAW_DIR', Path(temp)):
            for start, end in [(2000, 2025), (2009, 2010), (1990, 2030)]:
                years = range(start, end + 1)
                path = worldbank.raw_path('A', start=start, end=end)
                self.assertFalse(path.exists())
                path.write_bytes(wb_response(years))
                self.assertEqual(set(worldbank.series('A', start=start, end=end)), set(years))
            self.assertFalse(worldbank.raw_path('A', source=3).exists())
            path.write_bytes(b'')
            with self.assertRaises(ValueError):
                worldbank.series('A')

    def test_fred_rejects_html_gaps_duplicates_and_nonfinite_prices(self):
        header = f'observation_date,{fred.CODE}\n'
        rows = [f'{date(2025, 1, 1) + timedelta(days=i)},10\n' for i in range(0, 365, 2)]
        good = header + ''.join(rows)
        self.assertEqual(fred.annual_means(good.encode(), 2025, 2025), {2025: (10, 183)})
        for bad in ('<html>Error</html>', header, good + rows[0], header + ''.join(rows[:-20]),
                    good.replace(',10', ',NaN', 1)):
            with self.assertRaises(ValueError):
                fred.annual_means(bad.encode(), 2025, 2025)

    def test_ti_reads_scores_instead_of_ranks(self):
        def book(years):
            cols = [chr(ord('D') + i) for i in range(len(years))]
            labels = ''.join(f'<c r="{c}1"><v>CPI Score {y}</v></c>' for c, y in zip(cols, years))
            values = ''.join(f'<c r="{c}2"><v>38</v></c>' for c in cols)
            data = io.BytesIO()
            with ZipFile(data, 'w') as workbook:
                workbook.writestr('xl/workbook.xml', '<book xmlns:r="urn:rel"><sheet '
                                  'name="CPI Timeseries 2012 - 2025" r:id="s"/></book>')
                workbook.writestr('xl/_rels/workbook.xml.rels', '<rels><rel Id="s" Target="t"/></rels>')
                workbook.writestr('xl/sharedStrings.xml', '<sst><si><t>KAZ</t></si></sst>')
                workbook.writestr('xl/t', f'<rows><row><c r="B1"><v>ISO3</v></c>{labels}</row>'
                                  f'<row><c r="B2" t="s"><v>0</v></c><c r="C2"><v>96</v></c>'
                                  f'{values}</row></rows>')
            return data.getvalue()

        self.assertEqual(transparency.scores(book(range(2012, 2026)), ['KAZ'])['KAZ', 2025], 38)
        with self.assertRaises(ValueError):
            transparency.scores(book(range(2012, 2025)), ['KAZ'])


class Data(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tables = story.manual_inputs()
        cls.tidy = story.load_tidy(cls.tables['indicators'])
        cls.outputs = story.render(cls.tables, cls.tidy)
        cls.data = json.loads(cls.outputs[story.OUT_JSON])
        cls.indicators = story.unique(cls.data['indicators'], 'id')

    def test_offline_build_ignores_raw_and_reproduces_outputs(self):
        with patch.object(snapshot, 'capture', side_effect=AssertionError('network')), \
                patch.object(story, 'publish') as publish, redirect_stdout(io.StringIO()):
            story.build()
            publish.assert_called_once_with(self.outputs)
        for path, body in self.outputs.items():
            self.assertEqual(body, path.read_bytes(), str(path))
            if path.suffix == '.csv':
                self.assertTrue(body.startswith(b'\xef\xbb\xbf'))
        self.assertEqual(self.data['updated'], max(r['fetched'] for rows in self.tidy.values() for r in rows))

    def test_tampering_and_missing_rows(self):
        files = {p.name: p.read_bytes() for p in story.TIDY.iterdir() if p.is_file()}
        with self.assertRaisesRegex(ValueError, 'checksum'):
            snapshot.validate({**files, 'brent.csv': b''}, self.tables['indicators'])
        with redirect_stdout(io.StringIO()), self.assertRaisesRegex(ValueError, 'drop'):
            snapshot.guard_coverage(self.tidy, {**self.tidy, 'worldbank': self.tidy['worldbank'][1:]})
        with redirect_stdout(io.StringIO()), self.assertRaisesRegex(ValueError, 'daily quotes'):
            brent = [dict(r, days='180') for r in self.tidy['brent']]
            snapshot.guard_coverage(self.tidy, {**self.tidy, 'brent': brent})

    def test_failed_refresh_does_not_publish(self):
        with patch('subprocess.check_output', return_value=b''), patch.object(story, 'publish') as publish, \
                redirect_stdout(io.StringIO()), self.assertRaisesRegex(ValueError, 'empty response'):
            story.build(refresh=True)
        publish.assert_not_called()

    def test_manual_references_and_missing_signs(self):
        self.assertEqual(self.indicators['cpi']['sign'], {'p1': None, 'p2': None})
        self.assertEqual(self.indicators['wages']['series'], {})
        with self.assertRaisesRegex(ValueError, 'unknown source'):
            story.refs('missing', self.data['sources'], 'test')

    def test_malformed_indicator_definitions_stop_the_build(self):
        for change in [
            {'role': 'crad'}, {'role': 'wgi'}, {'transform': 'dif'}, {'transform': ''},
            {'code': 'MISSING'}, {'sign_support': 'indirect'}, {'sign_2006_2016': '1'},
        ]:
            indicators = [dict(i, **change) if i['id'] == 'growth' else i
                          for i in self.tables['indicators']]
            with self.subTest(change=change), self.assertRaisesRegex(ValueError, 'growth'):
                story.site_data({**self.tables, 'indicators': indicators}, self.tidy)

    def test_currencies_ppp_and_country_coverage(self):
        rows = snapshot.read_csv(self.outputs[story.OUT_CSV_DIR / 'resource-curse-series.csv'])
        for row in rows:
            if row['indicator'] == 'PA.NUS.FCRF':
                self.assertEqual(row['unit'], snapshot.CURRENCIES[row['geo']] + '/USD')
                self.assertIn(story.CURRENCY_NAMES[row['geo']], row['label'])
            if row['indicator'] == 'NY.GDP.PCAP.PP.CD':
                self.assertIn('междунар', row['unit'])
        for name in snapshot.KAZ_ONLY:
            self.assertEqual(set(self.indicators[name]['series']), {'KAZ'})

    def test_cpi_and_brent(self):
        cpi = self.indicators['cpi']['series']
        self.assertEqual({k: s['2025'] for k, s in cpi.items()}, {'KAZ': 38, 'AZE': 30, 'NOR': 81})
        self.assertEqual(self.data['brent']['2025'], 69.14)

    def test_wgi_intervals_match_published_estimate_scale(self):
        interval = self.indicators['wgi_cc']['intervals']['KAZ']['2025']
        self.assertEqual(interval, {'lower': -0.528144, 'upper': 0.0039448, 'sources': 11})
        for item in self.indicators.values():
            if item['source'] == 'wgi':
                for geo, series in item['series'].items():
                    self.assertEqual(item['intervals'][geo].keys(), series.keys())
                    self.assertNotIn('2001', series)
            else:
                self.assertNotIn('intervals', item)


class Finance(unittest.TestCase):
    def test_finance_exports_match_the_manual_tables(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            public = root / 'public/data'
            public.mkdir(parents=True)
            (root / 'src/shared/data').mkdir(parents=True)
            with patch.object(finance, 'ROOT', root), patch.object(finance, 'PUBLIC', public), \
                    redirect_stdout(io.StringIO()):
                finance.build()
            for name in ('src/shared/data/finance.json', 'public/data/resource-curse-finance.csv',
                         'public/data/resource-curse-monthly.csv'):
                self.assertEqual((root / name).read_bytes(), (story.ROOT / name).read_bytes(), name)

    def test_invalid_months_fail_even_without_an_annual_report(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(finance, 'INPUT', Path(temp)):
            path = Path(temp) / 'fund_monthly.csv'
            for invalid in ('NaN', 'Infinity', '-Infinity', '', '575?'):
                path.write_text('year,month,transfer_billion_kzt,source\n'
                                f'2020,1,{invalid},https://example.org/\n', encoding='utf-8')
                with self.subTest(value=invalid), self.assertRaisesRegex(ValueError, 'transfer_billion_kzt'):
                    finance.read('fund_monthly', [2020], monthly=True)


class ArchivedWages(unittest.TestCase):
    def test_suppressed_and_missing_activities_are_unknown(self):
        disclosed = {wages.TOTAL: 100, wages.MINING: 10, wages.METALS: 5, wages.REFINING: 0,
                     **dict.fromkeys(wages.PUBLIC, 5)}
        self.assertEqual(wages.payroll_mix(disclosed), {'extractive': 0.15, 'public': 0.15, 'estimated': False})
        hidden = wages.payroll_mix({**disclosed, wages.MINING: None})
        self.assertEqual(hidden, {'extractive': None, 'public': 0.15, 'estimated': False})
        del disclosed[wages.PUBLIC[0]]
        self.assertIsNone(wages.payroll_mix(disclosed)['public'])
        del disclosed[wages.METALS]
        self.assertIsNone(wages.payroll_mix(disclosed)['extractive'])
        self.assertIsNone(wages.pearson([], []))
        self.assertIsNone(wages.pearson([0, 0], [1, 2]))
        self.assertIsNone(wages.median([]))
        self.assertEqual(wages.median([1, 2]), 1.5)


if __name__ == '__main__':
    unittest.main()
