import base64
import json
import shutil
from pathlib import Path

source = Path(__file__).resolve().parent
output = source.parent / "www"
art = output / "art"
art.mkdir(parents=True, exist_ok=True)

sprites = json.loads((source / "sprites50.json").read_text())
for tank, views in sprites.items():
    for view, uri in views.items():
        header, encoded = uri.split(",", 1)
        if header != "data:image/webp;base64":
            raise ValueError(f"Unknown sprite format for {tank}/{view}")
        target = art / f"{tank}-{view}.webp"
        target.write_bytes(base64.b64decode(encoded, validate=True))
        views[view] = target.relative_to(output).as_posix()

assets = {}
for path in sorted((source / "assets").iterdir()):
    if path.suffix in (".mp3", ".webp"):
        target = art / path.name
        shutil.copyfile(path, target)
        assets[path.stem] = target.relative_to(output).as_posix()

page = (source / "shell.html").read_text()
page = page.replace("/*SPRITES*/", json.dumps(sprites)).replace("/*ASSETS*/", json.dumps(assets))
page = page.replace("/*GAME*/", (source / "game.js").read_text())
(output / "index.html").write_text(page)
shutil.copytree(source / "music", output / "music", dirs_exist_ok=True)
print(f"Game entry page: {(output / 'index.html').stat().st_size:,} bytes")
