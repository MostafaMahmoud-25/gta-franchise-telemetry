# GTA Franchise Telemetry

**An interactive Power BI analysis of Grand Theft Auto sales, from GTA (1997) to the GTA VI launch (November 2026).**
Official Take-Two figures are kept separate from tracker estimates throughout.

**[View the live dashboard](https://mostafamahmoud-25.github.io/gta-franchise-telemetry/)** &nbsp;|&nbsp; [PDF export](powerbi/GTA_Sales_Analysis.pdf) &nbsp;|&nbsp; [Power BI file (.pbix)](powerbi/GTA_Sales_Analysis.pbix)

Built by **Mostafa Mahmoud** and **Mark Abdou** with D3.js and Power BI

---

## What's inside
The report has six pages:

| Page | What it shows |
|---|---|
| Overview | Headline KPIs and the franchise unit trajectory |
| Titles | Reported (Take-Two) vs VGChartz units for every release, with a coverage audit |
| Regions & Platforms | Pre-2017 regional and console mix (VGChartz physical estimates) |
| GTA V | Milestone trajectory from 2013 to 2026 and units added between filings |
| GTA VI Launch | Official disclosures vs Alinea Analytics / Sensor Tower launch trackers |
| About & Methodology | Sources, scope boundaries, model architecture and disclaimers |

The website recreates the report with native D3 charts, KPI cards, filters, and a sortable title ledger. It reads bundled copies of the original CSVs and keeps the Power BI report as a reference link. Character artwork cycles while all six local pages prepare; individual cards reveal as you scroll. Use the tabs or arrow keys to jump between sections.

## Data and methodology
- **Official** = Take-Two Interactive filings, earnings calls and press releases.
- **Estimate** = Alinea Analytics and Sensor Tower (GTA VI launch trackers) and VGChartz (historical physical sales, mostly through ~2016).
- Modern Take-Two milestones are rounded ("over" / "nearly"), so totals such as ~235M for GTA V and ~480M for the franchise are approximate.
- GTA VI launch figures (pre-release, weekend, week one) are **overlapping cumulative windows and are never summed**.
- Regional and console data is pre-2017 and physical only, so it understates GTA V's lifetime total. No public per-region or per-console breakdown exists for GTA V or GTA VI lifetime sales.
- Figures are as of **December 2026**. Next refresh: Take-Two earnings, expected February 2027.

## Data model
A star schema: `dim_title`, `dim_platform` and `dim_region` feed `fact_title_units` and `fact_regional_sales`, while the milestone and launch tables stand alone. About 24 DAX measures live in a dedicated measures table. The source tables are in [`data/`](data/).

## Repository structure
```
index.html     website (artwork intro, navigation, native D3 reports)
assets/        native charts, data bundle, D3 vendor files, styles and artwork
powerbi/       Power BI report (.pbix) and PDF export
data/          clean CSV tables used by the model
docs/          project handoff notes
```

## Run locally
Open `index.html` in a browser, or use the VS Code Live Server extension. Add `?nointro` to the URL to skip the cinematic delay while still preparing all charts.

## Updating
1. Edit the CSVs in `data/` (and refresh the PBIX separately if you maintain the original report).
2. Run `python scripts/build_report_data.py` to rebuild the browser data bundle.
3. Run `python tests/test_native_report.py` with Playwright/Chromium installed.
4. Review the website locally and push your changes when ready.

The website no longer needs a Power BI account or network requests to load its data. See [migration notes](docs/d3-migration.md) for visual mapping, retained source inconsistencies, and fidelity limits.

## Disclaimer
Fan-made portfolio project for educational purposes. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto is a trademark of Take-Two Interactive Software, Inc. The loading-screen layout is an original design; its supplied character artwork belongs to its respective rights holders.
