from shell import *
from screens.states import states

def draw():
    render(False)
    export()

def render(phone):
    for key,state in states.items():
        slug=('phone-' if phone else '')+key
        root=Board((state['title'] or state['turn'])+' · '+slug,slug,
                   390 if phone else 1200,(1250 if key in ('about','shared') else 924 if key.removeprefix('free-') in ('home','online','solo','create','online-join') or len(state['actions'])>=4 and state.get('field') else 844) if phone else 800,
                   fill=EIXO['panel' if phone else 'page'])
        layout(root,key,state,phone)

def export():
    from pathlib import Path
    import json
    source=Path('screens/template.html').read_text()
    import subprocess
    about=subprocess.check_output(['bun','-e','import {aboutMarkup} from "../src/about.js"; process.stdout.write(aboutMarkup)'],text=True).replace('href="./" data-action="home"','href="#home"').replace('id="share"','data-go="shared"')
    source=source.replace('/*ABOUT*/',json.dumps(about))
    palette=''.join(f'--{k}:{v};' for k,v in EIXO.items())
    data=json.dumps([states,pieces,extras,auto],ensure_ascii=False)
    trainer=subprocess.check_output(['bun','build','screens/preview.js','--format=iife','--minify'],text=True)
    source=source.replace('/*TRAINER*/',trainer).replace('/*STYLE*/',Path('../src/styles.css').read_text())
    Path('eixo.html').write_text(source.replace('/*DATA*/',data).replace('/*COLORS*/',palette))
