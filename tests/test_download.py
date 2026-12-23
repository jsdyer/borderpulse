import io
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import source
import common


def response(data, status=200, **headers):
    stream = io.BytesIO(data)
    stream.status = status
    stream.headers = headers
    return stream


class Download(unittest.TestCase):
    def test_current_csv_recovers_and_caches_only_the_complete_body(self):
        raw = (Path(__file__).parent / "fixtures/current-national.csv").read_bytes()
        with tempfile.TemporaryDirectory() as tmp, patch.object(source, "ROOT", Path(tmp)), \
                patch("common.time.sleep") as sleep, \
                patch("common.urllib.request.urlopen", side_effect=[
                    TimeoutError(), response(raw, 206),
                    response(raw, **{"Content-Range": "bytes 0-120/900"}),
                    response(raw, **{"Content-Length": str(len(raw)+10)}),
                    response(raw, **{"Content-Length": str(len(raw))}),
                ]) as opening:
            source.get("current.csv")
            self.assertEqual((Path(tmp)/"current.csv").read_bytes(), raw)
            self.assertEqual([c.args[0] for c in sleep.call_args_list], [5, 15, 30, 60])
            for call in opening.call_args_list:
                self.assertEqual(call.kwargs["timeout"], 15)
                self.assertEqual(call.args[0].full_url, source.URLS["current.csv"])

    def test_failed_retry_preserves_cache_and_omits_details(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(source, "ROOT", Path(tmp)), \
                patch("common.time.sleep"), patch("common.urllib.request.urlopen", side_effect=TimeoutError("private")):
            path = Path(tmp) / "current.csv"
            path.write_bytes(b"saved")
            with self.assertRaisesRegex(RuntimeError, "5 attempt") as failure:
                source.get("current.csv")
            self.assertNotIn("private", str(failure.exception))
            self.assertEqual(path.read_bytes(), b"saved")

    def test_no_automatic_retries_for_rejected_requests_or_excess_bytes(self):
        url = source.URLS["current.csv"]
        with patch("common.time.sleep") as sleep:
            with patch("common.urllib.request.urlopen", side_effect=HTTPError(url,429,"",{},None)):
                with self.assertRaisesRegex(RuntimeError, "HTTP 429"):
                    common.fetch(url)
            with patch("common.urllib.request.urlopen", return_value=response(b"ab")):
                with self.assertRaisesRegex(ValueError, "size limit"):
                    common.fetch(url,limit=1)
            sleep.assert_not_called()
