import csv
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import patterns


class BtsExportTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / 'bts-v3.csv'
        self.header = ['Measure', 'State', 'Port Code', 'Border', 'Date', 'Port Name', 'Value']
        self.row = ['Trucks', 'Maine', '0106', 'US-Canada Border', 'Jan 1996', 'Houlton', '2,341']

    def write(self, *rows):
        with self.path.open('w', encoding='utf-8-sig', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(self.header)
            writer.writerows(rows)

    def test_headers_keys_and_counts(self):
        self.write(self.row, ['Trains', *self.row[1:-1], '0'],
                   ['Cars', *self.row[1:-1], ''], [*self.row[:4], 'Oct 2026', *self.row[5:]])
        data, ports, count = patterns.read_bts(self.path)
        self.assertEqual((ports, count), ({'0106':['Houlton', 'Maine']}, 3))
        self.assertEqual(data['0106']['Trucks']['1996'][0], 2341)
        self.assertEqual(data['0106']['Trains']['1996'][0], 0)
        self.assertIsNone(data['0106']['Cars']['1996'][0])
        self.assertEqual(patterns.bts_value('1,050,700'), 1050700)
        self.assertEqual(patterns.bts_value('1500'), 1500)

    def test_duplicate_blank_conflicting_port_or_short_row(self):
        for a, b in ((self.row[:-1] + [''], self.row),
                     (self.row, ['Cars', *self.row[1:5], 'Other port', '2']),
                     (self.row, self.row[:-1])):
            self.write(a, b)
            with self.assertRaises(ValueError):
                patterns.read_bts(self.path)

    def test_invalid_counts_and_incomplete_export(self):
        for bad in ('12,34', '3.1', '5,000,', '-1', '+44', ' ', '01,3', '1,2,300'):
            with self.assertRaises(ValueError):
                patterns.bts_value(bad)
        self.write(self.row)
        with self.assertRaisesRegex(ValueError, 'Incomplete U.S.'):
            patterns.us(self.path.parent, self.path.parent, {})
        self.assertFalse(any(self.path.parent.glob('us-*.json')))
