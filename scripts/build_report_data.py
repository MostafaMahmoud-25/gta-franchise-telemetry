"""Rebuild the browser bundle without changing any source CSV values.
Run: python scripts/build_report_data.py
Only Python's standard library is required.
"""
from pathlib import Path
import csv
import json
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PAGE_IDS = ["8fb2eef743f3ece900ce", "56331b8f4aebc943a5fb", "a494188fc51984e44fba", "574087f55adc835b9f45", "9c498704da594c29f3d2", "d3c7459ae203f5ce9410"]

def simplify(value):
    if isinstance(value, dict):
        if "Literal" in value:
            return value["Literal"]["Value"].strip("'")
        return {key: simplify(item) for key, item in value.items()}
    if isinstance(value, list):
        return [simplify(item) for item in value]
    return value

def build():
    pages, notes = [], {}
    with zipfile.ZipFile(ROOT / "powerbi/GTA_Sales_Analysis.pbix") as report:
        for page_id in PAGE_IDS:
            page = json.loads(report.read(f"Report/definition/pages/{page_id}/page.json"))
            visuals = []
            for name in report.namelist():
                if f"/pages/{page_id}/visuals/" not in name or not name.endswith("visual.json"):
                    continue
                container = json.loads(report.read(name))
                visual = container["visual"]
                objects = simplify(visual.get("visualContainerObjects", {}))
                def text(key):
                    return objects.get(key, [{}])[0].get("properties", {}).get("text", {}).get("expr", "")
                paragraphs = visual.get("objects", {}).get("general", [{}])[0].get("properties", {}).get("paragraphs", [])
                visuals.append({"id": container["name"], "type": visual["visualType"], "position": container["position"], "title": text("title"), "subtitle": text("subTitle"), "paragraphs": paragraphs, "query": visual.get("query", {}), "objects": simplify(visual.get("objects", {})), "filters": container.get("filterConfig", {})})
            page["visuals"] = visuals
            pages.append(page)
        for name in report.namelist():
            if name.endswith(".tmdl"):
                tmdl = report.read(name).decode("utf-16")
                notes.update(re.findall(r"measure '([^']+)' = \"([^\"\n]*)\"", tmdl))
    tables = {}
    for path in sorted((ROOT / "data").glob("*.csv")):
        with path.open(encoding="utf-8-sig", newline="") as stream:
            tables[path.stem] = list(csv.DictReader(stream))
    payload = {"tables": tables, "pages": pages, "notes": notes}
    target = ROOT / "assets/report-data.js"
    target.write_text("// Generated from data/*.csv and the PBIX visual definitions. See scripts/build_report_data.py.\nwindow.REPORT_DATA = " + json.dumps(payload, ensure_ascii=True, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"Built {len(tables)} source tables and {len(pages)} pages.")

if __name__ == "__main__":
    build()
