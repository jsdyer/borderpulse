"""Exercise replay with changed order, a corrected reading and damaged copies."""
import gzip
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from common import changes, sha
from reconcile import digest_of, replay


def report(crossing, wait):
    return dict(id='Current report:'+crossing+':2026-10-01T14:00:00Z', crossing=crossing,
                reported_at='2026-10-01T14:00:00Z', lower=wait)


class ArchiveReplay(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.history, self.rows = [], []
        self.capture([report('a',4),report('b',7)])
        self.capture([report('b',7),report('a',4)])

    def capture(self, rows, *, incorrect=False):
        hour = 15 + len(self.history)
        stamp = f'2026-10-01T{hour}:00:00Z'
        digest = digest_of(rows)
        delta = changes([] if incorrect else self.rows, rows)
        self.current = dict(schema=1, records=rows, records_sha256=digest, captured_at=stamp,
                            changes=delta, sources=[dict(url='https://example.com')])
        raw = json.dumps(self.current).encode()
        name = f'archive/2026-10/20261001T{hour}0000Z-{digest[:12]}.json.gz'
        path = self.root/name
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(gzip.compress(raw))
        self.history.append(dict(file=name, count=len(rows), sha256=sha(raw), captured_at=stamp,
                                 **{k:v for k,v in delta.items() if k!='examples'}))
        self.rows = rows

    def verify(self, observations=None):
        rows = observations if observations is not None else self.rows
        self.output = [dict(r,first_seen='') for r in rows]
        return replay(self.root, self.current, self.history, self.output)

    def test_reordered_rows_and_later_correction(self):
        self.assertEqual(self.verify()['corrected_comparisons'],[])
        self.assertEqual(self.history[-1]['added'],0)
        self.capture([report('b',8),report('a',4)],incorrect=True)
        result = self.verify()
        self.assertEqual((result['rows'],result['unique_reports'],result['changed_versions']),(6,2,1))
        corrected, = result['corrected_comparisons']
        self.assertEqual(corrected['verified'],dict(initial=False,added=0,removed=0,changed=1))
        sample, = self.history[-1]['verified_changes']['examples']
        self.assertEqual((sample['before']['lower'],sample['after']['lower']),(7,8))
        self.assertEqual(self.output[0]['earlier_versions'][0]['report']['lower'],7)

    def test_missing_or_duplicate_or_mispaired_reports_fail(self):
        for rows in [[report('a',4)], [report('a',4)]*2, [report('b',4),report('a',7)]]:
            with self.assertRaises(ValueError):
                self.verify(rows)

    def test_missing_capture_and_modified_digest_fail(self):
        self.history[0]['sha256'] = '0'*64
        with self.assertRaisesRegex(ValueError, 'checksum'):
            self.verify()
        (self.root/self.history[0]['file']).unlink()
        with self.assertRaisesRegex(ValueError, 'index'):
            self.verify()
