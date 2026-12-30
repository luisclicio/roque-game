from pathlib import Path
import subprocess
import json
from core import *
from icons import _transform
from screens.art import pieces,extras
from screens.states import initial,move,matrix
from tokens import EIXO

symbols=json.loads(Path('screens/eixo/icons.json').read_text())
from screens.eixo.flows import frames,validate
validate(symbols)

def draw():
    render(False)
    source=Path('screens/eixo')
    js=subprocess.check_output(['bun','build',str(source/'preview.js'),'--format=iife','--minify'],text=True)
    css=Path('../src/styles.css').read_text()+ (source/'preview.css').read_text()
    scenarios={key:frame for key,frame in frames.items() if frame['group'] in ('Convite e resposta','Rede e recuperação','Partida em rede')}
    js='window.scenarios='+json.dumps(scenarios,ensure_ascii=False)+';'+js
    Path('eixo.html').write_text('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Roque · Eixo</title><style>'+css+'</style><body><main></main><script>'+js+'</script></body></html>')

def render(phone):
    prefix='phone-' if phone else ''
    for key,state in frames.items():
        _,bg,ink,dim,lime,light,dark,line,black,danger=EIXO.values()
        if state.get('contrast'):
            light,dark=ink,'#70868f'
        title,body,actions=state['title'],state['body'],state['actions']
        match=state.get('match')
        flip=state.get('flip',False)
        group=state['group']
        practice=group=='Treino'
        show_board=not phone or match or practice or key in ['home','saved','friends','create','solo','installed','dismissed']
        w=390 if phone else 1280
        d=(366 if match or practice else 256) if phone else 572
        x=(w-d)/2 if phone else 98
        y=(126 if match else 92) if phone else 148
        a,l=(20,350) if phone else (824,376)
        if key=='manual-install':
            body='Toque em Compartilhar e depois em Adicionar à Tela de Início.' if phone else 'Procure Instalar no menu do navegador.'
        desc=80 if len(body)>88 else 62 if len(body)>53 else 46
        field=state.get('field')
        media=state.get('qr') or state.get('scan')
        media_height=300 if state.get("large") else 174
        spacing=53 if phone else 60
        extra=(58 if field else 0)+(media_height if media else 0)+len(state.get('steps',[]))*60
        needed=58+desc+extra+spacing*len(actions)
        b=(y+d+(56 if match else 20) if show_board else 105) if phone else max(122,(850-needed)/2)
        h=max(844 if phone else 800,b+needed+20)
        if key=='home':h=844 if phone else 800
        pos=state.get('pos',initial)
        root=Board(title+' · '+prefix+key,prefix+key,w,h,fill=bg)
        def box(x,y,width,height,fill=None,r=0,stroke=None):
            return F(root,'Área',absolute=True,x=x,y=y,w=width,h=height,fill=fill,r=r,stroke=stroke,sw=1,row=True,align='center',cross='center')
        def label(x,y,width,height,text,size=16,color=ink,weight='m',align='left'):
            node=box(x,y,width,height)
            T(node,text,size,weight,color,fw=True,align=align,lh='125%')
            return node
        def go(node,dest):
            link(node,'back' if dest=='back' else prefix+dest)
        def icon(x,y,size,path,c,fill=None,sw=2.4):
            v=F(root,'Peça',absolute=True,x=x,y=y,w=size,h=size)
            S.node('vector',v,'Traço',dict(fill=fill,stroke=c,strokeWidth=sw*size/48,cap='round',join='round'),x=0,y=0,path=_transform(path,size/48,0,0))
        def symbol(name,x,y,color,size=20):
            path=_transform(symbols[name],2,0,0)
            icon(x,y,size,path,color,None,3.5)
        margin=18 if phone else 64
        offset=0 if key=='home' else 36
        if offset:
            symbol('back',margin,22,dim,24)
            go(box(margin-6,10,40,46),'back')
        for i in range(4): box(offset+margin+i%2*13,22+i//2*13,11,11,lime if i<3 else ink,2 if i<3 else 6)
        label(offset+margin+34,12,99,44,'Roque',23,ink,'b')
        if key!='home':go(box(offset+margin,12,125,44),'home')
        if state.get('progress'):
            label(w-margin-182,12,182,44,state['progress'],14,lime,'s','right')
        else:
            symbol('settings',w-margin-29,21,dim,24)
            go(box(w-margin-39,11,44,44),'settings' if not key.startswith('settings') else 'back')
        box(margin,68,w-2*margin,1,line)
        if match:
            label(x,y-50,d,46,('Oponente' if state.get('pair') else 'Computador')+('  ·  Brancas' if flip else '  ·  Pretas'),15)
            label(x,y+d+4,d,46,'Você  ·  '+('Pretas' if flip else 'Brancas'),15)
            if state.get('taken'):
                label(x+d-130,y+d+4,130,46,'Peão  +1',14,lime,'s','right')
        if not phone:box(752,110,1,h-160,line)
        label(a,b,l,46,title,22 if len(title)>23 else 25 if phone else 28,danger if state.get('error') else ink,'b')
        label(a,b+44,l,desc,body,15,dim)
        top=b+desc+58
        for mark,step in state.get('steps',[]):
            symbol(mark,a,top+18,lime,20)
            label(a+34,top,l-34,58,step,14,ink)
            top+=60
        if state.get('scan'):
            box(a,top,l,154,black,12,line)
            box(a+l/2-61,top+16,122,122,None,12,lime)
            symbol('qr',a+l/2-22,top+55,dim,44)
            top+=174
        if state.get('qr'):
            size=9 if state.get("large") else 5
            m=len(matrix)*size
            left=a+(l-m)/2
            box(left,top,m,m,ink,6)
            for row,bits in enumerate(matrix):
                for col,bit in enumerate(bits):
                    if bit:box(left+col*size,top+row*size,size,size,black)
            if state.get('zoom'): go(box(left,top,m,m),state['zoom'])
            top+=media_height
        if field:
            box(a,top,l,46,black,9,danger if state.get('error') else line)
            label(a+12,top,l-24,46,field,14,ink)
            top+=58
        if key=='home':
            hints=['Na mesma rede ou pela internet','Escolha a cor e a dificuldade','Treine com exercícios guiados']
            for j,(text,dest,mark) in enumerate(actions[:3]):
                z=top+j*(78 if phone else 96)
                height=68 if phone else 82
                box(a,z,l,height,line if j else lime,12)
                symbol(['players','cpu','learn'][j],a+15,z+height/2-12,lime if j else black,24)
                label(a+52,z+7,l-86,28,text,16,ink if j else black,'s')
                label(a+52,z+32,l-80,24,hints[j],13,dim if j else black)
                symbol('next',a+l-32,z+height/2-10,ink if j else black)
                go(box(a,z,l,height),dest)
            foot=top+(248 if phone else 306)
            box(a,foot,l,1,line)
            for dx,name,dest,mark in [(0,'Minhas partidas','empty','history'),(l-187,'Instalar','install','install'),(l-72,'Sobre','about','info')]:
                symbol(mark,a+dx,foot+18,dim,17)
                go(label(a+dx+22,foot+6,125 if not dx else 60,42,name,13,dim),dest)
        for j,(text,dest,mark) in enumerate([] if key=='home' else actions):
            active=j==state.get('primary',0)
            z=top+j*spacing
            box(a,z,l,46 if phone else 52,lime if active else bg,12,None if active else line)
            symbol(mark,a+16,z+(13 if phone else 16),black if active else ink)
            label(a+48,z,l-58,46 if phone else 52,text,15,black if active else ink,'s')
            go(box(a,z,l,46 if phone else 52),dest)
        if not show_board:continue
        white=ink
        accent=lime
        n=d/8
        for z in range(64):
            i=63-z if flip else z
            p=pos[i]
            a,b=z%8,z//8
            u,v=x+a*n,y+b*n
            color=danger if i==state.get('warning') else accent if i in state.get('hot',[]) else dark if (a+b)%2 else light
            box(u,v,n+.1,n+.1,color)
            if p!=' ':
                main,detail=pieces[p.lower()]
                args=(u+.08*n,v+.06*n,.84*n)
                if p.lower() in extras: icon(*args,extras[p.lower()],black,None,4.2)
                icon(*args,main,black,white if p.isupper() else black,2)
                icon(*args,detail,black if p.isupper() else light,None,1.7)
            if not a and state.get('coords',True): label(u+2,v+1,11,12,str(8-i//8),9 if phone else 11,black,'s')
            if b==7 and state.get('coords',True): label(u+n-10,v+n-14,10,12,'abcdefgh'[i%8],9 if phone else 11,black,'s')
            if i in state.get('dots',[]) and p==' ': box(u+n*.39,v+n*.39,n*.22,n*.22,black,n*.11)
            if i in (state.get('focus'),state.get('ring')) or (p!=' ' and i in state.get('dots',[])):
                F(root,'Toque aqui',absolute=True,x=u+2,y=v+2,w=n-4,h=n-4,r=n/2,stroke=black,sw=3)
                F(root,'Contorno',absolute=True,x=u+4,y=v+4,w=n-8,h=n-8,r=n/2,stroke=accent,sw=2)
            if i in state.get('targets',{}):
                go(box(u,v,n,n),state['targets'][i])
