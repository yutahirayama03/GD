from pathlib import Path
from base64 import b64encode
from json import dumps
import subprocess
import os
os.chdir(Path(__file__).resolve().parent / "src")
def read(path):return Path(path).read_text(encoding='utf-8')
def inline(path):return b64encode(Path(path).read_bytes()).decode()
html=read('template.html')
for key,path in [('game','game.js'),('style','style.css'),('logo','logo.svg'),('numbers','numbers.svg')]:
    html=html.replace('{{'+key+'}}',read(path))
html=html.replace("{{cues}}",read("sound/cues.json"))
Path('chars.txt').write_text(html,encoding='utf-8')
for name in ['pixel','dela','zen']:
    subprocess.run(['pyftsubset',name+'.ttf','--text-file=chars.txt','--unicodes=U+0020-007E','--flavor=woff','--output-file='+name+'.woff'],check=True)
    html=html.replace('{{'+name+'}}',inline(name+'.woff'))
html=html.replace("{{songs}}",dumps({p.stem:inline(p) for p in Path("sound").glob("*.mp3")}))
assets={p.stem:'data:image/webp;base64,'+inline(p) for p in Path('assets').glob('*.webp')}
html=html.replace('{{assets}}',dumps(assets)).replace('{{licenses}}','\n'.join(read(p) for p in Path('.').glob('*.license')))
Path('../index.html').write_text(html,encoding='utf-8')
