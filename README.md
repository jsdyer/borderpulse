# Border Pulse

Check Canada-bound waits, compare local hours and seasons, and explore monthly traffic into Canada and the U.S.

Open https://coolcode.ca/borderpulse/

<!-- coolcode:guide -->
Try a 10-minute detour to Peace Arch. At 20:00 on December 18, 2026, adding the drive to the reported 15-minute wait still beats Pacific Highway’s 60 minutes by 35 minutes. Pick 19:40 to see the opposite result, or change the drive time. Use Find waits for recent reports.
Open Service standards to compare August at Douglas (Peace Arch) across years. The percentages describe time meeting a standard. Use Waits by hour for historical delays in minutes, Wait reports for recent conditions and the office directory for schedules.
In U.S. return trips, choose a month and compare Ontario or another entry region with 2019, 2024 and the prior year. Check the same-day and overnight rows separately. Each return is counted, even if one person crosses several times.
<!-- /coolcode:guide -->

## U.S. return trips

[Open the monthly comparison](https://coolcode.ca/borderpulse/trips/). The default view shows all Canadian residents’ trips returning from the United States in the latest month. It uses the unadjusted monthly [Statistics Canada table 24-10-0053-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2410005301), independently of the wait feed, older land counts and preliminary estimates. The geography is where the traveller entered Canada. Home province, unique people and reasons for travel cannot be inferred.

Compare the selected month with the same calendar month in a chosen earlier year. The percentage divides the difference by the earlier count. A missing value stays missing and a zero baseline has no percentage. The streak counts consecutive monthly increases or decreases from each month’s own prior-year count, stopping at a gap or a tie. October 2026 counted 2,448,384 trips, up 4.8% from October 2025 and down 22.8% from October 2024.

All modes, air, land, automobile and water are separate selections. Automobile is part of land. January 2022 changes moved all ferries to water and changed vehicle classifications. The page keeps the published trip total, same-day count and overnight count independently. The CSV includes all months for the selected entry region and mode. Selections appear in the URL fragment. Opening a source link visits Statistics Canada. Data adapted under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence) without endorsement.

## Was the detour worth it?

The opening comparison asks what would happen if the crossing on the left took an extra 10 minutes to reach. Adjust **Extra drive** to try a different assumption. Subtract the left wait and extra driving minutes from the right wait. A positive answer favours the left crossing. The drive is hypothetical. It stays local to each pair, carries across report times and returns to 10 minutes on a fresh visit. Links share only the crossing pair and report time.

The bars compare selected Canada-bound traveller wait estimates at matching local report times, even while the latest feed loads. Each bar starts at zero beside the time. Both sides share one scale in minutes for the selected pair. The bars and caption exclude driving time. When the shorter wait changes sides, the caption compares that row with the row above. Gaps between reports can vary. The line may change during the drive. Use Find waits for recent conditions.

- [Blaine to Surrey, December 18, 2026](https://coolcode.ca/borderpulse/?replay=blaine&at=2000#replay). At 19:40, Douglas (Peace Arch) minus Pacific Highway was 50 − 10 = +40 minutes. At 20:00 it was 15 − 60 = −45 minutes. At 20:40 the difference changed sign again. CBSA printed PDT for these rows.
- [Niagara region, December 24, 2026](https://coolcode.ca/borderpulse/?replay=niagara&at=2100#replay). At 18:00 EST, Rainbow Bridge reported 14 minutes and Peace Bridge 2 minutes. At 21:00 the waits were 1 and 37 minutes. At 21:40 both reported 4 minutes.

Open **Check the reports** for each crossing’s full day and the exact retained national captures. In the decompressed JSON, match `records[].source_name` and `local_time`. Compare the traveller `raw` values after converting hours to minutes. The original [CBSA CSV](https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv) rolls forward. The offline build checks the stored reports against archived captures. Only unrevised exact waits with the same local time, zone, UTC instant and first capture can appear here. The archive keeps ranged, missing and revised observations for other views.

To add another comparison, append an object to [web/replays.json](web/replays.json) with a unique lowercase `id`, a short `label`, two `crossings` from [the saved observations](data/observations.json), a local `day`, two or more increasing `HH:MM` strings in `times` and one of them in `selected`. Keep previous IDs and times for existing links. For example, copy the Blaine entry with ID `evening`, label `Earlier in Blaine` and times `["19:00", "20:00"]`. Run the test, build and publication steps below. The link stores the preset ID and local time as `replay` and `at`. No additional data collection is required.

## Compare two crossings

Try [Rainbow Bridge and Peace Bridge](https://coolcode.ca/borderpulse/?crossing=rainbow-bridge&versus=peace-bridge#quick). Search for either border town, province code or crossing name, then choose another port as B. Each card gives the crossing’s own CBSA report time and links to the separate office directory. The feed check time is in UTC. The page loads the compact latest reports first so a delay in loading the archive need not block the latest waits.

To check the traveller comparison, open the [saved report](https://coolcode.ca/borderpulse/data/current.json) and find the two crossing IDs in `records`. Compare `reported_at` and the traveller `lower` and `upper` bounds with the [rolling CBSA CSV](https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv) using `source_name` and the local timestamp. The CSV changes throughout the day. For B’s possible saving in minutes, subtract B’s upper bound and your added drive from A’s lower bound. Repeat using A’s upper and B’s lower. For example, if A reports 20 minutes and B reports 0–5 minutes, adding an 8-minute drive to B leaves a possible saving of 7–12 minutes. This is an illustration. Commercial reports appear separately and never enter that calculation.

Only use numeric traveller waits from the same latest capture, at most 15 minutes apart. Skip any report older than the configured age limit, over ten minutes ahead of the device clock or without a valid report time. A blank, closed or inapplicable value cannot stand in for zero. A longer approach queue, eligibility restrictions, tolls or changed conditions may outweigh the reported difference. Check current CBSA conditions and hours before setting out.

Crossing links contain `crossing` and `versus` (or `versus=off` for one port). Each open loads the latest published snapshot. Your search and extra driving minutes remain local. Changing either crossing resets the extra drive. Your saved A crossings stay in this browser. Use the date menu to switch to the historical view.

## Historical questions

- [How often did Peace Arch meet its service standard in August?](https://coolcode.ca/borderpulse/?view=standards&port=douglas-peace-arch&month=2025-08) The CBSA reported 86.83% of the time in August 2025 and 85.75% in August 2024. Subtract the earlier value for a change of +1.08 percentage points. Select any month in the grid for results across all 26 ports. Download the selected port’s history or all results for that month.
- [How did Peace Arch summer weekends differ between two periods?](https://coolcode.ca/borderpulse/?view=hours&place=peace-arch&ay=early&by=all&am=summer&bm=summer&hour=14) The 90th percentile at 14:00 was 45 minutes in 2010–2014 and 40 minutes in 2015–2019. The samples differ substantially, with 117 usable reports in the earlier period and 35 in the later one. Missing observations limit the comparison.

- [What did a February afternoon look like at Coutts?](https://coolcode.ca/borderpulse/?view=hours&place=coutts&ay=2019&by=2020&am=2&bm=2&aw=all&bw=all&hour=16) At 16:00 local time the 90th percentile for travellers was 5 minutes in February 2019 (28 usable hours) and 25 minutes in February 2020 (29). Select another hour to see the rest of each day’s pattern.
- [Did summer weekends bring longer waits at Blue Water Bridge?](https://coolcode.ca/borderpulse/?view=hours&place=blue-water-bridge&hour=14) At 14:00 local time, the 90th percentile was 30 minutes in summer and 0–5 minutes in winter across 2015–2019. Both groups had 122 usable reports at that hour. Select a different hour, weekday, crossing or season, or compare a specific month across years.
- [Which month was busiest for Douglas Passenger and Blaine in 2024?](https://coolcode.ca/borderpulse/?view=traffic&ca=8135&us=3004&year=2024&month=8) Douglas Passenger recorded 425,955 Canada-bound land travellers in July and 425,636 in August. At Blaine, August was the peak month for U.S.-bound personal vehicle passengers. Port boundaries and measures differ. Use this comparison for seasonal timing. The figures cannot measure net movement.
- [How has August truck traffic into Pembina changed?](https://coolcode.ca/borderpulse/?view=traffic&direction=us&us=3401&measure=Trucks&year=2023&month=8) Select another month to redraw the series. For a Canada-bound land point, open the daily calendar. CSV exports contain both selected series and their units.

## History sources and coverage

The historical tabs read fixed files independently of the 30-minute collector. The [wait source manifest](web/patterns/wait-sources.json) lists the original CBSA resource IDs, dates, file URLs and SHA-256 digests, including both dictionaries. A null publication date means the portal supplied no resource publication date. Catalogue creation and update dates are separate from report periods. The [traffic and quarterly manifest](web/patterns/sources.json) covers the original Canadian extracts compiled December 13, 2026 and the U.S. extract verified December 16, 2026. The earlier hourly archive and nationwide standards table were checked December 18, 2026. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The U.S. source is designated public domain.

- [CBSA historical land waits](https://open.canada.ca/data/en/dataset/000fe5aa-1d77-42d1-bfe7-458c51dacfef) supply 24 English hourly files with 1,918,139 observed local crossing-hours. The [earliest file](https://www.cbsa-asfc.gc.ca/data/bwt-taf-2010-2014-eng.csv) spans March 31, 2010 through April 4, 2014. It uses daylight labels even in winter, so we preserve the local clock hour printed in the CSV. The three remaining 2014 quarters begin April 5, July 1 and October 1. Together the four files have 1,421,485 rows and 823,484 distinct crossing-hours at 29 ports. Three ports appear only in July and August 2014 (Clair, Grand Falls and ST-Léonard). Some other ports begin in 2012. The [earlier index](web/patterns/early.json) identifies per-port first and last dates, exact source names, conflict counts per lane and file hashes. We join St.Stephen 3rd Bridge, Detroit and Canada Tunnel, and Thousand Island Bridge to the later labels St. Stephen 3rd Bridge, Windsor and Detroit Tunnel, and Thousand Islands Bridge. The quarterly files use varying encodings and sometimes include a minutes suffix. Each `early-PORT.json` begins at the first local date for that port.
- The 20 quarterly files for 2015–2019 supply 1,094,655 observed local crossing-hours at 26 crossings. Shared links using `ay=all` or `by=all` still mean this range. Use `early` for the preceding period. The [hourly dictionary](https://www.cbsa-asfc.gc.ca/data/bwt-taf--ref.odt) defines the two lanes and status values. The [publisher’s changelog](https://www.cbsa-asfc.gc.ca/data/bwt-taf--changelog.txt) cautions about conflicting values at the same timestamp. For each local date and hour, keep the final observation, preferring standard time during the repeated hour. Exact duplicate stamps count once. If readings conflict at that stamp, exclude that lane for the hour. Each file has a traveller array followed by a commercial array, in hourly order from the start of that port’s stored period. The 2015–2019 files start January 1, 2015. A null marks no row. Values −1 through −5 mean no delay (0–5 minutes), closed, missed, inapplicable and conflicting respectively. Nonnegative numbers are minutes. Calculate median and nearest-rank 90th percentile on both bounds independently. Reports over 15 minutes use the same denominator of usable hours. Weekdays include holidays. No interpolation or adjustment for missing hours occurs.
- [CBSA’s separate French Q1 2020 file](https://www.cbsa-asfc.gc.ca/data/bwt-taf-2020-01-01--2020-03-31-fr.csv) was checked December 18, 2026. Choose `ay=2020` or `by=2020` for January through March, or a single month in that quarter. It has no office IDs. The [index](web/patterns/q1.json) maps original names and locations to the 26 existing crossing keys. The Windows-1252 file uses Nom du bureau for the office name. Both zone tokens must match. Of 80,439 rows, 33 dated December 31 and 27 dated April 1 are outside the quarter by local calendar date. The remaining 80,379 rows yield 56,742 distinct crossing-hours. Of these, 11,765 had repeated timestamps. Exclude conflicting traveller readings in 5,529 hours and conflicting commercial readings in 4,903 hours, independently. The two counts can overlap. “Aucun délai” means 0–5 minutes. “Fermé” and “Temporairement fermé” indicate closure, “Entrée manquante” marks missing data and “Ne s’applique pas” marks unavailable service. The 42 unreported clock slots include the spring time change. March 2020 travel restrictions limit comparisons. No later hourly edition was listed.
- The [CBSA monthly CSV](https://open.canada.ca/data/dataset/000fe5aa-1d77-42d1-bfe7-458c51dacfef/resource/2b5853e4-41b4-4858-86dd-38012e30d5b8/download/land-bwt-opengov-en.csv), updated December 16, 2025, reports a different outcome for 26 ports across 79 consecutive months from April 2019 through October 2025. Its [dictionary](https://open.canada.ca/data/dataset/000fe5aa-1d77-42d1-bfe7-458c51dacfef/resource/795f643b-022f-4470-979f-47e07c846af3/download/data-dictionary-dictionnaire-des-donnees.txt) describes the percentage of time the standard was met. The CSV gives no hourly readings, delay counts, lane-specific threshold or traveller denominators. We keep all 2,054 original port/month/fiscal-year combinations, including the source spelling “Edmunston”, and store percentages as integer hundredths. There is no port ID field. January to March use the second calendar year of the fiscal label. Changes subtract the same month one year earlier where available. We never average the percentages across ports or reconstruct wait minutes. Hourly and monthly series overlap in April 2019 through March 2020 and remain separate. [CBSA’s 2024–25 standards](https://www.cbsa-asfc.gc.ca/services/serving-servir/standards-normes-2024-2025-eng.html) illustrate how standards can vary by date and service. Travel restrictions also affected comparability across the pandemic years.
- [CBSA traveller volumes by port](https://open.canada.ca/data/en/dataset/1b1c2b92-b388-47d9-87d4-01aee8d3c3e4) supply 376,732 daily land records across 210 codes for January 2018 through October 2025. Masked days (−1) and missing days (null) prevent a complete monthly total. Commercial and traveller reporting desks remain separate.
- [U.S. BTS Border Crossing Entry Data](https://data.bts.gov/d/keg4-3bc2) count inbound movements from Canada. The selected 1996–September 2026 window contains 210,736 source rows at 90 ports. The [BTS v3 CSV export](https://data.bts.gov/api/v3/views/keg4-3bc2/export.csv) uses commas in some counts. Preserve leading zeroes in port codes and use port code, measure and month together as the key. Reject duplicates even when a count is blank. Coverage varies by measure. Blank values remain missing. Annual percentages require a complete year with a positive total. No agency data is extrapolated. Trips are repeatable and do not count unique travellers.

Selections are stored in the browser address for sharing. Opening a link sends public identifiers to the site. The browser fetches only the chosen historical files from CoolCode.

## Expand or customize

To change return-trip comparison years, add a year such as `2023` to `baselines` in `trips.json`. The interface also accepts any prior year within the published series. Keep the list of geographies aligned with the national and provincial or territorial rows. Review the extraction rules if the table schema changes. From the repository root run `python3 scripts/refresh_trips.py` with Python 3.11+ and curl. The collector downloads the full ZIP, about 431 MiB, then streams the 8+ GB CSV without extracting it to disk.

Check `web/trips/status.json`, run the standard checks and commit the configuration, index and all changed files under `web/trips/archive/` together. Merge to main for the existing Pages deployment. A changed normalized release is kept by content hash alongside earlier editions. Unchanged data only advance the successful check date. Schema, coverage or date failures leave the last good release in place. Earlier dates in the first edition reflect the figures available at first capture, including revisions published before this archive began.

In [web/settings.json](web/settings.json), each list in `comparison_groups` is a set of example crossings. The first available alternative to A becomes B. Every reporting crossing remains selectable, including those outside the examples. `offices` pairs reviewed crossing IDs with the office numbers in [data/offices.json](data/offices.json). For an ambiguous site, leave the key out to link the searchable directory. Run the model tests and browser checks below after changing either list. A push changing that settings file or the browser smoke test also runs the ordinary source collector.

The road illustration is decorative. Barlow Semi Condensed, DM Sans and IBM Plex Mono are served locally with their OFL notices in [web/fonts](web/fonts).

Run `python3 scripts/historical_waits.py "$(mktemp -d)"` to reproduce the earlier hours, Q1 2020 and the full monthly table. It verifies five hourly CSVs, both dictionaries, the changelog and the monthly CSV against `web/patterns/wait-sources.json`. It stages and validates the converted files before copying them. A changed edition requires independent review of the catalogue IDs, dates, expected counts, layouts and keys before updating the manifest and reviewed hashes in `scripts/historical_waits.py`. Retain prior editions under separate names. The offline build checks data hashes, and the browser requests only the selected port files for hour comparisons.

Run `python3 scripts/patterns.py "$(mktemp -d)"` to rebuild the 2015–2019 waits and Canadian and U.S. volume files from public downloads without credentials. Reuse the directory to reproduce the same source versions. No dependencies beyond Python’s standard library are needed. The 30-minute collector never downloads these large files. Dates in `scripts/patterns.py` define the reviewed historical editions. When extending a period, verify the release structure and coverage, rebuild in a clean download directory, check changed digests and update the year options, methods, README, tests and tool metadata. Port lists derive from the files. The default shortcuts in `web/patterns.mjs` accept any published crossing, date group or port. Run the checks below and publish the generated files with the code on main.

## Which date should I use?

- **Latest report** shows the crossing’s CBSA time and the separate time Border Pulse checked the national feed. The source may be older than the check. Refresh the page for the latest saved feed.
- **Report date at the crossing** uses the local calendar date supplied by CBSA. The menu only includes dates with saved observations. Each distinct report time counts once. Gaps and partial days matter. The same crossing can have days from different collections, including the separate October–December 2019 sample for four BC crossings.
- **Compare with** adds another local day at the same crossing. The median is the middle reported wait, averaging the middle two for even samples. We compute the median and maximum separately on the lower and upper bounds. Missing, conflicting and closed reports stay visible but are excluded from these calculations. A maximum describes the saved reports only. The charts share a 24-hour clock and minutes scale. Dots show numeric reports, amber strokes span 0–5 minutes, and crosses mark unusable reports. Blank stretches have no saved observations. Select a mark or choose a time below the chart for its value.
- **Compare all crossings and saved reports** opens the national list. Its UTC capture selector changes that list and the detailed records below it. It leaves the first crossing lookup on the latest available collection.
- **Detailed records** retain the CSV export, individual source records, 2019 charts and separately labelled monthly service-standard percentages. The office directory remains separately dated. Check the official schedule and holiday exceptions before travelling.

Try [Peace Arch on November 26 and 27](https://coolcode.ca/borderpulse/days/peace-arch-2026-11-26/) or [Rainbow Bridge on November 28 and 29](https://coolcode.ca/borderpulse/days/rainbow-bridge-2026-11-28/). The build derives each example from retained observations, adds the report to the sitemap and links it to the interactive comparison. To add one, append a crossing ID and two local dates to `EXAMPLES` in `scripts/day_pages.py`. Run the normal build and tests below. The comparison link contains the public crossing ID and selected dates. Opening a link sends these selections to the web host. Search terms and favourites stay local.

## Refresh the office directory

Browse offices by province or territory, or search for an office, city, service or CBSA office number. Office links include the location and, when names and places coincide, the office number. Each record links to other entries with that name and up to four with the same city and province, prioritizing shared service codes. Confirm service availability on the official office record before travelling.

The [CBSA office directory](https://open.canada.ca/data/en/dataset/1018c301-d359-4077-8d9b-4e9fbe6a223f) has a separate [JSON download](https://www.cbsa-asfc.gc.ca/data/cbsa-offices-services-bureaux-asfc-en.json) and [service dictionary](https://www.cbsa-asfc.gc.ca/data/data-dictionary-dictionnaire-donnees-en.xlsx). Its JSON resource was first published July 24, 2026. In the December 18, 2026 snapshot, 1,086 service locations include 137 without operating hours. The source references an unlabelled service ID 24 at 44 locations. We keep the original number and show the missing label explicitly. Service and office IDs are separate. Neither identifies a monthly wait record. No email addresses or phone fields are imported.

Run `python3 scripts/refresh_offices.py` to download the CBSA office directory. Review the updated `data/offices.json`, run the normal checks and publish `main`. This is a separate manual snapshot from the 30-minute wait-time collector. Individual office pages show the retrieval date and link to the current CBSA record.

## Sources and interpretation

All CBSA wait measurements describe traffic entering Canada. Peace Arch is called Douglas in the feed; Sumas is Abbotsford-Huntingdon. U.S.-bound conditions are not mixed into these figures.

The original daily lookup sample covers October–December 2019. It can describe that historical period, not predict today’s quietest hour. The newer April 2019–October 2025 file contains monthly service-standard percentages, not minute waits.

The official dictionary defines No delay as five minutes or less. Its interval is preserved as 0–5 minutes; medians and 90th percentiles have lower/upper bounds. Closed, missing and conflicting duplicate reports are excluded rather than treated as zero.

Numeric waits can be supplied in minutes or as hours and minutes: `1 hour, 5 minutes` is stored as 65 minutes with the original source wording retained. Unknown formats, invalid minute components and waits longer than 24 hours fail validation.

The current feed is scheduled for a check every 30 minutes. A stalled connection to the small current CSV times out after 15 seconds. The collector can retry after waits of 5, 15, 30 and 60 seconds. Partial HTTP responses and short downloads cannot replace the last good report. The run log shows the failure type and retry timing. Unchanged report timestamps are not counted as new observations. Each crossing’s source timestamp and supplied timezone offset remain visible; retrieval time is not report time.

## Rechecking saved reports

Each offline build reads every dated capture and verifies its SHA-256, record count, order in time and crossing/report keys. Every collected report must appear in a capture and its latest fields must agree. Missing files, duplicate keys or changed reported values stop publication. Changing row order alone adds or removes no reports. This check cannot detect a crossing CBSA never included.

The [audit totals](https://coolcode.ca/borderpulse/data/reconciliation.json) count all input rows, repeated reports and distinct report IDs. An ID pairs a crossing and the time CBSA reported. A newer report replaces an earlier one in the feed while both stay in the archive. The site uses the first capture time for visibility and shows corrections only from the capture that first contained them.

On 25 November 2026 at 08:00 UTC the feed expanded from four crossings to 29. The four existing reports gained fields, including commercial waits. The [published index](https://coolcode.ca/borderpulse/data/history.json) and the site show 25 additions, four changes and zero removals. The original compressed download still contains the mistaken comparison. The build reconstructs affected totals and examples from the records in both captures, leaving original downloads and checksums intact.

## Collection and archive

Schedule: **Every 30 minutes** (`7,37 * * * *`, UTC). GitHub schedules are best effort. Scheduled and manual runs collect, validate, commit dated snapshots and deploy. A push collects if no saved dataset exists or the collection inputs listed in the workflow’s **Detect collection changes** step changed. Other pushes rebuild the saved dataset offline.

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

In [web/settings.json](web/settings.json), each list in `comparison_groups` is a set of example crossings. The first available alternative to A becomes B. Every reporting crossing remains selectable, including those outside the examples. `offices` pairs reviewed crossing IDs with the office numbers in [data/offices.json](data/offices.json). For an ambiguous site, leave the key out to link the searchable directory. Run the model tests and browser checks below after changing either list. A push changing that settings file or the browser smoke test also runs the ordinary source collector.

The road illustration is decorative. Barlow Semi Condensed, DM Sans and IBM Plex Mono are served locally with their OFL notices in [web/fonts](web/fonts).

Edit `web/settings.json`: `aliases` provides stable IDs/labels for renamed crossings, `favourites` sets optional starting preferences, `stale_report_minutes` controls the age warning, and `minimum_feed_rows` is a truncation guard, not a fixed coverage count. The parser accepts any additional valid national source row without changing this file. Add an alias for a source rename to preserve its historical identity.

Run `python3 scripts/collect.py` or manually run **Data · Collect, check and publish** (`pages.yml`) to check the current national feed. Routine half-hour runs download only that small feed; they retain the dated historical baseline instead of redownloading several historical files every poll. `python3 scripts/collect.py --refresh-history` explicitly rebuilds the historical baseline from the original sources. This updates only the separate four-crossing BC sample used in Detailed records. The national archival tabs have their own import instructions above. Run the tests and build commands above, then push to `main` for publication. `web/config.mjs` controls the explorer's default crossing and displayed facets; a code-only edit does not assert a new source date. Asset URLs carry a common content revision so browser caches cannot mix code from different releases.
