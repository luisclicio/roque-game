"""Check both rendered sizes and walk every flow from its configured entry."""
import json
import struct
from pathlib import Path

studio = Path(__file__).resolve().parents[2]
html = (studio / "telas.html").read_text()
data, _ = json.JSONDecoder().raw_decode(html.split("const frames=", 1)[1])
entries = json.loads((studio / "config.json").read_text())["flows"]
pending = [flow["start"] for flow in entries]
seen = set()
while pending:
    slug = pending.pop()
    if slug in seen:
        continue
    seen.add(slug)
    frame = data[slug]
    phone = slug.startswith("phone-")
    twin = slug.removeprefix("phone-") if phone else "phone-" + slug
    assert frame["actions"] == data[twin]["actions"], slug
    with (studio / frame["image"]).open("rb") as png:
        header = png.read(24)
    assert header[:8] == b"\x89PNG\r\n\x1a\n", slug
    assert struct.unpack(">II",header[16:24]) == (frame["width"],frame["height"]),slug
    for target, label, x, y, width, height in frame["links"]:
        assert label and width>0 and height>0, slug
        assert 0<=x<=frame["width"]-width and 0<=y<=frame["height"]-height,slug
        if target != "back":
            assert target.startswith("phone-")==phone, (slug,target)
            pending.append(target)
assert not set(data)-seen, sorted(set(data)-seen)
print(f"{len(entries)} entry points, {len(seen)} reachable frames, all images verified")
