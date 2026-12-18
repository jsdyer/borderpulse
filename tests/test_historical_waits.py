from pathlib import Path
import json
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT / 'scripts'))
import historical_waits as h


class HistoricalWaitTests(unittest.TestCase):
    def test_checked_files_and_all_official_editions(self):
        h.verify(h.OUT)
        sources = json.loads((h.OUT/'wait-sources.json').read_text())
        self.assertEqual(len(sources['files']),28)
        self.assertEqual(len(set(f['resource'] for f in sources['files'].values())),28)
        self.assertEqual(sources['files']['standards.csv']['modified'],'2025-12-16')
        quarterlies = json.loads((h.OUT/'sources.json').read_text())
        for name,row in sources['files'].items():
            if name in quarterlies:
                self.assertEqual([row['sha256'],row['url']],
                                 [quarterlies[name]['sha256'],quarterlies[name]['url']])

    def test_corrupted_monthly_edition_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder)
            for filename in h.PINNED:
                shutil.copyfile(h.OUT / filename, dest / filename)
            (dest/'standards.json').write_text('{}')
            with self.assertRaisesRegex(ValueError,'Unreviewed'):
                h.verify(dest)

    def test_early_text_and_duplicate_rules(self):
        self.assertEqual([h.delay(x) for x in ('No Delay','No delay','Closed','Missed entry',
                                               'Not Applicable','1 minute','10 minutes','420')],
                         [-1,-1,-2,-3,-4,1,10,420])
        for x in ('-3','0.5','1441 minutes','unknown','5 hours'):
            with self.assertRaises(ValueError):
                h.delay(x)
        self.assertEqual(h.choose((56,15,-4),56,30,-4),(56,-5,-4))
        self.assertEqual(h.choose((56,-5,-4),56,30,-4),(56,-5,-4))
        self.assertEqual(h.choose((56,-5,-4),57,30,-4),(57,30,-4))
        self.assertEqual(h.choose((61,20,2),59,30,4),(61,20,2))

    def test_malformed_or_duplicate_months_fail(self):
        good=('A','January','2019-20','100.00%')
        for row in [('A','January','2018-19','100.00%'), ('A','January','2019-21','5.00%'),
                    ('A','Jan','2019-20','95.00%'), ('A','January','2019-20','100.01%'),
                    ('A','January','2019-20','00'), ('','January','2019-20','100.00%')]:
            with self.assertRaisesRegex(ValueError,'Invalid|Unexpected|Duplicate'):
                h.monthly([row])
        with self.assertRaisesRegex(ValueError,'Duplicate'):
            h.monthly([good,good])
        with self.assertRaisesRegex(ValueError,'Incomplete'):
            h.monthly([good])

    def test_monthly_round_trip_and_fiscal_boundaries(self):
        source=json.loads((h.OUT/'standards.json').read_text())
        records=[]
        for port in source['ports']:
            for month, n in zip(source['months'],port['values']):
                y,m=map(int,month.split('-'))
                y-=int(m<4)
                records.append([port['name'],h.calendar.month_name[m],f'{y}-{str(y+1)[2:]}',f'{n/100:.2f}%'])
        self.assertEqual(h.monthly(reversed(records)),source)
        self.assertEqual(len(records),2054)

    def test_office_ids_are_preserved_and_no_private_contacts(self):
        archive=json.loads((ROOT/'data/offices.json').read_text())
        self.assertEqual(len(archive['sha256']),64)
        self.assertEqual(len({r['number'] for r in archive['offices']}),len(archive['offices']))
        for row in archive['offices']:
            self.assertEqual(len(row['serviceIds']),len(row['services']))
            self.assertFalse({'email','phone','longitude','latitude'}.intersection(row))
