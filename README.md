# GTA Franchise Telemetry

**An interactive Power BI analysis of Grand Theft Auto sales, from GTA (1997) to the GTA VI launch (November 2026).**
Official Take-Two figures are kept separate from tracker estimates throughout.

**[View the live dashboard](https://mostafamahmoud-25.github.io/gta-franchise-telemetry/)** &nbsp;|&nbsp; [PDF export](powerbi/GTA_Sales_Analysis.pdf) &nbsp;|&nbsp; [Power BI file (.pbix)](powerbi/GTA_Sales_Analysis.pbix)

Built by **Mostafa Mahmoud**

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

The website wraps the published Power BI report with a boot intro, a live animated background and animated page transitions. Use the tabs or the left and right arrow keys to move between pages.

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
index.html     website (intro, animated background, report embed)
assets/        style.css and main.js (report link and page IDs are at the top of main.js)
powerbi/       Power BI report (.pbix) and PDF export
data/          clean CSV tables used by the model
docs/          project handoff notes
```

## Run locally
Open `index.html` in a browser, or use the VS Code Live Server extension. Add `?nointro` to the URL to skip the intro.

## Updating
1. Update the CSVs in `data/`, refresh the `.pbix` in Power BI Desktop and republish.
2. If you create a new "Publish to web" link, replace `reportUrl` at the top of `assets/main.js`.
3. Commit and push. GitHub Pages redeploys automatically.

> The embedded report relies on a Power BI "Publish to web" link. If the account behind it is closed or the link is removed, the embed will stop working. The `.pbix` and PDF in this repository keep the project usable.

## Disclaimer
Fan-made portfolio project for educational purposes. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto is a trademark of Take-Two Interactive Software, Inc. The intro is an original design and does not use any official logos.
