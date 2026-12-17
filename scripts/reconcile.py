"""Replay the retained national reports and verify the daily lookup against them."""
import gzip
import json
import re

from common import changes, sha, validate


def digest_of(rows):
    return sha(json.dumps(rows, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode())


def read_capture(root, entry):
    name = entry['file']
    if not re.fullmatch(r'archive/\d{4}-\d{2}/\d{8}T\d{6}Z-[a-f0-9]{12}\.json\.gz', name):
        raise ValueError('Unrecognized archive path')
    path = root / name
    if not path.is_file() or path.is_symlink():
        raise ValueError('Missing capture ' + name)
    raw = gzip.decompress(path.read_bytes())
    if sha(raw) != entry['sha256']:
        raise ValueError('Capture checksum mismatch ' + name)
    data = validate(json.loads(raw))
    rows = data['records']
    digest = digest_of(rows)
    if (len(rows) != entry['count'] or data['captured_at'] != entry['captured_at']
            or digest != data['records_sha256'] or digest[:12] != name[-20:-8]):
        raise ValueError('Capture metadata or record checksum mismatch ' + name)
    if len({r['crossing'] for r in rows}) != len(rows):
        raise ValueError('Duplicate crossing in ' + name)
    for row in rows:
        if row['id'] != f"Current report:{row['crossing']}:{row['reported_at']}":
            raise ValueError('Report identity mismatch in ' + name)
    return rows, data.get("changes")


def replay(root, current, history, observations):
    files = {p.relative_to(root).as_posix() for p in (root / 'archive').rglob('*.json.gz')}
    if not history or files != {h['file'] for h in history}:
        raise ValueError('Archive files and index disagree')
    latest, first, earlier = {}, {}, {}
    corrected = []
    previous, prior_stamp, processed = {}, '', 0
    for entry in history:
        stamp = entry['captured_at']
        if stamp <= prior_stamp:
            raise ValueError('Out of order or repeated capture ' + stamp)
        rows, archived_delta = read_capture(root, entry)
        batch = {r['id']: r for r in rows}
        # Compare the report identity and fields, independent of export order.
        delta = dict(initial=not previous, added=len(batch.keys() - previous.keys()),
                     removed=len(previous.keys() - batch.keys()),
                     changed=sum(batch[k] != previous[k] for k in batch.keys() & previous.keys()))
        verified = changes(list(previous.values()), rows)
        if any(verified[k] != v for k,v in delta.items()):
            raise ValueError('Computed change examples disagree with report keys ' + stamp)
        if archived_delta != verified or any(entry[k] != v for k, v in delta.items()):
            # Keep the raw .gz immutable. Replace totals and individual examples
            # in the built index so an old summary cannot mislabel a report.
            entry['verified_changes'] = verified
            corrected.append(dict(captured_at=stamp, original={k:entry[k] for k in delta}, verified=delta))
            entry.update(delta)
        for key, row in batch.items():
            first.setdefault(key, stamp)
            if key in latest and latest[key] != row:
                earlier.setdefault(key, []).append(dict(until=stamp, report=latest[key]))
            latest[key] = row
        processed += len(rows)
        previous, prior_stamp = batch, stamp

    if (current['captured_at'] != prior_stamp or current['records'] != rows
            or current['records_sha256'] != digest_of(rows) or current.get('changes') != archived_delta):
        raise ValueError('Latest feed does not match the last archived capture')
    if len(observations) != len(latest) or {r['id'] for r in observations} != latest.keys():
        raise ValueError('Missing, duplicate or extra collected report')
    for row in observations:
        key = row['id']
        if {k:v for k,v in row.items() if k != 'first_seen'} != latest[key]:
            raise ValueError('Collected report differs from the archive ' + key)
        # The pre-save clock can differ from the archive timestamp by a second.
        # Use the original capture as the exact visibility boundary on the site.
        row['first_seen'] = first[key]
        if key in earlier:
            row['earlier_versions'] = earlier[key]
    return dict(captured_at=prior_stamp, captures=len(history), rows=processed,
                unique_reports=len(latest), repeated_reports=processed-len(latest),
                changed_versions=sum(map(len, earlier.values())), corrected_comparisons=corrected)
