import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata
from offices_pages import build_offices


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copytree(ROOT / "data", self.root / "data")
        shutil.copytree(ROOT / "archive", self.root / "archive")
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")
        shutil.copyfile(ROOT / "README.md", self.root / "README.md")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img', page)
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css?v=', page)
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_reporting_is_scoped_to_initialized_coolcode_tools(self):
        for owner, slug, enabled in [
            ("jsdyer", "coolcode-tool-template", False),
            ("another-owner", "my-tool", False),
            ("jsdyer", "my-tool", True),
        ]:
            with self.subTest(owner=owner, slug=slug):
                self.edit(id=slug, url=f"/{slug}/", source=f"https://github.com/{owner}/{slug}")
                build(self.root)
                page = (self.root / "dist/index.html").read_text()
                self.assertEqual('/assets/tool-metrics.js' in page, enabled)
                self.assertEqual(f'https://coolcode.ca/report/?tool={slug}' in page, enabled)
                self.assertNotIn("{{", page)

    def test_day_reports_are_canonical_and_use_retained_data(self):
        build(self.root)
        site=self.root / "dist"
        sitemap=(site/"sitemap.xml").read_text()
        home=(site/"index.html").read_text()
        for slug in ["peace-arch-2026-11-26","rainbow-bridge-2026-11-28"]:
            url="https://coolcode.ca/borderpulse/days/"+slug+"/"
            self.assertIn(url,sitemap)
            html=(site/"days"/slug/"index.html").read_text()
            self.assertIn('rel="canonical" href="'+url+'"',html)
            self.assertIn('property="og:url" content="'+url+'"',html)
            self.assertIn('data-groups=',html)
            self.assertIn('observations.json',html)
        self.assertIn('80 min',home)
        self.assertIn('40 min',home)

    def test_office_links_keep_namesakes_distinct_and_local(self):
        path = self.root / "data/offices.json"
        data = json.loads(path.read_text())
        def entry(num, name, city, province):
            return dict(number=str(num), name=name, city=city, province=province,
                        address="", schedules=[], services=[], serviceIds=[])
        data["offices"] = [
            entry(1, "A & B", "Town", "ON"), entry(2, "A & B", "Town", "ON"),
            entry(3, "Airport", "Town", "ON"), entry(4, "Depot", "Town", "AB"),
            entry(5, "Docks", "", "ON"), entry(6, "Wharf", "", "ON"),
        ]
        path.write_text(json.dumps(data))
        stage = self.root / "site"
        stage.mkdir()
        build_offices(self.root, stage)
        directory = stage / "offices"
        index = (directory / "index.html").read_text()
        first = (directory / "1/index.html").read_text()
        self.assertIn('id="province-ON"', index)
        self.assertIn('href="../#province-ON"', first)
        self.assertIn('A &amp; B, Town, ON · CBSA office 1', index)
        self.assertIn('<h1>A &amp; B, Town, ON · CBSA office 1 · CBSA services</h1>', first)
        self.assertIn('href="../2/">A &amp; B, Town, ON · CBSA office 2', first)
        self.assertIn('href="../3/">Airport, Town, ON', first)
        for n in (1, 4, 5, 6):
            self.assertNotIn(f'href="../{n}/"', first)
        self.assertNotIn('href="../6/"', (directory / '5/index.html').read_text())

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_requires_a_source_sentence_and_a_guide_note(self):
        (self.root / "README.md").write_text("# A tool")
        with self.assertRaisesRegex(ValueError, "README note"):
            metadata(self.root)
        self.edit(data_info={"mode": "local", "detail": ""})
        with self.assertRaisesRegex(ValueError, "homepage card"):
            metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
