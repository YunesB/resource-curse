"""Recompute the published numbers from the CSV downloads, independently of the app."""
import csv
import json
import statistics
import unittest
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


def rows(name):
    with (ROOT / 'public/data' / f'resource-curse-{name}.csv').open(
        encoding='utf-8-sig', newline=''
    ) as data:
        return list(csv.DictReader(data))


def corr(pairs):
    return statistics.correlation(*zip(*pairs))


class ReleaseTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.groups = defaultdict(dict)
        for p in rows('pairs'):
            group = cls.groups[p['scope'], p['id'], p['mode'], p['period']]
            if p['year'] in group:
                raise ValueError('Duplicate pair')
            group[p['year']] = (float(p['x']), float(p['y']))

    def test_archive_matches_individual_downloads(self):
        data = ROOT / 'public/data'
        files = sorted(data.glob('resource-curse-*.csv'))
        with ZipFile(data / 'kern-data.zip') as archive:
            self.assertEqual(archive.namelist(), [f.name for f in files])
            for file in files:
                self.assertEqual(archive.read(file.name), file.read_bytes(), file.name)

    def test_exported_correlations(self):
        seen = set()
        for r in rows('results'):
            key = r['scope'], r['id'], r['mode'], r['period']
            self.assertNotIn(key, seen)
            seen.add(key)
            pairs = self.groups[key]
            self.assertEqual(list(pairs), r['years'].split())
            self.assertEqual(len(pairs), int(r['n']))
            if not r['r']:
                self.assertIn(r['reason'], ('few', 'missing', 'constant'))
                continue
            expected = corr(pairs.values())
            self.assertAlmostEqual(float(r['r']), expected, places=12)
            self.assertAlmostEqual(float(r['abs_r']), abs(expected), places=12)
        self.assertTrue(self.groups.keys() <= seen)
        self.assertEqual(len(seen), 84)

    def test_story_comparisons_use_their_own_samples(self):
        # Each question in chapters 5 and 6 has a different denominator.
        matrix = {(r['id'], r['mode'], r['period']): r for r in rows('results')
                  if r['scope'] == 'matrix' and r['r']}
        periods = ['p1', 'p2']
        samples = {p: {i for i, mode, period in matrix if mode == 'changes' and period == p}
                   for p in periods}
        switches = {p: {i for i in samples[p] if matrix[i, 'levels', p]['strength']
                        != matrix[i, 'changes', p]['strength']} for p in periods}
        self.assertEqual(len(samples['p1'] | samples['p2']), 13)
        self.assertEqual((len(switches['p1']), len(switches['p2'])), (3, 7))
        self.assertEqual(len(switches['p1'] | switches['p2']), 8)

        shared = samples['p1'] & samples['p2']
        self.assertEqual(len(shared), 12)
        self.assertEqual(samples['p2'] - shared, {'cpi'})
        weaker = {i for i in shared if float(matrix[i, 'changes', 'p2']['abs_r'])
                  < float(matrix[i, 'changes', 'p1']['abs_r'])}
        self.assertEqual(len(weaker), 8)
        self.assertIn('kzt', weaker)
        for period in periods:
            self.assertGreater(float(matrix['exp', 'changes', period]['r']), 0.5)
        self.assertEqual(matrix['exp', 'changes', 'p2']['years'].split()[-1], '2024')

        fragile = {r['id'] for r in rows('omissions') if r['period'] == 'p2' and r['strength']
                   and r['strength'] != matrix[r['id'], 'changes', 'p2']['strength']}
        self.assertEqual((len(fragile), len(samples['p2'])), (10, 13))

    def test_omitted_pairs(self):
        for row in rows('omissions'):
            pairs = self.groups['matrix', row['id'], 'changes', row['period']].copy()
            pairs.pop(row['omitted_change_year'])
            self.assertEqual(len(pairs), int(row['remaining_n']))
            if len(pairs) < 6:
                self.assertEqual(row['reason'], 'few')
            else:
                self.assertAlmostEqual(float(row['r']), corr(pairs.values()), places=12)

    def test_story_examples_and_conclusion(self):
        # Tenge appreciation means fewer tenge per dollar. Export revenue is in dollars.
        for key, direction, expected, exceptions in [
            (('kzt', 'p1'), -1, 9, {'2012'}),
            (('kzt', 'p2'), -1, 5, {'2018', '2021', '2022', '2023'}),
            (('exp', 'p2'), 1, 7, {'2024'}),
        ]:
            indicator, period = key
            pairs = self.groups['matrix', indicator, 'changes', period]
            matches = {year for year, (x, y) in pairs.items() if direction * x * y > 0}
            self.assertEqual(len(matches), expected)
            self.assertEqual(set(pairs) - matches, exceptions)

        checks = {(r['id'], r['omitted_change_year']): r['strength']
                  for r in rows('omissions') if r['period'] == 'p2'}
        self.assertEqual(checks['imp', '2020'], 'weak')
        for year in self.groups['matrix', 'exp', 'changes', 'p2']:
            self.assertEqual(checks['exp', year], 'strong')

        per_person = {int(r['year']): float(r['value']) for r in rows('series')
                      if r['geo'] == 'KAZ' and r['indicator'] == 'NY.GDP.PCAP.PP.KD'}
        for start, end, expected in [(2014, 2016, -0.7), (2006, 2025, 67.7)]:
            self.assertEqual(round(100 * (per_person[end] / per_person[start] - 1), 1), expected)

    def test_boundary_samples(self):
        for row in rows('boundaries'):
            pairs = {year: pair for p in ('p1', 'p2') for year, pair in
                     self.groups['matrix', row['id'], 'changes', p].items()}
            for side in ('before', 'after'):
                years = [y for y in pairs if (int(y) <= int(row['boundary'])) == (side == 'before')]
                self.assertEqual(years, row[side + '_years'].split())
                if len(years) >= 6:
                    self.assertAlmostEqual(float(row[side + '_r']),
                                           corr([pairs[y] for y in years]), places=12)

    def test_context_uses_annual_rates(self):
        sources = {(r['indicator'], r['year']): float(r['value'])
                   for r in rows('series') if r['geo'] == 'KAZ'}
        for series, code in [('growth','NY.GDP.MKTP.KD.ZG'), ('exportGrowth','NE.EXP.GNFS.KD.ZG')]:
            for period in ('p1','p2'):
                pairs = self.groups['rate',series,'changes',period]
                self.assertTrue(pairs)
                for year, (_, value) in pairs.items():
                    self.assertEqual(value, sources[code, year])

    def test_finance(self):
        data = json.loads((ROOT / 'src/shared/data/finance.json').read_text())
        for r in rows('finance'):
            expected = data[r['scope']][r['year']][r['field']]
            self.assertAlmostEqual(expected, float(r['value']), places=8)
        self.assertEqual(len(rows('monthly')), 72)
        for year, expected in [('2024', 28.5), ('2025',24.9)]:
            fund = data['fund'][year]
            budget = data['revenue'][year]
            share = 100 * (fund['guaranteed'] + fund['targeted']) / budget['revenue_incl_transfers']
            self.assertAlmostEqual(budget['fund_share_pct'], share)
            self.assertEqual(round(share,1),expected)
        self.assertEqual(data['fund']['2023']['monthly_sum'],3999)
        self.assertEqual(data['fund']['2023']['transfers'],4000)

    def test_monthly_chart_matches_download_and_annual_checks(self):
        data = json.loads((ROOT / 'src/shared/data/finance.json').read_text())
        published = {(int(r['year']), int(r['month'])): float(r['transfer_billion_kzt'])
                     for r in rows('monthly')}
        self.assertEqual([row['year'] for row in data['monthly']], list(range(2020, 2026)))
        for row in data['monthly']:
            year, values = row['year'], row['values']
            self.assertEqual(values, [published[year, m] for m in range(1, 13)])
            if str(year) in data['fund']:
                self.assertAlmostEqual(sum(values), data['fund'][str(year)]['monthly_sum'])

    def test_wgi_comparisons_in_story(self):
        ranges = {(r['indicator'], int(r['year'])): (float(r['lower']),float(r['upper']))
                  for r in rows('wgi') if r['geo']=='KAZ'}
        for start, expected in [(2006,{'CC','GE'}),(2016,{'CC'})]:
            separated = set()
            for code in ['GE','CC','RQ','PV','RL','VA']:
                key = f'GOV_WGI_{code}.EST'
                a,b = ranges[key,start], ranges[key,2025]
                if a[1] < b[0] or b[1] < a[0]:
                    separated.add(code)
            self.assertEqual(separated,expected)


if __name__ == '__main__':
    unittest.main()
