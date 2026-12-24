"""Archive Statistics Canada unadjusted Canadian-resident return trips by entry region."""
from pathlib import Path
import csv
import datetime as dt
import hashlib
import io
import json
import os
import re
import subprocess
import tempfile
import zipfile

ROOT=Path(__file__).resolve().parents[1]
CFG=json.loads((ROOT/'trips.json').read_text())
OUT=ROOT/'web'/'trips'
LABEL='Canadian residents returning from the United States of America'
MODES={'':'All modes',', air':'Air',', land':'Land',', land, automobile':'Automobile',', water':'Water'}
TYPES=['Travellers','Excursionists (same-day)','Tourists (overnight)']

def check(valid,msg):
    if not valid:
        raise ValueError(msg)

def encoded(obj):
    return (json.dumps(obj,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n').encode()

def digest(data):
    return hashlib.sha256(data).hexdigest()

def number(s):
    y,m=map(int,s.split('-'))
    check(1<=m<=12,'bad reference month')
    return y*12+m-1

def selected(stream,regions):
    # Uncompressed cube is over 8 GB. Reject local border offices before CSV parsing.
    prefix=('"'+LABEL).encode()
    geo={('"'+n+'"').encode() for n in regions}
    for line in stream:
        if prefix in line and line.split(b',',2)[1] in geo:
            yield line.decode('utf8')

def parse(rows,first,end,config):
    length=number(end)-number(first)+1
    data={}
    seen=set()
    flags={}
    for row in rows:
        check(len(row)==16 and row[3].startswith(LABEL),'table dimensions changed')
        mode=MODES.get(row[3][len(LABEL):])
        if not mode:continue
        check(row[5]=='Travellers' and row[7]=='units' and row[-1]=='0' and row[4] in TYPES,'unit or type changed')
        key='|'.join([row[1],mode,row[4]])
        i=number(row[0])-number(first)
        check(0<=i<length and (key,i) not in seen,'duplicate or misdated value')
        seen.add((key,i))
        if key not in data:data[key]=[None]*length
        if row[12]:flags.setdefault(key,{})[str(i)]=row[12]
        if row[11]:
            check(row[11].isdigit(),'unexpected trip count')
            data[key][i]=int(row[11])
        else:
            check(row[12] in ('..','...','x','F'),'missing count without a flag')
    return dict(first=first,asof=end,regions=config['geographies'],modes=list(MODES.values()),types=TYPES,
        values=data,flags=flags,source=config['source'],baselines=config['baselines'])

def validate(d):
    values=d['values']
    national=values['Canada|All modes|Travellers']
    check(d['first']=='1972-01' and len(national)>=658 and all(v is not None for v in national),'national series incomplete')
    check(len(values)>=180 and all(name+'|All modes|Travellers' in values for name in d['regions']),'incomplete province data')
    check(len(set(d['baselines']))==len(d['baselines']) and all(1972<=y<=int(d['asof'][:4]) for y in d['baselines']),'invalid reference years')
    check(all(len(v)==len(national) for v in values.values()),'uneven histories')
    for mode in d['modes']:
        for kind in d['types']:
            check(values['Canada|'+mode+'|'+kind][-1] is not None,'recent national breakdown missing')

def cube(path):
    with zipfile.ZipFile(path) as z:
        meta=next(csv.reader(z.read('24100053_MetaData.csv').decode('utf-8-sig').splitlines()[1:2]))
        check(meta[1]=='24100053' and meta[6]=='Monthly','incorrect table')
        with z.open('24100053.csv') as f:
            header=next(csv.reader([f.readline().decode('utf-8-sig')]))
            check(header[3:5]==['Traveller characteristics','Traveller type'] and header[11:13]==['VALUE','STATUS'],'source columns changed')
            result=parse(csv.reader(selected(f,CFG['geographies'])),meta[7][:7],meta[8][:7],CFG)
    return result

def replace(path,data):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
        f.write(data)
    os.replace(f.name,path)

def publish(d,source_sha,folder=OUT):
    validate(d)
    (folder/'archive').mkdir(parents=True,exist_ok=True)
    path=folder/'status.json'
    log=json.loads(path.read_bytes())['editions'] if path.exists() else []
    for entry in log:
        check(digest((folder/entry['file']).read_bytes())==entry['sha256'],'archive checksum mismatch')
    if log:
        old=json.loads((folder/log[-1]['file']).read_bytes())
        check(old['asof']<=d['asof'] and set(old['values'])<=set(d['values']),'series or period regressed')
        count=lambda obj:sum(x!=None for v in obj['values'].values() for x in v)
        check(count(d)>=count(old)*.99,'too many observations removed')
    blob=encoded(d)
    stamp=dict(checked_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),asof=d['asof'],
        series=len(d['values']),sha256=digest(blob),source_sha256=source_sha)
    if not log or log[-1]['sha256']!=stamp['sha256']:
        name='archive/'+stamp['sha256']+'.json'
        if not (folder/name).exists():replace(folder/name,blob)
        check((folder/name).read_bytes()==blob,'new edition checksum mismatch')
        log.append(dict(stamp,file=name))
    replace(path,encoded(dict(stamp,editions=log)))
    print(stamp)

def collect(path):
    with open(path,'rb') as f:
        source_sha=hashlib.file_digest(f,'sha256').hexdigest()
    d=cube(path)
    publish(d,source_sha)

def main():
    with tempfile.TemporaryDirectory() as temp:
        file=Path(temp)/'24100053.zip'
        subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https',
            '--proto-redir','=https','--retry','2','--max-time','900','-o',str(file),CFG['source']],check=True)
        collect(file)

if __name__=='__main__':
    main()
