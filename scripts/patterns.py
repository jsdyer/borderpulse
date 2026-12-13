"""Generate the dated, offline Border Pulse collections. Never run on the live poll."""
import argparse
import calendar
import csv
import hashlib
import json
import re
import tempfile
import urllib.request
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'web' / 'patterns'
VOLUME = ('https://open.canada.ca/data/dataset/1b1c2b92-b388-47d9-87d4-01aee8d3c3e4/'
          'resource/22653cdd-d1e2-4c04-9d11-61b5cdd79b4e/download/open-government-traveller-report-daily-en.csv')
BTS = 'https://data.bts.gov/api/views/keg4-3bc2/rows.csv?accessType=DOWNLOAD'
WAITS = 'https://www.cbsa-asfc.gc.ca/data/bwt-taf-{}--{}-en.csv'
START = date(2015, 1, 1)
END = date(2019, 12, 31)
CA_LAST = '2025-10-31'
US_LAST = '2026-09'
CODES = {'No delay': -1, 'Closed': -2, 'Temporarily closed': -2, 'Missed entry': -3, 'Not applicable': -4}
MONTH = {name: f'{i:02}' for i, name in enumerate(calendar.month_abbr)}
ALIASES = {'Douglas (Peace Arch)': 'peace-arch', 'Abbotsford-Huntingdon': 'sumas'}


def fetch(cache, sources, name, url):
    path = cache / name
    if not path.exists():
        with urllib.request.urlopen(url, timeout=180) as response:
            path.write_bytes(response.read())
    sources[name] = dict(url=url, sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    return path


def rows(path, encoding='utf-8-sig'):
    with path.open(encoding=encoding, newline='') as f:
        reader = csv.reader(f)
        next(reader)
        yield from reader


def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')


def ca(cache, out, sources):
    path = fetch(cache, sources, 'vol.csv', VOLUME)
    groups, ports, used = {}, {}, 0
    for stamp, label, region, mode, value in rows(path, 'cp1252'):
        if mode != 'Land' or stamp > CA_LAST:
            continue
        code, name = label.split(' - ', 1)
        if not code.isdigit() or not ('2018-01-01' <= stamp <= CA_LAST):
            raise ValueError(label)
        ports[code] = [name, region]
        group = groups.setdefault(code, {})
        month = stamp[:7]
        if month not in group:
            group[month] = [None]*calendar.monthrange(int(stamp[:4]),int(month[5:]))[1]
        i = int(stamp[8:])-1
        if group[month][i] is not None:
            raise ValueError('Duplicate port and day')
        group[month][i] = -1 if value == '*' else int(value)
        used += 1
    if len(groups) < 200 or used < 370000:
        raise ValueError('Incomplete Canadian land volume file')
    for code, months in groups.items():
        dump(out / ('ca-'+code+'.json'), months)
    print('Canada', len(ports), used, flush=True)
    return ports


def us(cache, out, sources):
    groups, ports, used = {}, {}, 0
    path = fetch(cache, sources, 'bts.csv', BTS)
    for name, state, code, border, stamp, measure, value, *_ in rows(path):
        if border != 'US-Canada Border':
            continue
        month = stamp[-4:]+'-'+MONTH[stamp[:3]]
        if month > US_LAST:
            continue
        if not code.isdigit() or month < '1996-01':
            raise ValueError(code)
        ports[code] = [name, state]
        years = groups.setdefault(code, {}).setdefault(measure, {})
        months = years.setdefault(month[:4],[None]*12)
        i = int(month[5:])-1
        if months[i] is not None:
            raise ValueError('Duplicate port and month')
        months[i] = int(value) if value else None
        used += 1
    if len(groups) < 85 or used < 200000:
        raise ValueError('Incomplete U.S. inbound reports')
    for code, measures in groups.items():
        dump(out / ('us-'+code+'.json'), measures)
    print('United States', len(ports), used, flush=True)
    return ports


def minutes(s):
    if s in CODES:
        return CODES[s]
    n = int(s)
    if n < 0:
        raise ValueError(s)
    return n


def waits(cache, out, sources):
    ports = {}
    dates = {(START+timedelta(days=i)).isoformat(): i for i in range((END-START).days+1)}
    series = {}
    used = 0
    by_name = {}
    for year in range(START.year, END.year+1):
        for quarter in range(1,5):
            first = date(year, quarter*3-2, 1)
            last = date(year, quarter*3, calendar.monthrange(year,quarter*3)[1])
            name = f'{year}Q{quarter}.csv'
            path = fetch(cache, sources, name, WAITS.format(first,last))
            for place, location, stamp, commercial, traveller in rows(path):
                day = dates.get(stamp[:10])
                if day is None:
                    continue
                if place not in by_name:
                    code = ALIASES.get(place,re.sub('[^a-z0-9]+','-',place.lower()).strip('-'))
                    if code in ports:
                        raise ValueError(place)
                    ports[code] = [place, location]
                    by_name[place] = series[code] = [None]*(24*len(dates))
                raw = by_name[place]
                i = day*24+int(stamp[11:13])
                # Keep the last report of the civil hour. Standard time follows
                # daylight time in the autumn repeated hour.
                rank = int(stamp[14:16]) + (60 if stamp.endswith('ST') else 0)
                prev = raw[i]
                if prev is not None and prev[0] > rank:
                    continue
                a,b = minutes(traveller),minutes(commercial)
                if prev is not None and prev[0] == rank:
                    if a != prev[1]:
                        a = -5
                    if b != prev[2]:
                        b = -5
                raw[i] = (rank,a,b)
                used += prev is None
            print(name, used, flush=True)
    if len(ports) < 26 or used < 1000000:
        raise ValueError('Incomplete wait data')
    for code, raw in series.items():
        dump(out / ('hours-'+code+'.json'), [[r[index] if r else None for r in raw] for index in [1,2]])
    print('Wait reports', ports, used,flush=True)
    return ports


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    sources = {}
    with tempfile.TemporaryDirectory(dir=args.cache) as tmp:
        stage = Path(tmp)
        groups = {'ca': ca(args.cache,stage,sources), 'us': us(args.cache,stage,sources),
                  'hours': waits(args.cache,stage,sources)}
        dump(stage / 'ports.json',dict(**groups,first=START.isoformat(),last=END.isoformat(),
                                        caLast=CA_LAST,usLast=US_LAST))
        dump(stage / 'sources.json', sources)
        OUT.mkdir(exist_ok=True)
        for f in stage.iterdir():
            (OUT/f.name).write_bytes(f.read_bytes())


if __name__ == '__main__':
    main()
