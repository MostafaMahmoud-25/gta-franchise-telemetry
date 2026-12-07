# Native D3 report migration

The six website sections now render local SVG charts and HTML cards/tables instead of Power BI iframes. The original PBIX, PDF, and CSVs remain unchanged; Open report still links to the published reference.

## Source parity

`assets/report-data.js` contains every row of all eight source CSVs, the PBIX visual definitions, and the embedded label measures. Rebuild it with `python scripts/build_report_data.py` after changing CSVs or the PBIX. No external data/API requests are needed at runtime, and opening index.html directly still works.

`assets/charts.js` translates the report measures to JavaScript. It preserves nulls, official/estimate classification, chronological checkpoint differences, rounded KPI labels, and the five overlapping launch windows without summing them. D3 7.9.0 is vendored with its ISC license under assets/vendor.

## Visual mapping

| Page | Native equivalents |
| --- | --- |
| Overview | Five KPI cards; categorical smoothed area chart with 400–500 range; original scope/provenance paragraphs |
| Titles | Release-type filter; selected-title card; two-series horizontal bars; sortable 14-title coverage ledger |
| Regions & Platforms | Original tracked-title slicer; three KPI cards; region pie; platform bars; 100% regional title mix |
| GTA V | Four KPI cards; categorical milestone line; nine chronological incremental bars |
| GTA VI Launch | Eight KPI cards; five cumulative-window columns; console donut; grouped generation comparison |
| About & Methodology | Four colored panels transcribed from the supplied screenshot (the PDF cannot export this custom visual) |

## Deliberately retained source inconsistencies

- The VGChartz title-unit KPI is 157.27M (157.3M displayed). Raw regional rows sum to 161.62M because that table also includes London 1969 and the Double Pack. These measures were already distinct in the original report.
- The original regional captions say 10 releases and >85% NA/EU; the regional table has 12 releases and NA/EU account for about 79.56%. Captions are retained for fidelity.
- The supplied methodology screenshot attributes digital pre-orders to Alinea; the launch CSV attributes the same metric to Sensor Tower. The screenshot text is preserved, while chart tooltips keep the CSV source.
- Methodology panel 3 describes the original Power BI model; its table aliases differ from repository CSV filenames. It remains a description of the original report.

## Fidelity limits

This is a native reconstruction, not a pixel-identical Power BI rendering engine. Cards and charts reflow on smaller screens; charts can scroll horizontally to preserve readable labels. Native filters, click/keyboard selections and tooltips replace Power BI visual interactions; Power BI drill menus and arbitrary Ctrl-multiselection are not reproduced.

The PBIX references a calculated `Generational_Leap.PlotValue` table whose formula is not in its embedded scripts. Its visual scaling is reconstructed from the PDF: revenue in billions, units in tens of millions, with original raw-unit labels and no shared numeric axis. Thus the original data labels are exact, while this custom plot transform is inferred.

The data has been carried over as provided; this migration does not independently verify the underlying sales claims.

## Verification

Install Playwright and its Chromium browser, then run `python tests/test_native_report.py`. Checks compare every CSV row, headline values, regional totals, missing-value/coverage behavior, title sorting/filtering, keyboard tooltips, milestone deltas, launch windows, responsive overflow and scroll reveals. Reference/native screenshots are stored under ignored tmp/pdfs.
