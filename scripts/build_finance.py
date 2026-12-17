"""Check published totals before converting the six source tables to billion KZT."""
import csv
import json
from decimal import Decimal, InvalidOperation
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'data/manual/finance'
PUBLIC = ROOT / 'public/data'
MILLION = Decimal(1_000_000)


def require(test, message):
    if not test:
        raise ValueError(message)


def read(name, years, monthly=False):
    data = {}
    with (INPUT / f'{name}.csv').open(encoding='utf-8-sig', newline='') as f:
        for row in csv.DictReader(f):
            year = int(row.pop('year'))
            key = (year, int(row.pop('month'))) if monthly else year
            require(key not in data and row['source'].startswith('https://'), f'{name}: {key}')
            for field, value in row.items():
                if field in ('source', 'excel_cells', 'instrument'):
                    continue
                error = f'{name}: {key} invalid {field}'
                try:
                    number = Decimal(value)
                except (InvalidOperation, TypeError, ValueError) as exc:
                    raise ValueError(error) from exc
                require(number.is_finite(), error)
                row[field] = number
            data[key] = row
    expected = {(y, m) for y in years for m in range(1, 13)} if monthly else set(years)
    require(data.keys() == expected, f'{name}: check year/month coverage')
    return data


def build():
    funds = read('fund_annual', range(2023, 2026))
    monthly = read('fund_monthly', range(2020, 2026), monthly=True)
    budgets = read('budget_revenue', [2024, 2025])
    balances = read('budget_balance', range(2022, 2026))
    consolidated = read('tax_consolidated', range(2023, 2026))
    state = read('state_taxes', [2023, 2025])
    transfers = {}
    for y in sorted(funds):
        r = funds[y]
        if y-1 in funds:
            require(funds[y-1]['closing'] == r['opening'], f'Opening balance {y}')
        change = r['inflows'] - r['total_uses'] + r['investment_income'] + r['other_adjustments']
        require(change == r['closing'] - r['opening'], f'Fund identity {y}')
        transfers[y] = (r['guaranteed'] + r['targeted']) / MILLION
        require(transfers[y] <= r['total_uses'] / MILLION, f'Fund uses {y}')
        # Annual report takes precedence. Month-by-month releases are rounded.
        total = sum(monthly[y, m]['transfer_billion_kzt'] for m in range(1, 13))
        require(abs(total - transfers[y]) <= 6, f'Monthly vs annual {y}')
        r['transfers'] = transfers[y] * MILLION
        r['balance_change'] = change
        r['monthly_sum'] = total * MILLION
    for y, r in budgets.items():
        revenue = r['revenue_incl_transfers_bn']
        require(0 <= transfers[y] <= r['all_transfers_bn'] <= revenue, f'Transfers {y}')
        r['fund_share_pct'] = 100 * transfers[y] / revenue
    for y, r in balances.items():
        ratio = 100 * r['non_oil_balance_bn'] / r['gdp_bn']
        require(abs(ratio - r['non_oil_balance_pct_gdp']) <= Decimal('0.05'), f'GDP {y}')
    for y, r in consolidated.items():
        total = r['total_tax_bn']
        nonoil = r['nonoil_tax_bn']
        require(r['gdp_bn'] == balances[y]['gdp_bn'], f'GDP vintage {y}')
        require(abs(nonoil + r['oil_tax_bn'] - total) <= Decimal('0.1'), f'Tax sum {y}')
        require(abs(100 * nonoil / total - r['nonoil_share_pct']) <= Decimal('0.05'), f'Tax share {y}')
        r['nonoil_gdp_pct'] = 100 * nonoil / r['gdp_bn']
    for r in state.values():
        for tax in ('pit', 'vat'):
            r[f'{tax}_share_pct'] = 100 * r[f'{tax}_thousand_kzt'] / r['tax_total_thousand_kzt']
    gap = balances[2025]
    duty = state[2025]['crude_export_duty_thousand_kzt'] / MILLION
    require(abs(gap['overall_balance_bn'] - transfers[2025] - duty -
                gap['non_oil_balance_bn']) < Decimal('0.1'), '2025 non-oil balance')

    tables = {}
    rows = []
    for name, dataset, divisor, locator in (
        ('fund', funds, MILLION, '№ '),
        ('revenue', budgets, 1, 'ВАП 13'),
        ('balance', balances, 1, 'ВАП 32'),
        ('consolidated', consolidated, 1, 'ВАП 12'),
        ('state', state, MILLION, ''),
    ):
        tables[name] = {}
        for year, r in sorted(dataset.items()):
            output = tables[name][year] = {}
            for key, raw in r.items():
                if isinstance(raw, str):
                    continue
                pct = key.endswith('_pct') or '_pct_gdp' in key
                value = raw if pct else raw / divisor
                field = key.removesuffix('_bn').removesuffix('_thousand_kzt')
                output[field] = float(value)
                ref = locator + r.get('instrument', r.get('excel_cells', ''))
                url = r['source']
                formula = {
                    'transfers': 'guaranteed + targeted',
                    'balance_change': 'closing - opening',
                    'monthly_sum': 'sum(transfer_billion_kzt)',
                    'fund_share_pct': '100 * fund.transfers / revenue_incl_transfers',
                    'nonoil_gdp_pct': '100 * nonoil_tax / gdp',
                    'pit_share_pct': '100 * pit / tax_total',
                    'vat_share_pct': '100 * vat / tax_total',
                }.get(field, '')
                if field == 'monthly_sum':
                    ref, url = 'НБК', monthly[year, 1]['source']
                if field == 'fund_share_pct':
                    url += ' | ' + funds[year]['source']
                rows.append([year, name, field, '%' if pct else 'млрд ₸',
                             str(round(value, 10)), formula, ref, url])
    with (PUBLIC / 'resource-curse-finance.csv').open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(['year', 'scope', 'field', 'unit', 'value', 'formula', 'locator', 'source'])
        writer.writerows(rows)
    (PUBLIC / 'resource-curse-monthly.csv').write_bytes((INPUT / 'fund_monthly.csv').read_bytes())
    # Preserve the central bank's rounded monthly releases, separate from the annual report.
    tables['monthly'] = [
        {'year': year, 'values': [float(monthly[year, m]['transfer_billion_kzt'])
                                  for m in range(1, 13)]}
        for year in sorted({y for y, _ in monthly})
    ]
    (ROOT / 'src/shared/data/finance.json').write_text(
        json.dumps(tables, ensure_ascii=False, indent=2, allow_nan=False) + '\n',
        encoding='utf-8', newline='\n')
    print(f'Finance: {len(rows)} values, {len(monthly)} months, annual identities verified.')


if __name__ == '__main__':
    build()
