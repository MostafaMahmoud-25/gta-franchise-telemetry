# GTA Sales Analysis: Project Handoff

Paste this file (plus the CSVs and `BUILD_GUIDE.md`) into any assistant that will help with execution.
Prepared 5 Dec 2026. Planning, data sourcing and cleaning were done in a separate Claude conversation.

## 1. Goal
An interactive, multi-page analysis of Grand Theft Auto sales, from GTA 1 through GTA VI (launched 19 Nov 2026), built two ways:
1. **Power BI** report (main portfolio piece), optionally published and embedded.
2. **Web dashboard** in D3 (preferred) hosted on GitHub Pages. A Chart.js and a plain HTML version also exist.

Out of scope: forecasting GTA VI sales, per-title region/console splits for GTA V and VI (no public source exists), anything requiring figures we don't have.

## 2. Ground rules (please follow)
- **Never invent or "fill in" numbers.** If a figure is missing, leave it blank and say so.
- **Keep the "official vs estimate" labels visible** on every chart that uses them. Official = Take-Two filings/calls. Estimate = Alinea Analytics, Sensor Tower, VGChartz.
- Keep the caveats in section 5 on the dashboards (notes or an About page).
- Units are **millions** unless the column or measure name says otherwise. Money is **USD millions** unless stated.
- Don't add up overlapping GTA VI measures (pre-release, weekend, week-one overlap each other).
- Figures are "as of" Dec 2026 and go stale quickly. Next refresh: Take-Two earnings, expected Feb 2027.

## 3. Files
```
gta-powerbi/
  data/                 8 CSVs (star schema, ready to import)
  measures.dax.txt      ~25 DAX measures (UNTESTED, see section 6)
  gta_theme.json        Power BI dark theme (UNTESTED)
  BUILD_GUIDE.md        step-by-step build, 6 pages
gta-dashboard/
  data.js               same data for the web dashboards
  d3/  chartjs/  html/  three versions of the same 5-tab dashboard
```
Earlier flat CSVs (`gta_titles_sales.csv`, `gta_v_cumulative_milestones.csv`, `gta_franchise_milestones.csv`, `gta_launch_metrics.csv`, `gta_sales_vgchartz.csv`, `vgsales_full.csv`) are the source tables the model was built from.

## 4. Data dictionary (`gta-powerbi/data/`)
| Table | Grain | Columns |
|---|---|---|
| dim_title | one row per title/product | title_id, title, short_name, type (Mainline / Spin-off / Remaster / Expansion / Compilation), release_year, sort_order |
| dim_platform | one row per platform | platform, manufacturer (PlayStation / Xbox / PC / Nintendo) |
| dim_region | one row per region | region_code (NA/EU/JP/Other), region, sort_order |
| fact_title_units | title x source_type | title_id, source_type (**Reported** or **VGChartz**), units_m, basis, as_of, source |
| fact_regional_sales | title x platform x region | title_id, platform, region_code, units_m, release_year. **VGChartz estimate, ~2016 and earlier** |
| fact_gtav_milestones | one row per milestone | date, period_label, units_m (cumulative), qualifier (exact / over / nearly / year only), figure_type, source, confidence (high / medium - verify) |
| fact_franchise_milestones | one row per milestone | date, period_label, units_m (series cumulative), qualifier, figure_type, source |
| fact_launch_metrics | one row per metric | metric_key, game (GTA VI / GTA V), metric, value, unit, figure_type, as_of, source, figure_group (Official / Estimate / Third-party data) |

Relationships: dim_title, dim_platform and dim_region each connect one-to-many to fact_regional_sales; dim_title also connects to fact_title_units. Milestone and launch tables are standalone.

## 5. Known gaps and caveats
- **GTA V total is current**: nearly 235M units (Take-Two, 9 Nov 2026). Series: nearly 480M (20 Nov 2026). Both are rounded "nearly" milestones.
- **GTA VI has no official total.** Only official numbers: 32.5M pre-release units and $3.79B day-one retail sales (company estimate of consumer spending, not revenue). Week one (53M units, $4.7B, 75.7% PS5) is an Alinea Analytics estimate; launch weekend estimates are 44.9M (Alinea) and 47.8M to 22 Nov (Sensor Tower). Trackers disagree, so label them.
- **Regional and console data is old.** It's the VGChartz scrape (mostly physical sales, ~2016 and earlier). GTA V sums to ~56M there vs ~235M official, so use it for the shape of early sales only. No source exists for lifetime GTA V or GTA VI splits by region/console, and none is modeled here (kept as-is by decision).
- **Older-title unit figures are approximate** historical reporting (GTA III ~14.5M, Vice City ~17.5M, San Andreas ~27.5M, GTA IV ~25M, Liberty City Stories ~8M, Vice City Stories ~7M). GTA 1, GTA 2 and Chinatown Wars have no official figure and are blank in the Reported column. The Trilogy figure (~19M by 2023) is order-of-magnitude only.
- **Four GTA V milestones** (2018, 2020, 2022, 2024) were read from a chart and are marked `medium - verify`. Verify against Take-Two earnings releases if precision matters.
- Not known whether the "nearly 480M" series figure includes GTA VI's pre-release units.
- Some launch rows are derived (e.g. week-one PS5/Xbox units = 53M x share) and are marked `estimate (derived)`.
- The Double Pack and London 1969 expansion exist only in the VGChartz regional data (they have no Reported figure).

## 6. Open items / not yet verified
- `measures.dax.txt` and `gta_theme.json` were **not tested in Power BI Desktop**. Check each measure returns sensible values (e.g. `GTA V Latest Units (M)` = 235, `Day-one Revenue Multiple (x)` is about 4.6).
- Web dashboards were smoke-tested in a headless DOM, **not viewed in a real browser**. Check layout on desktop and mobile.
- "Publish to web" availability for the Power BI report depends on the user's account and admin settings.
- Possible extras: refresh after Feb 2027 earnings; add Steam concurrent-player and Google Trends data if the user exports them; optional Take-Two 10-K revenue-by-region page (company-wide, not per game).

## 7. Suggested next steps
1. Build Power BI pages 1 and 2 from `BUILD_GUIDE.md`, then validate the measures.
2. Finish the remaining pages and the About / data notes page.
3. Publish the D3 dashboard to GitHub Pages (steps in `gta-dashboard/README.md`); add screenshots and the `.pbix` to the repo.

## 8. Sources
Take-Two Interactive filings (10-K, proxy, 10-Q), earnings calls and press releases (Nov 2026); Alinea Analytics and Sensor Tower via trade press; Guinness World Records (GTA V 2013 launch); NielsenIQ/GfK and Famitsu (boxed charts); Metacritic; Streams Charts; VGChartz via the public Kaggle/GitHub copy; ShaneTheGamer GTA sales statistics page for older-title figures and milestone compilation.
