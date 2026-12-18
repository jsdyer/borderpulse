"""Build searchable, source-linked CBSA office and service-hours pages."""
from html import escape
import json
from pathlib import Path
import xml.etree.ElementTree as ET

BASE = "https://coolcode.ca/borderpulse/"


def render_page(title, url, body, prefix):
    return f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} · Border Pulse</title><meta name="description" content="{escape(title, quote=True)} in the CBSA office directory."><link rel="canonical" href="{url}"><link rel="stylesheet" href="{prefix}style.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head><body data-tool-id="borderpulse"><header><a href="https://coolcode.ca/">CoolCode.ca</a><nav><a href="{prefix}">Border Pulse</a><a href="{prefix}offices/">Office directory</a></nav></header><main><section><h1>{escape(title)}</h1>{body}<p>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></p></section></main></body></html>'''


def build_offices(root, stage):
    path = Path(root) / "data/offices.json"
    if not path.exists():
        return
    data = json.loads(path.read_text(encoding="utf-8"))
    directory = Path(stage) / "offices"
    directory.mkdir(exist_ok=True)
    credit = f"""<p>Canada Border Services Agency · <a href="{escape(data['catalogue'])}">Office directory</a> · <a href="{escape(data['url'])}">Source JSON</a> · <a href="{escape(data['dictionary'])}">Service dictionary (XLSX)</a>. Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a>.</p>"""
    routes = []
    links = []
    for office in sorted(data["offices"], key=lambda x: (x["name"], x["number"])):
        number = office["number"]
        if not number.isascii() or not number.isdigit():
            raise ValueError("Invalid CBSA office number")
        name = office["name"]
        folder = directory / number
        folder.mkdir()
        service_sections = []
        for schedule in office["schedules"]:
            times = ''.join(f'<li>{escape(value)}</li>' for value in schedule['hours'] if value)
            service_sections.append(f'<h2>{escape(schedule["service"] or "Hours")}</h2><p>{escape(schedule["description"])}</p><ul>{times}</ul>')
        services = ', '.join(office['services']) or 'Not supplied'
        official = f'https://www.cbsa-asfc.gc.ca/do-rb/offices-bureaux/{number}-eng.html'
        body = f'''<p>{escape(', '.join(filter(None, [office['address'], office['city'], office['province']])))}</p><p>CBSA office {number} · directory retrieved {escape(data['retrieved'])}.</p><p>Hours below describe separate services. Confirm schedules and holiday exceptions with CBSA before travelling.</p>{''.join(service_sections) or '<p>No operating hours supplied in this snapshot.</p>'}<h2>Listed services</h2><p>{escape(services)}</p><p><a href="{official}">Current CBSA office record</a> · <a href="../">Search all offices</a> · <a href="../../">Compare reported border waits</a></p>'''
        url = f'{BASE}offices/{number}/'
        (folder / 'index.html').write_text(render_page(name + ' hours and services', url, body + credit, '../../'), encoding='utf-8')
        routes.append(url)
        links.append(f'<li><a href="./{number}/">{escape(name)}</a> · {escape(office["province"])}</li>')
    index_body = f'''<p>Search the CBSA directory for traveller, NEXUS, commercial and other services. The directory includes airports and inland offices as well as border crossings.</p><p>Snapshot retrieved {escape(data['retrieved'])}. Confirm current hours with CBSA.</p><label for="office-query">Office, city or service <input id="office-query" type="search" value="Fort Erie"></label><p id="office-status" role="status">Loading the directory…</p><ul id="office-results"></ul><h2>Browse all offices</h2><ul>{''.join(links)}</ul>{credit}<script type="module" src="../offices.mjs"></script>'''
    (directory / 'index.html').write_text(render_page('Canadian border office hours and services', BASE + 'offices/', index_body, '../'), encoding='utf-8')
    sitemap = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for url in [BASE, BASE + 'offices/'] + routes:
        ET.SubElement(ET.SubElement(sitemap, 'url'), 'loc').text = url
    ET.ElementTree(sitemap).write(Path(stage) / 'sitemap.xml', encoding='utf-8', xml_declaration=True)
