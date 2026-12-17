# Border Pulse

Check Canada-bound waits, compare local hours and seasons, and explore monthly traffic into Canada and the U.S.

Open https://coolcode.ca/borderpulse/

<!-- coolcode:guide -->
Use Wait reports to compare two dates or find CBSA office hours. Under Waits by hour, select Blue Water Bridge and compare summer and winter weekends at 14:00. Traffic by direction shows how monthly patterns differ. Choose each port separately because reporting areas and traveller definitions vary.
<!-- /coolcode:guide -->

## Historical questions

- [Did summer weekends bring longer waits at Blue Water Bridge?](https://coolcode.ca/borderpulse/?view=hours&place=blue-water-bridge&hour=14) At 14:00 local time, the 90th percentile was 30 minutes in summer and 0–5 minutes in winter across 2015–2019. Both groups had 122 usable reports at that hour. Select a different hour, weekday, crossing or season, or compare a specific month across years.
- [Which month was busiest for Douglas Passenger and Blaine in 2024?](https://coolcode.ca/borderpulse/?view=traffic&ca=8135&us=3004&year=2024&month=8) Douglas Passenger recorded 425,955 Canada-bound land travellers in July and 425,636 in August. At Blaine, August was the peak month for U.S.-bound personal vehicle passengers. Port boundaries and measures differ. Use this comparison for seasonal timing. The figures cannot measure net movement.
- [How has August truck traffic into Pembina changed?](https://coolcode.ca/borderpulse/?view=traffic&direction=us&us=3401&measure=Trucks&year=2023&month=8) Select another month to redraw the series. For a Canada-bound land point, open the daily calendar. CSV exports contain both selected series and their units.

## History sources and coverage

The historical tabs read fixed files independently of the 30-minute collector. The [source manifest](web/patterns/sources.json) lists URLs and SHA-256 digests for the Canadian extracts compiled December 13, 2026 and the U.S. extract verified December 16, 2026. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The U.S. source is designated public domain.

- [CBSA historical land waits](https://open.canada.ca/data/en/dataset/000fe5aa-1d77-42d1-bfe7-458c51dacfef) supply 20 quarterly files for 26 crossings and 1,094,655 observed local crossing-hours from 2015–2019. For each local date and hour, keep the final observation, preferring standard time during the repeated hour. Exact duplicate stamps count once. If readings conflict at that stamp, exclude the affected lane use. Each JSON file contains a traveller array and a commercial array in hourly order from January 1, 2015. A null marks no row. Values −1 through −5 mean no delay (0–5 minutes), closed, missed, inapplicable and conflicting respectively. Nonnegative numbers are minutes. Calculate median and nearest-rank 90th percentile on both bounds independently. Reports over 15 minutes use the same denominator of usable hours. Weekdays include holidays. No interpolation or adjustment for missing hours occurs.
- [CBSA traveller volumes by port](https://open.canada.ca/data/en/dataset/1b1c2b92-b388-47d9-87d4-01aee8d3c3e4) supply 376,732 daily land records across 210 codes for January 2018 through October 2025. Masked days (−1) and missing days (null) prevent a complete monthly total. Commercial and traveller reporting desks remain separate.
- [U.S. BTS Border Crossing Entry Data](https://data.bts.gov/d/keg4-3bc2) count inbound movements from Canada. The selected 1996–September 2026 window contains 210,736 source rows at 90 ports. The [BTS v3 CSV export](https://data.bts.gov/api/v3/views/keg4-3bc2/export.csv) uses commas in some counts. Preserve leading zeroes in port codes and use port code, measure and month together as the key. Reject duplicates even when a count is blank. Coverage varies by measure. Blank values remain missing. Annual percentages require a complete year with a positive total. No agency data is extrapolated. Trips are repeatable and do not count unique travellers.

Selections are stored in the browser address for sharing. Opening a link sends public identifiers to the site. The browser fetches only the chosen historical files from CoolCode.

## Expand or customize

Run `python3 scripts/patterns.py "$(mktemp -d)"` to rebuild the checked-in historical files from public downloads without credentials. Reuse the directory to reproduce the same source versions. No dependencies beyond Python’s standard library are needed. The 30-minute collector never downloads these large files. Dates in `scripts/patterns.py` define the reviewed historical editions. When extending a period, verify the release structure and coverage, rebuild in a clean download directory, check changed digests and update the year options, methods, README, tests and tool metadata. Port lists derive from the files. The default shortcuts in `web/patterns.mjs` accept any published crossing, date group or port. Run the checks below and publish the generated files with the code on main.

## Which date should I use?

- **Latest report** shows the crossing’s CBSA time and the separate time Border Pulse checked the national feed. The source may be older than the check. Refresh the page for the latest saved feed.
- **Report date at the crossing** uses the local calendar date supplied by CBSA. The menu only includes dates with saved observations. Each distinct report time counts once. Gaps and partial days matter. The same crossing can have days from different collections, including the separate October–December 2019 sample for four BC crossings.
- **Compare with** adds another local day at the same crossing. The median is the middle reported wait, averaging the middle two for even samples. We compute the median and maximum separately on the lower and upper bounds. Missing, conflicting and closed reports stay visible but are excluded from these calculations. A maximum describes the saved reports only. The charts share a 24-hour clock and minutes scale. Dots show numeric reports, amber strokes span 0–5 minutes, and crosses mark unusable reports. Blank stretches have no saved observations. Select a mark or choose a time below the chart for its value.
- **Compare all crossings and saved reports** opens the national list. Its UTC capture selector changes that list and the detailed records below it. It leaves the first crossing lookup on the latest available collection.
- **Detailed records** retain the CSV export, individual source records, 2019 charts and separately labelled monthly service-standard percentages. The office directory remains separately dated. Check the official schedule and holiday exceptions before travelling.

Try [Peace Arch on November 26 and 27](https://coolcode.ca/borderpulse/days/peace-arch-2026-11-26/) or [Rainbow Bridge on November 28 and 29](https://coolcode.ca/borderpulse/days/rainbow-bridge-2026-11-28/). The build derives each example from retained observations, adds the report to the sitemap and links it to the interactive comparison. To add one, append a crossing ID and two local dates to `EXAMPLES` in `scripts/day_pages.py`. Run the normal build and tests below. The comparison link contains the public crossing ID and selected dates. Opening a link sends these selections to the web host. Search terms and favourites stay local.

## Refresh the office directory

Run `python3 scripts/refresh_offices.py` to download the CBSA office directory. Review the updated `data/offices.json`, run the normal checks and publish `main`. This is a separate manual snapshot from the 30-minute wait-time collector. Individual office pages show the retrieval date and link to the current CBSA record.

## Sources and interpretation

All CBSA wait measurements describe traffic entering Canada. Peace Arch is called Douglas in the feed; Sumas is Abbotsford-Huntingdon. U.S.-bound conditions are not mixed into these figures.

The original daily lookup sample covers October–December 2019. It can describe that historical period, not predict today’s quietest hour. The newer April 2019–October 2025 file contains monthly service-standard percentages, not minute waits.

The official dictionary defines No delay as five minutes or less. Its interval is preserved as 0–5 minutes; medians and 90th percentiles have lower/upper bounds. Closed, missing and conflicting duplicate reports are excluded rather than treated as zero.

Numeric waits can be supplied in minutes or as hours and minutes: `1 hour, 5 minutes` is stored as 65 minutes with the original source wording retained. Unknown formats, invalid minute components and waits longer than 24 hours fail validation.

The current feed is checked every 30 minutes. Unchanged report timestamps are not counted as new observations. Each crossing’s source timestamp and supplied timezone offset remain visible; retrieval time is not report time.

## Rechecking saved reports

Each offline build reads every dated capture and verifies its SHA-256, record count, order in time and crossing/report keys. Every collected report must appear in a capture and its latest fields must agree. Missing files, duplicate keys or changed reported values stop publication. Changing row order alone adds or removes no reports. This check cannot detect a crossing CBSA never included.

The [audit totals](https://coolcode.ca/borderpulse/data/reconciliation.json) count all input rows, repeated reports and distinct report IDs. An ID pairs a crossing and the time CBSA reported. A newer report replaces an earlier one in the feed while both stay in the archive. The site uses the first capture time for visibility and shows corrections only from the capture that first contained them.

On 25 November 2026 at 08:00 UTC the feed expanded from four crossings to 29. The four existing reports gained fields, including commercial waits. The [published index](https://coolcode.ca/borderpulse/data/history.json) and the site show 25 additions, four changes and zero removals. The original compressed download still contains the mistaken comparison. The build reconstructs affected totals and examples from the records in both captures, leaving original downloads and checksums intact.

## Collection and archive

Schedule: **Every 30 minutes** (`7,37 * * * *`, UTC). GitHub schedules are best effort. Scheduled and manual runs collect, validate, commit dated snapshots and deploy. A first code push also collects if no saved dataset exists. Other code pushes rebuild the saved dataset offline.

`data/current.json` contains all latest national crossing reports and metadata. `data/baseline.json` contains the dated historical files; `data/observations.json` accumulates distinct live report timestamps without counting repeated polls as new observations. `archive/YYYY-MM/*.json.gz` retains distinct captured versions; `data/history.json` lists them. Identical data checks update the check time without manufacturing a change. An initial capture is labelled baseline. Archive data is tracked in Git and does not expire with Actions artifacts. The site has snapshot selection, filtering, source detail, CSV export and an RSS change feed.

The default build needs no network. Failed source validation does not replace the published dataset. Optional `HEALTHCHECKS_PING_URL` sends start/success/failure pings for collection runs; no accuracy email is implied.

```sh
python3 -m pip install -r requirements.txt
python3 scripts/collect.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
```

## Privacy

Search and filters are local to the browser; no upstream request is made by filtering. Public data collection runs in GitHub Actions. The shared CoolCode counter records aggregate page opens, without searches or filter values. The explorer and collector run without Cloudflare changes. To enable shared visit counts and private issue reports, add `borderpulse` to the existing `coolcode-visitor-api` Worker’s `toolList` and deploy it, if not already registered. See the [batch setup notes](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tier1-tools.md).

## Software and attribution

Application code is MIT licensed; upstream data retains its original licence and attribution. Follow the source links for original records and terms.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. The independent scheduler on our Linux server triggers overdue refreshes and checks published freshness; its code and current target list live in [the hub repository](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog). The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->

If CBSA omits a previously reported crossing from its otherwise valid national feed, current reports for the other crossings still refresh. The page names each missing crossing and shows “No current report” for it; historical reports retain their original timestamps. Unknown headers, duplicate crossings, empty/truncated feeds and unrecognized wait values still fail validation.

A change to the collector, its browser regression check or its Pages workflow triggers a live refresh before publication. Ordinary UI and data-only commits still build from retained data. Scheduled and manual refresh controls are unchanged.

## National coverage and favourites

The current board includes **every row in the national CBSA feed** (29 crossings in the verified 25 November 2026 capture), across NB, QC, ON, MB, SK, AB and BC. This is the reporting network, not every Canadian land crossing. Both Canada-bound traveller and commercial source values are retained. New crossing names are accepted automatically and receive stable IDs. Existing BC aliases retain their earlier archive identities. A removed crossing is reported absent; no old wait is promoted to a current report.

Save crossings with the star button. Favourites stay on this browser in `coolcode:borderpulse:favourites` and sort first after refresh; removing a star clears that entry. No account or cookie is required. Reports older than two hours are visibly marked stale. The source's literal timezone label is preserved, even when its seasonal label looks unusual; future-dated reports are flagged. Office hours and U.S.-bound conditions link to their official services, and are not inferred from Canadian wait reports. We have not verified a supported CBP data feed for embedding U.S.-bound values.

## Expand or customize

Edit `web/settings.json`: `aliases` provides stable IDs/labels for renamed crossings, `favourites` sets optional starting preferences, `stale_report_minutes` controls the age warning, and `minimum_feed_rows` is a truncation guard, not a fixed coverage count. The parser accepts any additional valid national source row without changing this file. Add an alias for a source rename to preserve its historical identity.

Run `python3 scripts/collect.py` or manually run **Data · Collect, check and publish** (`pages.yml`) to check the current national feed. Routine half-hour runs download only that small feed; they retain the dated historical baseline instead of redownloading several historical files every poll. `python3 scripts/collect.py --refresh-history` explicitly rebuilds the historical baseline from the original sources. It still covers the four BC crossings represented by this application's historical analysis; there is no invented national 2019 history. Run the tests and build commands above, then push to `main` for publication. `web/config.mjs` controls the explorer's default crossing and displayed facets; a code-only edit does not assert a new source date. Asset URLs carry a common content revision so browser caches cannot mix code from different releases.
