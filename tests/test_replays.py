import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from replays import render_replays


class ReplayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.specs = json.loads((ROOT / "web/replays.json").read_text())
        cls.rows = json.loads((ROOT / "data/observations.json").read_text())
        cls.history = json.loads((ROOT / "data/history.json").read_text())

    def test_matches_real_cbsa_reports_in_either_order(self):
        chart = render_replays(self.specs, reversed(self.rows), self.history)
        self.assertIn("In 20 minutes, the wait at Peace Arch went from 40 min longer to 45 min shorter.", chart)
        self.assertIn("In 3 hours, the wait at Rainbow Bridge went from 12 min longer to 36 min shorter.", chart)
        self.assertIn("Both crossings reported 4 min.", chart)
        self.assertIn("20:00, Peace Arch 15 min, Pacific Highway 60 min", chart)
        self.assertIn("35 min faster via Peace Arch", chart)
        self.assertIn("15 min wait + 10 min drive = 25 min vs 60 min at Pacific Highway.", chart.replace("&nbsp;", " "))
        self.assertIn("26 min faster via Rainbow Bridge", chart)
        self.assertIn("20261219T032401Z-", chart)
        self.assertIn("day=2026-12-24#quick", chart)

    def test_new_example_and_untrusted_label(self):
        example = dict(self.specs[0], id="another", label="<another>", times=["19:00", "20:00"])
        chart = render_replays([*self.specs, example], self.rows, self.history)
        self.assertIn("&lt;another&gt;", chart)
        self.assertIn("19:00, Peace Arch 5 min, Pacific Highway 10 min", chart)
        self.assertIn("replay=another&amp;at=2000", chart)

    def test_static_verdict_uses_the_selected_report(self):
        spec = dict(self.specs[0], selected="19:40")
        chart = render_replays([spec], self.rows, self.history)
        self.assertIn("50 min slower via Peace Arch", chart)
        self.assertIn("50 min wait + 10 min drive = 60 min vs 10 min at Pacific Highway.", chart.replace("&nbsp;", " "))
        self.assertNotIn("35 min faster", chart)

    def test_never_compare_missing_ambiguous_or_unequal_times(self):
        rows = [row for row in self.rows if row["local_time"].startswith("2026-12-18")]
        row = next(r for r in rows if r["crossing"] == "peace-arch" and r["local_time"].endswith("20:00"))
        rest = [r for r in rows if r != row]
        for replacements in [[], [row, row], [dict(row, status="censored", lower=0, upper=5)],
                             [dict(row, lower=None, upper=None)], [dict(row, reported_at="other")],
                             [dict(row, reported_zone="EST")], [dict(row, earlier_versions=[{}])],
                             [dict(row, first_seen="other")]]:
            with self.subTest(replacements=replacements), self.assertRaises(ValueError):
                render_replays(self.specs[:1], rest + replacements, self.history)

    def test_reject_bad_key_or_unordered_times(self):
        for edit in [dict(id="<bad>"), dict(times=["20:00", "19:40"]), dict(times=["20:00", "20:00"]),
                     dict(selected="17:00"), dict(crossings=["peace-arch"] * 2)]:
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                render_replays([dict(self.specs[0], **edit)], self.rows, self.history)
