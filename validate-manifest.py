import json
from pathlib import Path

root = Path(__file__).parent
manifest = json.loads((root / "index.json").read_text(encoding="utf-8"))
assert isinstance(manifest.get("sources"), list) and manifest["sources"]
for source in manifest["sources"]:
    for key in ("id", "name", "version", "type", "lang", "file"):
        assert source.get(key), f"Missing {key}: {source}"
    assert (root / source["file"]).is_file(), f"Missing provider file: {source['file']}"
print("Manifest OK")
