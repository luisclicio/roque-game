from core import *
from icons import _transform
from screens.art import pieces,extras
from screens.states import auto
from tokens import EIXO

def layout(root,key,state,phone):
    w=390 if phone else 1200
    s=1
    prefix='phone-' if phone else ''
    bg,panel,ink,dim,accent,light,dark,line,black,danger=EIXO.values()
    white=ink
    flip=state['flip']
    step=state.get('step')
    guide=state.get('guide')
    hint=state.get('hint')
    def go(node,dest):
        link(node,'back' if dest=='back' else prefix+dest)
    def box(x,y,a,h,color=None,r=0,stroke=None):
        return F(root,'Área',absolute=True,x=x*s,y=y*s,w=a*s,h=h*s,fill=color,r=r*s,stroke=stroke,sw=s,row=True,align='center',cross='center')
    def txt(x,y,a,h,t,z=16,c=ink,wt='m',align='left'):
        b=box(x,y,a,h)
        T(b,t,z*s,wt,c,fw=True,align=align,lh='115%')
        return b
    def icon(x,y,size,path,c,fill=None,sw=2.4):
        v=F(root,'Vetor',absolute=True,x=x*s,y=y*s,w=size*s,h=size*s)
        S.node('vector',v,'Traço',dict(fill=fill,stroke=c,strokeWidth=sw*size*s/48,cap='round',join='round'),x=0,y=0,path=_transform(path,size*s/48,0,0))
    def brand(x,y):
        for dx,dy in [(0,0),(13,0),(0,13)]:
            box(x+dx,y+dy,11,11,accent,2)
        box(x+13,y+13,11,11,ink,5.5)
        txt(x+34,y-6,86,36,'Roque',23,ink,'b')
    def network(x,y):
        if step or guide:
            txt(x-24,y-4,136,28,f'Treino · {step-1}/{state["total"]}' if step else f'Peças · {guide} de 6',14,accent,'s','center')
            return
        if key.endswith('solo'):
            txt(x+60,y-3,60,27,'Solo',14,dim,'s')
            return
        if key.removeprefix('free-').startswith('online'):
            txt(x+27,y-3,92,27,'Internet',14,dim,'s')
            return
        icon(x,y,21,'M5 18 Q24 2 43 18 M11 25 Q24 14 37 25 M18 32 Q24 27 30 32 M24 39 h0.1',accent,None,4)
        txt(x+27,y-3,92,27,'Rede local',14,dim,'s')
    def player(x,y,a,me):
        pale=me!=flip
        box(x,y,36,36,white if pale else black,18,line)
        c=black if pale else white
        icon(x+5,y+5,26,pieces['p'][0],c,c)
        txt(x+46,y,152,36,('Você · ' if me else '')+('Brancas' if pale else 'Pretas'),15,ink,'s')
        if me:
            box(x+a-86,y+3,86,30,danger if state['turn']=='Xeque' else accent,6)
            txt(x+a-86,y+3,86,30,state['turn'],14,black,'s','center')
            if key in auto: go(box(x+a-86,y,86,36),auto[key])
    def button(x,y,a,label,dest,primary):
        node=box(x,y,a,46,accent if primary else panel,10,None if primary else line)
        T(node,label,15,'s',black if primary else ink)
        go(node,dest)
    if key in ('about','shared'):
        a,l=(18,354) if phone else (140,400)
        box(0,0,w,1250 if phone else 800,panel)
        go(txt(a,30,160,44,'← Voltar ao jogo',15,accent),'home')
        brand(w-a-120,40)
        box(a,88,w-a*2,1,line)
        txt(a,120,l,52,'Sobre o Roque',32,ink,'b')
        txt(a,178,l,80,'Um jogo de xadrez para duas pessoas, sem relógio, anúncios ou cadastro. Os aparelhos trocam as jogadas diretamente.',15,dim)
        button(a,270,l,'Compartilhar o jogo' if key=='about' else 'Link do jogo copiado.','shared' if key=='about' else 'about',True)
        txt(a,340,l,32,'Por que Roque?',19,ink,'b')
        txt(a,378,l,82,'O roque é o único lance em que você move duas peças. O rei anda duas casas em direção à torre, e ela passa para o outro lado dele.',15,dim)
        txt(a,486,l,32,'Jogue no seu ritmo',19,ink,'b')
        txt(a,524,l,92,'Depois que o jogo estiver salvo neste aparelho, o treino e o guia funcionam sem internet. Para jogar a dois, os aparelhos precisam se comunicar.',15,dim)
        x,y=(18,632) if phone else (600,130)
        txt(x,y,300,38,'No tabuleiro',19,ink,'b')
        width=172 if phone else 224
        for i,(p,label,tip) in enumerate(zip('prbnqk',['Peão','Torre','Bispo','Cavalo','Dama','Rei'],['Avança reto e captura na diagonal.','Segue linhas e colunas.','Fica na mesma cor de casa.','Salta em L sobre outras peças.','Combina torre e bispo.','Move uma casa por vez.'])):
            u=x+i%2*(width+10)
            v=y+50+i//2*128
            box(u,v,width,118,line,10)
            icon(u+width/2-19,v+6,38,pieces[p][0],black,white)
            icon(u+width/2-19,v+6,38,pieces[p][1],black)
            if p in extras:icon(u+width/2-19,v+6,38,extras[p],white,None,4)
            txt(u,v+46,width,22,label,15,ink,'b','center')
            txt(u+8,v+69,width-16,40,tip,13,dim,'m','center')
        txt(x,y+444,300,32,'Quem fez',19,ink,'b')
        for i,t in enumerate(['Luís Clício · GitHub ↗','Código do jogo · Licença MIT ↗']):
            txt(x,y+490+i*44,320,40,t,15,accent)
        return
    if phone:
        x,y,d=12,134 if state['turn'] else 86,366
        brand(18,22)
        network(260,24)
        box(16,68,358,1,line)
    else:
        box(0,0,316,800,panel)
        box(315,0,1,800,line)
        brand(28,32)
        network(28,78)
        box(28,132,260,1,line)
        x,y,d=422,64,672
    if state.get('matrix'):
        matrix=state['matrix']
        size=10 if phone else 14
        width=len(matrix)*size
        left=(w-width)/2
        top=210 if phone else 182
        box(0,0,w,844 if phone else 800,panel)
        txt(left,top-110,width,38,state['title'],24,ink,'b','center')
        txt(left,top-74,width,68,state['body'],15,dim,'r','center')
        box(left,top,width,width,ink,8)
        for row,bits in enumerate(matrix):
            for col,bit in enumerate(bits):
                if bit: box(left+size*col,top+size*row,size,size,black)
        for j,(name,dest) in enumerate(state['actions']):
            button(left,top+width+18+j*54,width,name,dest,j==0 and len(state['actions'])>1)
        return
    if step:
        a,l=(16,358) if phone else (28,260)
        y=186 if phone else y
        top=76 if phone else 232
        txt(a,top,l,36,state['title'],22,ink,'b')
        txt(a,top+36,l,68,state['body'],15,ink,'r')
        taskY=778 if phone else 155
        box(a,taskY,l,44,black,8,line)
        txt(a+12,taskY,l-24,44,f"{step}. {state['exercise']}",15)
        helpY=560 if phone else 354
        box(a,helpY,l,102,line,10)
        txt(a+12,helpY+6,l-24,22,'Por que funcionou' if state.get('done') else 'Como jogar',14,accent,'s')
        txt(a+12,helpY+27,l-24,72,state['tip'],14,ink,'r')
        label='Mostrar jogada'
        if state.get('done'):
            label='Ver resposta das pretas' if state.get('reply') else 'Próximo exercício'
            if state['next']=='home': label='Concluir e jogar'
            if state['next']=='opening': label='Partida guiada'
        button(a,helpY+110,l,label,state['next'],True)
        button(a,helpY+163,l/2-4,'Ver peças','guide',False)
        button(a+l/2+4,helpY+163,l/2-4,'Sair','home',False)
    elif state['turn']:
        for me in [False,True]:
            player(16 if phone else 28,(514 if me else 84) if phone else (228 if me else 168),358 if phone else 260,me)
        a,b,l=(16,580,358) if phone else (28,324,260)
        b-=16
        if hint:
            box(a,b,l,76,line,10)
            txt(a+12,b+4,l-24,68,hint,14,ink)
            b+=90
        txt(a,b,150,28,'Jogadas',16,ink,'s')
        txt(a+l-100,b,100,28,'Sem guia' if state.get('free') else 'Com guia',14,dim,'m','right')
        moves=state['history']
        if not moves: txt(a,b+40,l,32,'Aguardando o primeiro lance.',15,dim)
        shown=moves[-4:] if phone else moves
        for j,(m,n) in enumerate(shown):
            num=len(moves)-len(shown)+j+1
            if phone:
                u=a+j*l/4
                if j==len(shown)-1: box(u,b+36,l/4,34,line,7)
                txt(u,b+36,l/4,34,f'{num}. {m} {n}',13,ink,'m','center')
            else:
                v=b+44+j*44
                box(a,v,l,1,line)
                for dx,t in [(0,str(num)+'.'),(72,m),(168,n)]:
                    last=num==len(moves) and dx==(168 if n else 72)
                    if last: box(a+dx,v+6,64,32,accent,8)
                    txt(a+dx,v,64,44,t,15,black if last else ink if dx else dim,'s','center' if dx else 'left')
        button(a,(788 if hint else 714) if phone else 724,l,'Desistir','resign',False)
    else:
        a,b,l=(18,476,354) if phone else (28,207,260)
        if step or guide:
            count=3 if step else 6
            for j in range(count):
                box(a+j*(l+5)/count,b,(l+5)/count-5,4,accent if j<(step or guide) else line,2)
            b+=18
        label=txt(a,b,l,44,state['title'],27 if phone else 23,danger if key in ('lost','error','invalid') else ink,'b')
        if key in auto: go(label,auto[key])
        consent=key in ('online','online-join','local-ip','invite')
        txt(a,b+46,l,88 if consent else 72,state['body'],15 if consent else 16,dim,'r')
        setup=key.removeprefix('free-')
        if setup in ('create','online','solo'):
            free=state.get('free')
            top=b+142
            rows=[('Modo guiado' if setup=='solo' else 'Modo guiado para os dois',not free,setup if free else 'free-'+setup)]
            if setup!='solo': rows.append(('Jogar pela internet',setup=='online',('free-' if free else '')+('create' if setup=='online' else 'online')))
            for name,active,dest in rows:
                txt(a,top,l-48,44,name,15,ink,'m')
                box(a+l-42,top+10,42,24,accent if active else dim,12)
                box(a+l-(21 if active else 39),top+13,18,18,black,9)
                go(box(a,top,l,44),dest)
                top+=46
            b=top-132
        if key in ('invite','local-ip'): b+=12
        if state.get('field'):
            box(a,b+126,l,48,black,8,line)
            txt(a+14,b+126,l-28,48,state['field'],13,dim)
            b+=52
        if guide:
            for j,piece in enumerate('prbnqk'):
                u=a+j*(l+2)/6
                size=(l+2)/6-2
                node=box(u,b+136,size,44,accent if j+1==guide else line,7)
                c=black if j+1==guide else white
                if piece in extras: icon(u+(size-30)/2,b+143,30,extras[piece],c,None,4)
                icon(u+(size-30)/2,b+143,30,pieces[piece][0],c,c)
                icon(u+(size-30)/2,b+143,30,pieces[piece][1],panel if c==white else accent,None,2)
                if j+1!=guide: go(box(u,b+136,size,44),'guide' if j==0 else 'guide-'+str(j))
            b+=56
        for j,(name,dest) in enumerate(state['actions']):
            button(a,b+140+j*54,l,name,dest,name not in ('Cancelar','Sair do treino','Conhecer as peças') and j==0)
        if key=='home':
            go(txt(a,b+358,82,44,'Sobre',14,dim),'about')
            go(txt(a+l-140,b+358,140,44,'↓ Instalar Roque',14,accent,'s','right'),'install')
    n=d/8
    for z in range(64):
        i=63-z if flip else z
        p=state['pos'][i]
        a,b=z%8,z//8
        u,v=x+a*n,y+b*n
        color=danger if i==state['warning'] else accent if i in state['hot'] else dark if (a+b)%2 else light
        box(u,v,n+.1,n+.1,color)
        if p!=' ':
            main,detail=pieces[p.lower()]
            args=(u+.08*n,v+.06*n,.84*n)
            if p.lower() in extras: icon(*args,extras[p.lower()],black,None,4.2)
            icon(*args,main,black,white if p.isupper() else black,2)
            icon(*args,detail,black if p.isupper() else light,None,1.7)
        if not a: txt(u+2,v+1,11,12,str(8-i//8),9 if phone else 11,black,'s')
        if b==7: txt(u+n-10,v+n-14,10,12,'abcdefgh'[i%8],9 if phone else 11,black,'s')
        if i in state.get('dots',[]): box(u+n*.39,v+n*.39,n*.22,n*.22,black,n*.11)
        if i in (state.get('focus'),state.get('ring')):
            F(root,'Toque aqui',absolute=True,x=u+2,y=v+2,w=n-4,h=n-4,r=n/2,stroke=black,sw=3)
            F(root,'Contorno',absolute=True,x=u+4,y=v+4,w=n-8,h=n-8,r=n/2,stroke=accent,sw=2)
        if i in state['targets']:
            if p==' ' and not state.get('free'): box(u+n*.38,v+n*.38,n*.24,n*.24,black,n*.12)
            go(box(u,v,n,n),state['targets'][i])
