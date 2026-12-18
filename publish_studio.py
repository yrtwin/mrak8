"""Use the Studio entry for all showroom bookmarks. Keep shared walk assets."""
from pathlib import Path
import re
import sys


def publish(root, revision):
    root = Path(root)
    if not re.fullmatch('[a-z0-9]+', revision):
        raise ValueError('Invalid revision')
    room = root / 'storage08'
    studio = room / 'studio'
    for folder, files in [
        (studio, 'index.html world.js night.js dj.js fm.js fm08.glb fixtures.glb light.webp cement.webp floor.webp tv.js clips/feed.json'),
        (room / 'walk', 'room.glb hangers.glb rail.js ui.js three.module.min.js GLTFLoader.js'),
    ]:
        for name in files.split():
            if not (folder / name).stat().st_size:
                raise ValueError(name)
    for filename, token in [('world.js','prepareNight(loader)'), ('dj.js','studio/fm08.glb'), ('night.js','studio/fixtures.glb')]:
        if token not in (studio / filename).read_text(encoding='utf8'):
            raise ValueError(f'Check Studio integration in {filename}')
    for entry, target in [('index.html','storage08/studio/'), ('storage08/index.html','studio/'), ('storage08/walk/index.html','../studio/')]:
        url = target + '?rev=' + revision
        (root / entry).write_text(f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MRAK8 — STORAGE 08 / DJ Studio</title>
<link rel="canonical" href="https://yrtwin.github.io/mrak8/storage08/studio/">
<meta property="og:image" content="https://yrtwin.github.io/mrak8/site/assets/media/group-wide-1400.webp">
<style>body{{background:#090909;color:#f5f3ed;font:16px monospace;padding:6vw}}a{{color:inherit}}</style>
<script>location.replace("{url}"+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url={url}"></noscript>
</head><body><a href="{url}">MRAK8 / Войти в STORAGE 08 →</a></body></html>
''', encoding='utf8')
    # Keep one release identifier for the module graph and the scene models.
    for path in [studio / 'index.html', *studio.glob('*.js'), *[room / 'walk' / f for f in ('rail.js','beanie.js','patina.js','board.js','ui.js')]]:
        code = path.read_text(encoding='utf8')
        code = re.sub(r"""\.(?:js|css|glb|webp)(?:\?v=[\w.-]+)?(?=['"])""",
                      lambda m: m[0].split('?')[0] + '?v=' + revision, code)
        path.write_text(code, encoding='utf8')


if __name__ == '__main__':
    publish(sys.argv[1], sys.argv[2][:12])
