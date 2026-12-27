"""Render the opening comparison from retained, reconciled CBSA traveller reports."""
from datetime import date, datetime, time
from html import escape
import json
import re

DEFAULT_DRIVE = 10


def comparison(spec, records, files):
    """Keep only exact waits paired by report time, zone and archive capture."""
    day = date.fromisoformat(spec["day"])
    times, crossings = spec["times"], spec["crossings"]
    if (len(crossings) != 2 or len(set(crossings)) != 2 or len(times) < 2
            or sorted(set(times)) != times or spec["selected"] not in times):
        raise ValueError("Select two different crossings and ordered local times")
    pairs = []
    zone = None
    for clock in times:
        if time.fromisoformat(clock).strftime("%H:%M") != clock:
            raise ValueError("Expected HH:MM local report times")
        rows = []
        for crossing in crossings:
            matches = records.get((crossing, f"{day} {clock}"), [])
            if len(matches) != 1:
                raise ValueError(f"Missing or ambiguous report for {crossing} at {day} {clock}")
            row = matches[0]
            if (row["status"] != "numeric" or type(row["lower"]) is not int
                    or row["lower"] < 0 or row["lower"] != row["upper"] or row.get("earlier_versions")):
                raise ValueError("Only use exact, unrevised traveller waits in the replay")
            zone = zone or row["reported_zone"]
            if not zone or row["reported_zone"] != zone:
                raise ValueError("Mismatched report time zones")
            rows.append(row)
        a, b = rows
        if a["reported_at"] != b["reported_at"] or a["first_seen"] != b["first_seen"]:
            raise ValueError("Choose reports from the same instant and capture")
        names = [r["crossing_name"].split(" (")[0] for r in rows]
        values = [r["lower"] for r in rows]
        gap = abs(values[0] - values[1])
        summary = (f"The wait at {names[values.index(min(values))]} was {gap} min shorter."
                   if gap else f"Both crossings reported {values[0]} min.")
        if pairs:
            last = pairs[-1]
            previous = last["values"][0] - last["values"][1]
            current = values[0] - values[1]
            if previous * current < 0:
                start = datetime.combine(day, time.fromisoformat(last["clock"]))
                end = datetime.combine(day, time.fromisoformat(clock))
                minutes = (end - start).seconds // 60
                duration = f"{minutes} minutes" if minutes % 60 else f"{minutes // 60} hours"
                if minutes == 60:
                    duration = "an hour"
                elif minutes == 1:
                    duration = "one minute"
                direction = ("longer", "shorter") if current < 0 else ("shorter", "longer")
                summary = (f"In {duration}, the wait at {names[0]} went from {abs(previous)} min "
                           f"{direction[0]} to {gap} min {direction[1]}.")
        pairs.append(dict(clock=clock, values=values, summary=summary, names=names,
                          sources=[r["source_name"] for r in rows], file=files[a["first_seen"]]))
    return day, zone, pairs


def render_example(spec, records, files, first):
    day, zone, pairs = comparison(spec, records, files)
    key, names = spec["id"], pairs[0]["names"]
    limit = max(1, max(max(p["values"]) for p in pairs))
    rows, proof = [], []
    for pair in pairs:
        clock = pair["clock"]
        at = clock.replace(":", "")
        a, b = pair["values"]
        active = clock == spec["selected"]
        if active:
            selected = escape(pair["summary"])
            share = f"?replay={key}&amp;at={at}#replay"
            total = a + DEFAULT_DRIVE
            delta = b - total
            verdict = (f'{abs(delta)} min {"faster" if delta > 0 else "slower"} via {escape(names[0])}'
                       if delta else "Same time either way")
            equation = (f'{a} min wait + {DEFAULT_DRIVE} min drive = {total} min '
                        f'vs {b} min at {escape(names[1])}.')
        labels = [f"{escape(name)} {value} min" for name, value in zip(pair["names"], pair["values"])]
        rows.append(f'''<button type="button" class="rp-row" data-at="{at}" data-summary="{escape(pair["summary"])}"
 data-left="{a}" data-right="{b}" aria-label="{clock}, {labels[0]}, {labels[1]}" aria-pressed="{str(active).lower()}">
 <span>{a}</span><i style="--length:{100*a/limit:.4f}%"></i>
 <b>{clock}</b>
 <i style="--length:{100*b/limit:.4f}%"></i><span>{b}</span>
</button>''')
        proof.append(f'<li><a href="./{escape(pair["file"])}" download>{clock} · {a} and {b} min (gzip)</a></li>')
    evidence = " and ".join(
        f'<a href="?crossing={escape(crossing)}&amp;day={day}#quick">{escape(name)}</a>'
        for crossing, name in zip(spec["crossings"], pairs[0]["sources"])
    )
    return f'''<div class="rp-example" style="--digits:{max(2,len(str(limit)))}ch" data-replay="{key}" data-start="{spec["selected"].replace(":", "")}"{"" if first else " hidden"}>
<p class="rp-date">{day.strftime("%b")} {day.day}, {day.year} · <span>{spec["selected"]}</span> {escape(zone)} · Traveller waits (min)</p>
<div class="rp-plan" role="status" aria-atomic="true">
<h2>{verdict}</h2>
<p>{equation.replace(" min", "&nbsp;min")}</p>
</div>
<label class="rp-drive"><span>Extra drive to {escape(names[0])}</span>
<input type="number" value="{DEFAULT_DRIVE}" min="0" max="1440" step="1" inputmode="numeric" autocomplete="off"> min</label>
<div class="rp-head"><span>{escape(names[0])}</span><b>Pick a time</b><span>{escape(names[1])}</span></div>
<div role="group" aria-label="Choose a local report time">{''.join(rows)}</div>
<p class="rp-result">{selected}</p>
<div class="rp-links">
<details><summary>Check the reports</summary>
<p>What if the drive to {escape(names[0])} took longer? Add your extra minutes to its reported wait and compare with {escape(names[1])} at the same time. The drive is an example and stays in this tab. Shared links use {DEFAULT_DRIVE} minutes.</p>
<p>Bars show only reported traveller waits entering Canada. They exclude driving and approach queues. A switch compares the selected row with the row above it. These selected reports cannot predict what the line will be like when you arrive.</p>
<p>Find {evidence} on {day} at the printed local times ({escape(zone)}). Each saved national capture lists the two offices under <code>source_name</code>. Compare traveller <code>raw</code> values in that order. Convert hours to minutes.</p>
<ul>{''.join(proof)}</ul>
<p><a href="./data/observations.json">Saved reports</a> · <a href="https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv">CBSA rolling CSV</a> (changes throughout the day). Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a>.</p>
</details>
<a class="rp-share" href="{share}">Link to this time</a>
</div></div>'''


def render_replays(specs, observations, history):
    records = {}
    for row in observations:
        records.setdefault((row["crossing"], row["local_time"]), []).append(row)
    files = {item["captured_at"]: item["file"] for item in history}
    keys = [spec["id"] for spec in specs]
    if not keys or len(set(keys)) != len(keys) or any(not re.fullmatch(r"[a-z0-9-]+", k) for k in keys):
        raise ValueError("Expected unique replay identifiers")
    options = "".join(f'<option value="{spec["id"]}">{escape(spec["label"])}</option>' for spec in specs)
    examples = "".join(render_example(spec, records, files, i == 0) for i, spec in enumerate(specs))
    return f'''<section id="replay" aria-label="Compare a detour with archived traveller waits">
<div class="rp-controls"><span>CBSA ARCHIVE</span><select aria-label="Choose a crossing pair from the archive" id="rp-place">{options}</select></div>
{examples}
</section>'''


def publish_replays(stage, observations):
    history = json.loads((stage / "data/history.json").read_text())
    specs = json.loads((stage / "replays.json").read_text())
    index = stage / "index.html"
    index.write_text(index.read_text().replace("<!-- REPLAYS -->", render_replays(specs, observations, history)))
