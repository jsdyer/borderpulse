import contextlib,io,json,tempfile,unittest
from pathlib import Path
from scripts import refresh_trips as r

class Trips(unittest.TestCase):
    def test_history(self):
        status=json.loads((r.OUT/'status.json').read_bytes())
        raw=(r.OUT/status['editions'][-1]['file']).read_bytes()
        self.assertEqual(r.digest(raw),status['sha256'])
        d=json.loads(raw)
        r.validate(d)
        series=d['values']['Canada|All modes|Travellers']
        self.assertEqual(len(series),1+r.number(d['asof'])-r.number(d['first']))
        with tempfile.TemporaryDirectory() as temp, contextlib.redirect_stdout(io.StringIO()):
            folder=Path(temp)
            r.publish(d,'test',folder)
            r.publish(d,'test',folder)
            year=next(y for y in range(1972,2025) if y not in d['baselines'])
            r.publish(dict(d,baselines=d['baselines']+[year]),'test',folder)
            self.assertEqual(len(json.loads((folder/'status.json').read_bytes())['editions']),2)
            series[-1]=None
            with self.assertRaises(ValueError):r.publish(d,'test',folder)
    def test_rows(self):
        row=['2026-01','Canada','',r.LABEL,'Travellers','Travellers','418','units','0','v1','1.42.1','0','','','','0']
        extract=lambda rows:r.parse(rows,'2026-01','2026-01',r.CFG)
        self.assertEqual(extract([row])['values']['Canada|All modes|Travellers'],[0])
        with self.assertRaises(ValueError):extract([row,row])
        row[11]=''
        with self.assertRaises(ValueError):extract([row])
        row[12]='x'
        self.assertEqual(extract([row])['values']['Canada|All modes|Travellers'],[None])
