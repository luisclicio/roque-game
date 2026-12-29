"""Map the renderer's actual hit areas onto the exported boards."""
import json
from pathlib import Path
from core import S
from screens.eixo.flows import frames


def export():
    data = {}
    roots = {}
    for slug, info in S.frames.items():
        key = slug.removeprefix("phone-")
        if key not in frames:
            continue
        frame = frames[key]
        roots[info["id"]] = slug
        data[slug] = {
            "title": frame["title"],
            "group": frame["group"],
            "body": frame["body"],
            "progress": frame.get("progress"),
            "actions": [label for label, _, _ in frame["actions"]],
            "width": info["w"], "height": info["h"],
            "image": f'previews/{info["page"]}/{slug}.png',
            "links": [],
        }
    nodes = {node["id"]: node for page in S.pages for node in page["nodes"]}
    for node_id, target in S.direct:
        node = nodes[node_id]
        slug = roots[node["parent"]]
        item = data[slug]
        label = next((text for text, dest, _ in frames[slug.removeprefix("phone-")]["actions"]
                      if dest == target.removeprefix("phone-")), None)
        if not label:
            label = "Voltar" if target == "back" else data[target]["title"]
        item["links"].append([target,label,*[node[k] for k in ("x","y","w","h")]])
    assert len(data) == 2 * len(frames)
    for slug,item in data.items():
        assert item["links"], slug
        for target,_,x,y,w,h in item["links"]:
            assert 0 <= x <= item["width"]-w and 0 <= y <= item["height"]-h,(slug,target)
            assert target == "back" or target in data, (slug,target)
    template=Path("screens/eixo/gallery.html").read_text()
    Path("telas.html").write_text(template.replace("/*FRAMES*/",json.dumps(data,ensure_ascii=False,separators=(',',':'))))
