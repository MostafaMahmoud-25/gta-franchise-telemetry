"""Browser and data parity checks. Run: python tests/test_native_report.py
Requires playwright and its Chromium browser (pip install playwright).
"""
import csv
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

def main():
    bundle = (ROOT / 'assets/report-data.js').read_text(encoding='utf-8')
    data = json.loads(bundle.split('window.REPORT_DATA = ', 1)[1].rstrip(';\n'))
    for path in (ROOT / 'data').glob('*.csv'):
        with path.open(encoding='utf-8-sig', newline='') as stream:
            assert data['tables'][path.stem] == list(csv.DictReader(stream)), path.name
    assert len(data['notes']) >= 20
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={'width':1440,'height':1000}, reduced_motion='reduce')
        errors, external = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('request', lambda r: external.append(r.url) if r.url.startswith('http') else None)
        page.goto((ROOT / 'index.html').as_uri()+'?nointro', wait_until='domcontentloaded')
        page.wait_for_function('introDone', timeout=8000)
        page.wait_for_timeout(100)
        assert page.locator('.report-host.ready').count() == 6
        assert page.locator('iframe').count() == 0
        assert page.locator('.chart-scroll svg').count() == 10
        assert page.locator('#overview .kpi-value').all_text_contents() == ['235M','480M','49%','$3.79B','32.5M']
        assert page.locator('#gta6 .kpi-value').all_text_contents() == ['32.5M','$3.79B','53.0M','75.7%','$4.70B','99/100','7.92M','44.9M']
        assert page.locator('#gtav .kpi-value').all_text_contents() == ['235M','49%','$815.7M','11.21M']
        assert page.locator('#titles tbody tr').count() == 14
        assert '140.8%' in page.locator('#titles .data-table').text_content()
        assert page.locator('#regions .kpi-value').all_text_contents() == ['157.3M','11','4']
        assert page.locator('#regions .chart-slice').evaluate_all('(s)=>Math.abs(s.reduce((a,x)=>a+x.__data__.data.value,0)-161.62)<1e-8')
        page.locator('#titles .filter-chip', has_text='Mainline').click()
        mainline = sum(t['type']=='Mainline' for t in data['tables']['dim_title'])
        assert page.locator('#titles tbody tr').count() == mainline
        page.locator('#titles .filter-reset').click()
        page.locator('#titles .table-select').filter(has_text='Grand Theft Auto V').first.click()
        assert page.locator('#titles tbody tr').count() == 1
        page.locator('#titles .filter-reset').click()
        assert page.locator('#titles tbody tr').count() == 14
        page.locator('#titles .sort-button',has_text='Year').click()
        assert page.locator('#titles tbody tr').first.locator('td').nth(1).inner_text() == '2026'
        page.locator('#regions select').select_option('T12')
        assert page.locator('#regions .kpi-value').all_text_contents() == ['55.9M','5','4']
        page.locator('#regions .chart-slice').first.focus()
        assert page.locator('.chart-tooltip').is_visible()
        page.locator('#regions .chart-slice').first.press('Enter')
        page.locator('#regions .filter-reset').click()
        assert page.locator('#regions .kpi-value').first.inner_text() == '157.3M'
        assert page.locator('#gtav .chart-bar').evaluate_all('(s)=>JSON.stringify(s.map(n=>n.__data__.value))') == '[45,45,5,40,25,10,10,5,5]'
        assert page.locator('#gta6 .chart-column').evaluate_all('(s)=>JSON.stringify(s.slice(0,5).map(n=>n.__data__.value))') == '[17,32.5,44.9,47.8,53]'
        assert page.locator('#about .method-panel').count() == 4
        for width in [390,768,1440,2560]:
            page.set_viewport_size({'width':width,'height':1000})
            page.wait_for_timeout(150)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        page.set_viewport_size({'width':1440,'height':1400})
        for key in ['overview','titles','regions','gtav','gta6','about']:
            page.locator('#'+key).scroll_into_view_if_needed()
            page.locator('#'+key).screenshot(path=str(ROOT / 'tmp/pdfs' / ('verified-'+key+'.png')))
        assert not external, external
        assert not errors, errors
        # Motion mode: a below-the-fold card reveals only after entering view.
        animated = browser.new_page(viewport={'width':1440,'height':900})
        animated.goto((ROOT/'index.html').as_uri()+'?nointro',wait_until='domcontentloaded')
        animated.wait_for_function('introDone')
        assert animated.locator('#gta6 .viz-panel.revealed').count()==0
        animated.locator('#gta6 .kpi').first.scroll_into_view_if_needed()
        animated.wait_for_timeout(500)
        assert animated.locator('#gta6 .viz-panel.revealed').count()>0
        browser.close()
    print('PASS: CSV parity, all six pages, 10 charts, 20 headline KPIs, title filters/sort/cross-filter, region filter and keyboard tooltip, milestone deltas, launch windows, mobile/ultrawide overflow, independent scroll reveals, no external requests or JS errors.')

if __name__ == '__main__':
    (ROOT/'tmp/pdfs').mkdir(parents=True,exist_ok=True)
    main()
