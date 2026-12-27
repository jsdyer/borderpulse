"""Build dated comparisons from retained observations, never from the latest wait."""
from datetime import date
from replays import publish_replays
from html import escape
import json
from statistics import median
from urllib.parse import urlencode
import xml.etree.ElementTree as ET

BASE = "https://coolcode.ca/borderpulse/"
FEED = "https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv"
EXAMPLES = [
    ("peace-arch", "2026-11-26", "2026-11-27"),
    ("rainbow-bridge", "2026-11-28", "2026-11-29"),
]


def interval(low, high):
    return (f"{low:g}" if low == high else f"{low:g}–{high:g}") + " min"


def summarize(rows):
    usable = [r for r in rows if all(isinstance(r.get(k), (int, float)) for k in ("lower", "upper"))]
    if not usable:
        raise ValueError("Review the dated example. No usable waits remain.")
    def measure(fn):
        return interval(*(fn(r[k] for r in usable) for k in ("lower", "upper")))
    return measure(median), measure(max), len(usable)


def publish_days(stage):
    observations = json.loads((stage / "data/observations.json").read_text())
    publish_replays(stage, observations)
    namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"
    ET.register_namespace("", namespace)
    sitemap = ET.parse(stage / "sitemap.xml")
    directory = stage / "days"
    directory.mkdir()

    def save(slug, title, description, body):
        prefix = "../../" if slug else "../"
        path = directory / slug
        path.mkdir(exist_ok=True)
        url = BASE + "days/" + slug
        html = f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} · Border Pulse</title><meta name="description" content="{escape(description)}">
<meta property="og:type" content="article"><meta property="og:title" content="{escape(title)} · Border Pulse">
<meta property="og:description" content="{escape(description)}"><meta property="og:url" content="{url}">
<script type="module" src="{prefix}day-chart.mjs"></script>
<link rel="canonical" href="{url}"><link rel="stylesheet" href="{prefix}style.css">
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body><header><a href="/">CoolCode</a><a href="{prefix}">Border Pulse</a><a href="{prefix}offices/">Office hours</a></header>
<main><section><p class="eyebrow">ENTERING CANADA · SAVED REPORTS</p><h1>{escape(title)}</h1>
<p class="intro">{escape(description)}</p>{body}</section></main></body></html>'''
        (path / "index.html").write_text(html, encoding="utf-8")
        entry = ET.SubElement(sitemap.getroot(), f"{{{namespace}}}url")
        ET.SubElement(entry, f"{{{namespace}}}loc").text = url

    cards, links = [], []
    for crossing, first, second in EXAMPLES:
        slug = f"{crossing}-{first}/"
        query = escape(urlencode(dict(crossing=crossing, day=first, compare=second)))
        tables, highs, groups = [], [], []
        for day in (first, second):
            rows = sorted((r for r in observations if r["crossing"] == crossing and r["local_time"].startswith(day+" ")), key=lambda r:r["local_time"])
            groups.append(dict(day=day,rows=[{key:r.get(key) for key in ("local_time","reported_zone","wait","lower","upper")} for r in rows]))
            middle, high, count = summarize(rows)
            name = rows[0]["crossing_name"]
            highs.append(high)
            cells = "".join(f'<tr><td>{escape(r["local_time"][11:])} {escape(r.get("reported_zone",""))}</td><td>{escape(r["wait"])}</td><td>{escape(r.get("raw",""))}</td></tr>' for r in rows)
            tables.append(f'''<article class="day-card"><h2>{day}</h2>
<p>Median <strong>{middle}</strong> · Highest <strong>{high}</strong></p>
<p>{count} of {len(rows)} saved traveller reports had usable waits.</p>
<details><summary>Read the reports in local time</summary><table><thead><tr><th>Time</th><th>Wait</th><th>Source wording</th></tr></thead><tbody>{cells}</tbody></table></details></article>''')
        title = f"{name} border waits on {first} and {second}"
        desc = f"The highest saved traveller wait was {highs[0]} on the first day and {highs[1]} on the second."
        body = f'''<p><a href="../../?{query}#quick">Change the dates or crossing</a> · <a href="../../?crossing={crossing}#quick">Latest report</a></p>
<wait-chart data-name="{escape(name)}" data-groups="{escape(json.dumps(groups,separators=(',',':')))}"></wait-chart>
<div class="day-grid">{"".join(tables)}</div><h2>How to check the comparison</h2>
<p>These are Canada-bound estimates from the Canada Border Services Agency (CBSA). Local dates, times and zone labels follow the source, even when a seasonal abbreviation looks unusual. A saved report describes one moment. Gaps, revisions and approach-road queues can affect what travellers experienced.</p>
<p>Use the <a href="../../data/observations.json">saved observations</a> with crossing <code>{crossing}</code> and the two local dates above. Count each distinct report time once. Exclude closed, missing and conflicting waits. For each day, take the median and maximum of the lower values and repeat for the upper values. “No delay” spans 0–5 minutes, so the result can be a range.</p>
<p><a href="{FEED}">Rolling CBSA feed</a> · <a href="../">More dated comparisons</a> · <a href="https://github.com/jsdyer/borderpulse">Source and methods</a></p>'''
        save(slug,title,desc,body)
        links.append(f'<li><a href="./{slug}">{escape(title)}</a><p>{escape(desc)}</p></li>')
        dates = " and ".join(date.fromisoformat(d).strftime("%b %d, %Y") for d in (first,second))
        cards.append(f'<a href="./?{query}#quick"><strong>{escape(name)} · {dates}</strong>{escape(desc)}</a>')
    save("", "Compare Canada-bound border waits by day", "See how reported traveller waits changed at one crossing on two local dates.", '<ul>'+"".join(links)+'</ul><a href="../">Choose another crossing or date</a>')
    home = stage / "index.html"
    home.write_text(home.read_text(encoding="utf-8").replace("<!-- DAY_LINKS -->","".join(cards)), encoding="utf-8")
    sitemap.write(stage / "sitemap.xml",encoding="utf-8",xml_declaration=True)
