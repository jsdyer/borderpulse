"""Build the distinct pre-2015 and Q1 2020 hours and 2019–25 monthly standards editions offline after download."""
import argparse
import calendar
import csv
from datetime import date, timedelta
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import tempfile

from patterns import OUT, fetch, dump

FILES = {
    '2010-2014.csv': ('2010-03-31', '2014-04-04', 992993),
    '2014Q2.csv': ('2014-04-05', '2014-06-30', 64596),
    '2014Q3.csv': ('2014-07-01', '2014-09-30', 181098),
    '2014Q4.csv': ('2014-10-01', '2014-12-31', 182798),
}
EXTRA = {'Clair':'clair', 'Grand Falls':'grand-falls', 'ST-Léonard':'st-leonard'}
ALIASES = {'Thousand Island Bridge':'thousand-islands-bridge',
           'Detroit and Canada Tunnel':'windsor-and-detroit-tunnel',
           'St.Stephen 3rd Bridge':'st-stephen-3rd-bridge'}
STATUS = {'no delay':-1, 'closed':-2, 'temporarily closed':-2, 'missed entry':-3, 'not applicable':-4}
START = date(2010,3,31)
END = date(2014,12,31)
HEADER = ['CBSA Office','Location','Updated','Commercial Flow','Travellers Flow']
MONTHLY = ['Port of Entry','Month','Fiscal Year','Percentage Met Service Standard']
STAMP = re.compile(r'(\d{4}-\d\d-\d\d) ([01]\d|2[0-3]):([0-5]\d) ([AEPMC][SD]T)')
MONTHS = [f'{year}-{month:02}' for year in range(2019,2026) for month in range(1,13)
          if '2019-04'<=f'{year}-{month:02}'<='2025-10']


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def read_csv(path, fields, encoding='utf-8-sig'):
    with path.open(encoding=encoding,newline='') as f:
        reader = csv.reader(f,strict=True)
        if next(reader, None) != fields:
            raise ValueError(f'Unexpected columns in {path.name}')
        for row in reader:
            if len(row)!=len(fields):
                raise ValueError(f'Malformed {path.name} row {reader.line_num}')
            yield row


@lru_cache(maxsize=1024)
def delay(raw):
    if raw.lower() in STATUS:
        return STATUS[raw.lower()]
    number = re.fullmatch(r'([0-9]{1,4})(?: minutes?)?',raw)
    if not number or int(number[1])>1440:
        raise ValueError('Unexpected wait value')
    return int(number[1])


def choose(prev, rank, traveller, commercial):
    """Keep latest stamp. A tie with conflicting values excludes only that lane."""
    if prev is None or prev[0]<rank:
        return (rank,traveller,commercial)
    if prev[0]>rank:
        return prev
    return (rank, traveller if traveller==prev[1] else -5, commercial if commercial==prev[2] else -5)


def early(cache, out, ports):
    keys = {name:code for code,(name,_) in ports.items()} | ALIASES | EXTRA
    n = ((END-START).days+1)*24
    rows = {code:[None]*n for code in set(keys.values())}
    days = {(START+timedelta(days=i)).isoformat():i for i in range(n//24)}
    by_port = {}
    for filename, (first,last,expected_rows) in FILES.items():
        count = 0
        names = {}
        for name, city, stamp, commercial, traveller in read_csv(cache/filename, HEADER,
                                           'cp1252' if filename=='2014Q3.csv' else 'utf-8-sig'):
            match = STAMP.fullmatch(stamp)
            if not match or not first<=match[1]<=last or name not in keys:
                raise ValueError('Unexpected crossing or period in ' + filename)
            code = keys[name]
            if names.setdefault(code,(name,city)) != (name,city):
                raise ValueError('Conflicting label within ' + filename)
            info = by_port.setdefault(code,dict(first=last,last=first,sources={}))
            info['first'] = min(info['first'],match[1])
            info['last'] = max(info['last'],match[1])
            info['sources'][filename] = names[code]
            i = days[match[1]]*24+int(match[2])
            rank = int(match[3]) + (60 if match[4].endswith('ST') else 0)
            bucket = rows[code]
            bucket[i] = choose(bucket[i],rank,delay(traveller),delay(commercial))
            count += 1
        if count!=expected_rows or set(names)!=set(ports) | (set(EXTRA.values()) if filename=='2014Q3.csv' else set()):
            raise ValueError('Incomplete hourly source ' + filename)
    for code, raw in rows.items():
        record = by_port[code]
        record['hours'] = sum(r is not None for r in raw)
        record['conflicts'] = [sum(1 for r in raw if r and r[lane]==-5) for lane in (1,2)]
        start = days[record['first']]*24
        stop = (days[record['last']]+1)*24
        path = out / ('early-'+code+'.json')
        dump(path, [[r[lane] if r else None for r in raw[start:stop]] for lane in (1,2)])
        record['sha256'] = digest(path)
    dump(out/'early.json',dict(first=START.isoformat(),last=END.isoformat(),ports=by_port))
    print('Earlier crossing-hours',sum(r['hours'] for r in by_port.values()),len(by_port),'ports')


Q1_FILE = '2020Q1-fr.csv'
FR_FIELDS = ['Nom du bureau','Emplacement','Mise à jour','Débit / Expéditions commerciales','Débit / Voyageurs']
FR_STATUS = {'Aucun délai':-1,'Fermé':-2,'Temporairement fermé':-2,
             'Entrée manquante':-3,"Ne s'applique pas":-4}
FR_NAMES = {
    'Chemin Woodstock':'woodstock-road','Pont Blue Water':'blue-water-bridge',
    'Pont de Fort Frances':'fort-frances-bridge','Pont des Mille-Îles':'thousand-islands-bridge',
    'Pont Peace':'peace-bridge','Pont Queenston-Lewiston':'queenston-lewiston-bridge',
    'Pont Rainbow':'rainbow-bridge','St. Stephen - 3e pont':'st-stephen-3rd-bridge',
    'Tunnel de Windsor/Detroit':'windsor-and-detroit-tunnel'
}
FR_STAMP = re.compile(r'(\d{4}-\d\d-\d\d) ([AEPMC][SD]T) ([01]\d|2[0-3]):00 \2')


def french_delay(value):
    if value in FR_STATUS:
        return FR_STATUS[value]
    if not re.fullmatch('[0-9]{1,4}',value):
        raise ValueError('Unknown French CBSA status')
    return delay(value)


def french_quarter(cache,out,ports):
    keys = {name:code for code,(name,_) in ports.items()} | FR_NAMES
    start = date(2020,1,1)
    end = date(2020,3,31)
    size = 24*((end-start).days+1)
    slots = {code:[None]*size for code in ports}
    info = {}
    before = after = inside = 0
    for name, city, stamp, commercial, traveller in read_csv(cache/Q1_FILE,FR_FIELDS,'cp1252'):
        match = FR_STAMP.fullmatch(stamp)
        if not match or name not in keys:
            raise ValueError('Check French Q1 office or repeated zone')
        day = date.fromisoformat(match[1])
        code = keys[name]
        label = info.setdefault(code,dict(name=name,city=city))
        if (label['name'],label['city'])!=(name,city):
            raise ValueError('Conflicting office label')
        t,c = french_delay(traveller),french_delay(commercial)
        if day==start-timedelta(days=1):
            before+=1
        elif day==end+timedelta(days=1):
            after+=1
        elif start<=day<=end:
            i = (day-start).days*24+int(match[3])
            slots[code][i] = choose(slots[code][i],0,t,c)
            inside+=1
        else:
            raise ValueError('Unexpected French Q1 date')
    if (before,inside,after,len(info))!=(33,80379,27,26) or info.keys()!=ports.keys():
        raise ValueError('Incomplete French Q1 source')
    for code,rows in slots.items():
        target = out/('q1-'+code+'.json')
        dump(target,[[r[lane] if r else None for r in rows] for lane in (1,2)])
        info[code].update(hours=sum(r is not None for r in rows),
                          conflicts=[sum(bool(r and r[lane]==-5) for r in rows) for lane in (1,2)],
                          sha256=digest(target))
    dump(out/'q1.json',dict(first=start.isoformat(),last=end.isoformat(),file=Q1_FILE,
         before=before,inside=inside,after=after,ports=info))


def monthly(records):
    results = {}
    for port, month, fy, amount in records:
        if not port.strip() or month not in calendar.month_name[1:] or not re.fullmatch(r'20\d\d-\d\d',fy):
            raise ValueError('Invalid CBSA month or port')
        year = int(fy[:4])
        if fy[5:]!=str((year+1)%100).zfill(2) or not re.fullmatch(r'[0-9]{1,3}\.\d\d%',amount):
            raise ValueError('Unexpected fiscal year or percentage')
        m = list(calendar.month_name).index(month)
        key = f'{year+(m<4)}-{m:02}'
        hundredths = int(amount[:-1].replace('.',''))
        by_month = results.setdefault(port, {})
        if not 0<=hundredths<=10000 or key not in MONTHS or key in by_month:
            raise ValueError('Duplicate, invalid or out-of-window monthly value')
        by_month[key] = hundredths
    if len(results)!=26 or len(set(k.strip() for k in results))!=26 or any(set(row)!=set(MONTHS) for row in results.values()):
        raise ValueError('Incomplete monthly standards table')
    return dict(months=MONTHS,ports=[dict(name=name,values=[values[m] for m in MONTHS])
                for name,values in sorted(results.items())])


def verify(folder):
    for item in PINNED:
        if digest(folder/item) != PINNED[item]:
            raise ValueError('Unreviewed CBSA release or changed history index')
    for prefix in ('early','q1'):
        index = json.loads((folder/(prefix+'.json')).read_text(encoding='utf-8'))
        for code, info in index['ports'].items():
            if digest(folder/(prefix+'-'+code+'.json')) != info['sha256']:
                raise ValueError('Changed CBSA crossing history for ' + code)


PINNED = {
    "standards.json": "7e8cf8ca85a7ea3d20515914f32b6e5dbf3f37f97013dde361c9658645d60749",
    "early.json": "a9fee391b635691b8b3c19e18af7a17c599b86b9e60e94b67e9163a28ba5d23a",
    "wait-sources.json": "739684c8e882b2c1ca7ee17720260f18b9cf006eae07f178a8e9d3e9a0924182",
    "q1.json": "c23715d7da870fc05113c7667d6bf4d7a86f196f2d729274b552e77181f6fc13"
}

def generate(cache):
    cache.mkdir(parents=True, exist_ok=True)
    sources = json.loads((OUT/'wait-sources.json').read_text(encoding='utf-8'))['files']
    for filename in (*FILES,Q1_FILE,'standards.csv','standards.txt','hourly.odt','hourly.txt'):
        source = sources[filename]
        path = fetch(cache,{},filename,source['url'])
        if digest(path)!=source['sha256']:
            raise ValueError('Review changed source before updating ' + filename)
    ports = json.loads((OUT/'ports.json').read_text(encoding='utf-8'))['hours']
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        out = Path(tmp)
        early(cache,out,ports)
        french_quarter(cache,out,ports)
        dump(out/'standards.json',monthly(read_csv(cache/'standards.csv',MONTHLY)))
        (out/'wait-sources.json').write_bytes((OUT/'wait-sources.json').read_bytes())
        print({p:digest(out/p) for p in PINNED})
        verify(out)
        for item in out.glob('*.json'):
            (OUT/item.name).write_bytes(item.read_bytes())


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache',type=Path)
    generate(parser.parse_args().cache)
