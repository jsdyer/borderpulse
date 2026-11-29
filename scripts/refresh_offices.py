#!/usr/bin/env python3
"""Import the CBSA directory separately from wait-time observations."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
URL = "https://www.cbsa-asfc.gc.ca/data/cbsa-offices-services-bureaux-asfc-en.json"
SOURCE = "https://www.cbsa-asfc.gc.ca/do-rb/menu-eng.html"


def refresh(path=None):
    if path:
        raw = Path(path).read_bytes()
    else:
        request = urllib.request.Request(URL, headers={"User-Agent": "CoolCode.ca CBSA office directory"})
        with urllib.request.urlopen(request, timeout=90) as response:
            raw = response.read()
    data = json.loads(raw)
    service_names = {row["number"]: row["name"] for row in data["services"]}
    offices = []
    for row in data["offices"]:
        number = str(row.get("number", ""))
        if not number.isascii() or not number.isdigit() or not row.get("name"):
            raise ValueError("The CBSA file contains an invalid office identifier")
        addresses = [address for address in row.get("address", []) if address.get("type") == "PHYSICAL"]
        address = addresses[0] if addresses else {}
        schedules = []
        for entry in row.get("hours", []):
            times = []
            for hours in entry.get("officeHours", []):
                label = (hours.get("labelEn") or "").replace("\n", " ").strip()
                value = hours.get("customEn") or "–".join(x for x in [hours.get("start"), hours.get("end")] if x)
                times.append(" ".join(x for x in [label, value] if x))
            schedules.append({"service": entry.get("labelEn", ""), "description": entry.get("descriptionEn", ""), "hours": times})
        offices.append({"number": number, "name": row["name"], "province": row.get("province", ""), "city": address.get("cityEn", ""), "address": address.get("streetEn1", ""), "schedules": schedules, "services": [service_names.get(key, str(key)) for key in row.get("services", [])]})
    if len(offices) < 900 or len({office["number"] for office in offices}) != len(offices):
        raise ValueError("The CBSA directory is incomplete or has duplicate offices")
    target = ROOT / "data/offices.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = {"source": SOURCE, "retrieved": datetime.now(timezone.utc).date().isoformat(), "offices": offices}
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=target.parent, delete=False) as handle:
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"))
        temporary = Path(handle.name)
    temporary.replace(target)
    print(f"Saved {len(offices)} CBSA offices and service locations")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", help="Use a downloaded CBSA JSON file")
    refresh(parser.parse_args().file)
