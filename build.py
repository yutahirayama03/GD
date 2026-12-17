"""Build the game from src/.

index.html            web build: images, sounds and fonts load as separate files
GD-Battle-Royale.html standalone build: everything inlined, plays offline from one file
"""
from pathlib import Path
from base64 import b64encode
from json import dumps
import subprocess
import sys
import os

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT / "src")


def read(path):
    return Path(path).read_text(encoding='utf-8')


def inline(path):
    return b64encode(Path(path).read_bytes()).decode()


FONTS = ['pixel', 'dela', 'zen']
images = sorted(Path('assets').glob('*.webp'))
sounds = sorted(Path('sound').glob('*.mp3'))

html = read('template.html')
for key, path in [
    ('game', 'game.js'), ('style', 'style.css'), ('mobile', 'mobile.css'),
    ('events', 'events.css'), ('finale', 'finale.css'),
    ('logo', 'logo.svg'), ('numbers', 'numbers.svg'),
]:
    html = html.replace('{{' + key + '}}', read(path))
html = html.replace("{{cues}}", read("sound/cues.json"))
html = html.replace('{{licenses}}', '\n'.join(read(p) for p in sorted(Path('.').glob('*.license'))))

# Subset the fonts to the characters the page uses.
Path('chars.txt').write_text(html, encoding='utf-8')
Path('fonts').mkdir(exist_ok=True)
for name in FONTS:
    subprocess.run([sys.executable, '-m', 'fontTools.subset', name + '.ttf', '--text-file=chars.txt',
                    '--unicodes=U+0020-007E', '--flavor=woff2', '--output-file=fonts/' + name + '.woff2'], check=True)


def page(standalone):
    out = html
    for name in FONTS:
        src = ('data:font/woff2;base64,' + inline('fonts/' + name + '.woff2')) if standalone else 'src/fonts/' + name + '.woff2'
        out = out.replace('{{' + name + '}}', 'url(' + src + ') format("woff2")')
    if standalone:
        out = out.replace('{{preload}}\n', '')
        art = {p.stem: 'data:image/webp;base64,' + inline(p) for p in images}
        songs = {p.stem: inline(p) for p in sounds}
    else:
        out = out.replace('{{preload}}', '\n'.join(
            f'<link rel="preload" href="src/fonts/{n}.woff2" as="font" type="font/woff2" crossorigin>' for n in FONTS))
        art = {p.stem: 'src/' + p.as_posix() for p in images}
        songs = {p.stem: 'src/' + p.as_posix() for p in sounds}
    return out.replace('{{assets}}', dumps(art)).replace('{{songs}}', dumps(songs))


(ROOT / 'index.html').write_text(page(False), encoding='utf-8')
(ROOT / 'GD-Battle-Royale.html').write_text(page(True), encoding='utf-8')
