from screens.art import position
initial='rnbqkbnr'+'p'*8+' '*32+'P'*8+'RNBQKBNR'
def move(pos,*steps):
    cells=list(pos)
    for a,b in steps:
        cells[b],cells[a]=cells[a],' '
    return ''.join(cells)

e4=move(initial,(52,36))
e5=move(e4,(12,28))
opening=[['e4','e5'],['Cf3','Cc6'],['Bc4','Bc5'],['d3','Cf6']]
states={}

def screen(key,title='',body='',actions=(),pos=initial,flip=False,history=(),hot=(),targets=None,turn='',warning=None):
    assert len(pos)==64
    states[key]=dict(title=title,body=body,actions=actions,pos=pos,flip=flip,history=history,
                     hot=hot,targets=targets or {},turn=turn,warning=warning)

cancel=('Cancelar','home')
new=('Nova partida','home')
screen('home','Xadrez a dois','Use dois aparelhos na mesma rede. Quem cria a partida joga de brancas.',[('Criar partida','invite'),('Entrar com convite','paste')])
screen('invite','Convide alguém','Copie o link e envie para a outra pessoa. Mantenha esta aba aberta.',[('Copiar convite','reply'),cancel])
screen('reply','Convite copiado','Envie o convite e peça o link de resposta. Cole a resposta aqui para começar.',[('Colar e conectar','connecting'),('Inserir manualmente','manual'),cancel])
screen('paste','Entrar na partida','Copie o link de convite recebido e cole aqui. Você joga de pretas.',[('Colar convite','join'),('Inserir manualmente','manual-invite'),cancel],flip=True)
screen('join','Você joga de pretas','Envie o link de resposta a quem criou a partida. Deixe esta aba aberta.',[('Copiar resposta','waiting'),cancel],flip=True)
screen('waiting','Resposta copiada','Aguardando a outra pessoa colar a resposta para conectar os aparelhos.',[cancel],flip=True)
screen('connecting','Conectando…','Verificando a conexão entre os aparelhos.',[cancel])
screen('error','Link inválido','Confira se copiou a resposta completa para este convite.',[('Tentar novamente','reply'),cancel])
screen('lost','Conexão perdida','Não foi possível retomar a partida. Confiram a rede e troquem um novo convite.',[new],position,history=opening)
screen('play',turn='Sua vez',targets={52:'selected'})
screen('selected',turn='Sua vez',hot=[52],targets={52:'play',36:'moved',44:'short'})
screen('short',pos=move(initial,(52,44)),history=[['e3','']],turn='Aguarde',hot=[52,44])
screen('moved',pos=e4,history=[['e4','']],turn='Aguarde',hot=[52,36])
screen('again',pos=e5,history=opening[:1],turn='Sua vez',hot=[12,28],targets={62:'knight'})
screen('knight',pos=e5,history=opening[:1],turn='Sua vez',hot=[62],targets={62:'again',45:'developed'})
screen('developed',pos=move(e5,(62,45)),history=opening[:1]+[['Cf3','']],turn='Aguarde',hot=[62,45])
screen('black',flip=True,turn='Aguarde')
screen('turn',flip=True,pos=e4,history=[['e4','']],turn='Sua vez',hot=[52,36],targets={12:'chosen'})
screen('chosen',flip=True,pos=e4,history=[['e4','']],turn='Sua vez',hot=[12],targets={12:'turn',28:'answered'})
screen('answered',flip=True,pos=e5,history=opening[:1],turn='Aguarde',hot=[12,28])
screen('match',pos=position,history=opening,turn='Sua vez',hot=[6,21],targets={58:'bishop'})
screen('bishop',pos=position,history=opening,turn='Sua vez',hot=[58],targets={58:'match',30:'pin'})
screen('pin',pos=move(position,(58,30)),history=opening+[['Bg5','']],turn='Aguarde',hot=[58,30])
screen('resign','Desistir da partida?','A outra pessoa vence se você confirmar.',[('Confirmar desistência','end'),('Continuar jogando','back')],position)
screen('end','Você desistiu','Partida encerrada por desistência.',[new],position)
check=move(e5,(51,35),(11,19),(61,25))
screen('check',pos=check,flip=True,history=[['e4','e5'],['d4','d6'],['Bb5+','']],turn='Xeque',warning=4,targets={1:'blocked'})
screen('blocked',pos=move(check,(1,18)),flip=True,history=[['e4','e5'],['d4','d6'],['Bb5+','Cc6']],turn='Aguarde',hot=[1,18])
mate=move(e5,(61,34),(1,18),(59,31),(6,21),(31,13))
screen('mate','Você venceu','Xeque-mate em quatro lances. A dama em f7 está protegida pelo bispo de c4.',[new],mate,hot=[31,13],warning=4)
promo='       k'+'P       '+' '*40+'       K'
screen('promote','Promover peão','Escolha a peça que ocupará a casa a8.',[(n,'promote-'+p) for p,n in zip('QRBN',['Dama','Torre','Bispo','Cavalo'])],move(promo,(8,0)),hot=[0])
for p in 'QRBN':
    pos=p+promo[1:8]+' '+promo[9:]
    if p in 'BN':
        screen('promote-'+p,'Empate','Material insuficiente para dar mate.',[new],pos)
    else:
        screen('promote-'+p,pos=pos,turn='Aguarde',history=[['a8='+('D' if p=='Q' else 'T')+'+','']],hot=[8,0],warning=7)
screen('draw','Empate','Afogamento. As pretas estão sem lances legais e o rei não está em xeque.',[new],'k       '+'  Q     '+'  K     '+' '*40)
auto={'connecting':'play','waiting':'black','black':'turn','moved':'again'}

screen('manual','Link de resposta','Cole a resposta completa no campo abaixo.',[('Conectar','connecting'),('Voltar','reply')])
screen('manual-invite','Link de convite','Cole o convite completo no campo abaixo.',[('Entrar','join'),('Voltar','paste')],flip=True)
screen('invalid','Convite inválido','Peça um novo convite e confira se o link está completo.',[('Tentar novamente','paste'),cancel],flip=True)
screen('defeat','Você perdeu','Xeque-mate. A dama branca em f7 está protegida pelo bispo de c4.',[new],mate,flip=True,hot=[31,13],warning=4)

# A standalone practice path. Each exercise uses a legal position.
states['home'].update(body='Jogue com alguém na mesma rede ou pratique sozinho antes de começar.')
states['home']['actions'].append(('Aprender a jogar','learn'))
import json
import subprocess
for slug, frame in json.loads(subprocess.check_output(['bun','screens/practice.mjs'])).items():
    screen(slug,frame['title'],frame['body'],pos=frame['pos'],targets=frame.get('targets'))
    states[slug].update(frame)
# Diagrams on an empty board, viewed from the white side.
library=[
 ('P','Peão','Avança uma casa. Na saída pode avançar duas se o caminho estiver livre. Captura na diagonal.'),
 ('R','Torre','Anda em linha reta, para os lados, para a frente ou para trás. Para antes de uma peça sua.'),
 ('B','Bispo','Anda pelas diagonais, sem saltar peças. Cada bispo fica sempre na mesma cor de casa.'),
 ('N','Cavalo','Anda em L, duas casas em uma direção e uma para o lado. Pode saltar outras peças.'),
 ('Q','Dama','Combina a torre e o bispo. Anda em linha reta ou na diagonal, sem saltar peças.'),
 ('K','Rei','Anda uma casa em qualquer direção. Nunca pode terminar o lance sob ataque.')]
for j,(piece,name,text) in enumerate(library):
    start=52 if piece=='P' else 35
    diagram=' '*start+piece+' '*(63-start)
    key='guide' if j==0 else 'guide-'+str(j)
    actions=[('Ver '+library[j+1][1].lower(),'guide-'+str(j+1))] if j<5 else [('Rever peças','guide')]
    actions.append(('Voltar ao treino','learn'))
    screen(key,name,text,actions,diagram,hot=[start])
    dots=[]
    for z in range(64):
        dx,dy=abs(z%8-start%8),abs(z//8-start//8)
        if z!=start and dict(P=z in (36,44),R=dx*dy==0,B=dx==dy,N=dx*dy==2,
                             Q=dx*dy==0 or dx==dy,K=max(dx,dy)==1)[piece]:
            dots.append(z)
    states[key].update(dots=dots,guide=j+1)

states['check']['targets']={1:'block'}
screen('block',pos=check,flip=True,history=states['check']['history'],turn='Xeque',warning=4,hot=[1],targets={1:'check',18:'blocked'})
hints={
 'play':(52,'As brancas começam. Toque no peão marcado para ver onde ele pode ir.'),
 'selected':(None,'Toque em um ponto para avançar ou no peão para cancelar.'),
 'black':(None,'Você joga com as pretas. As brancas fazem o primeiro lance.'),
 'turn':(12,'Agora é sua vez. Toque no peão marcado para responder.'),
 'chosen':(None,'Avance duas casas tocando no ponto.'),
 'again':(62,'As pretas moveram um peão. Experimente o cavalo marcado.'),
 'knight':(None,'O cavalo salta em L. Toque no ponto para experimentar.'),
 'match':(58,'O bispo anda na diagonal. Toque no bispo marcado para experimentar.'),
 'bishop':(None,'Toque no ponto para mover o bispo na diagonal.'),
 'check':(1,'Seu rei está sob ataque. Selecione o cavalo marcado para defendê-lo.'),
 'block':(None,'Toque no ponto para bloquear o ataque do bispo ao seu rei.'),
 'blocked':(None,'Seu rei está protegido. Agora é a vez das brancas.'),
}
for key,(focus,hint) in hints.items():
    states[key].update(focus=focus,hint=hint)
states['promote']['body']='Seu peão chegou ao outro lado! Troque-o por uma peça. A dama tem mais opções de movimento.'
states['mate']['body']='O rei preto está sob ataque e não tem defesa. Isso é xeque-mate.'
states['defeat']['body']='Seu rei está sob ataque e não tem defesa. Isso é xeque-mate.'

# Match the static site's manual signaling flow with nonfunctional demo links.
states['home']['body']='Jogue com alguém na mesma rede ou pratique sozinho antes de começar.'
screen('invite','Convide alguém','Envie este link para a outra pessoa. Mantenha esta aba aberta para colar a resposta.',[('Copiar convite','reply'),('Já tenho a resposta','manual'),cancel])
screen('reply','Convide alguém','Link copiado. Envie para a outra pessoa.',[('Já tenho a resposta','manual'),cancel])
screen('paste','Entrar na partida','Cole o convite recebido. Você joga de pretas.',[('Conferir convite','join'),cancel])
screen('join','Você joga de pretas','Aceite apenas convites de pessoas que conhece. O próximo passo é gerar uma resposta.',[('Aceitar convite','answer'),cancel])
screen('answer','Envie a resposta','Envie este link a quem criou a partida. Aguarde aqui até a outra pessoa colar a resposta.',[('Copiar resposta','waiting'),cancel])
screen('manual','Cole a resposta','Use o link que a outra pessoa enviou de volta.',[('Conectar','connecting'),('Ver convite','invite'),cancel])
states['resign']['actions']=[('Continuar jogando','back'),('Confirmar desistência','end')]
for key in ('invite','reply','answer'):
    states[key]['field']='https://roque.example/#roque-v1=…'
for key in ('manual','manual-invite','paste'):
    states[key]['field']='Cole a resposta aqui' if key=='manual' else 'Cole o convite aqui'

# Internet is opt-in for each player, for one game only.
states['home']['body']='Jogue na mesma rede ou pratique sozinho antes de começar.'
privacy='A Cloudflare (STUN) verá seu IP público. A outra pessoa também poderá vê-lo. Jogue só com quem conhece.'
screen('online','Xadrez a dois',privacy,[('Criar partida pela internet','online-invite'),*states['home']['actions'][1:]])
screen('online-join','Você joga de pretas',privacy,[('Aceitar e ativar internet','online-answer'),cancel])
for key in ('invite','reply','manual','answer','waiting','connecting'):
    state=states[key].copy()
    state['actions']=[(label,dest if dest=='home' else 'online-'+dest) for label,dest in state['actions']]
    states['online-'+key]=state
auto.update({'online-waiting':'black','online-connecting':'play'})

# Optional fallback for Wi-Fi networks without local name resolution.
screen('local-ip','IP deste aparelho','Use o IPv4 deste aparelho nos detalhes do Wi-Fi. Compartilhe só com quem você conhece na mesma rede.',[('Criar convite com IP','ip-invite'),cancel])
states['local-ip']['field']='192.168.1.20'
screen('ip-invite','Convide alguém','Este convite inclui seu IP local. Envie o novo link e cole a resposta nesta aba.',[('Copiar convite','reply'),('Já tenho a resposta','manual'),cancel])
states['ip-invite']['field']=states['invite']['field']

# Demonstration codes contain only a preview label. No camera or live peer.
matrix=json.loads(subprocess.check_output(['bun','-e','import qr from "../src/vendor/qr/index.js"; console.log(JSON.stringify(qr("Roque Demo","raw",{border:4})))']))
screen('failed','Não foi possível conectar','Confiram o Wi-Fi e o acesso à rede local nos dois aparelhos.',[('Criar novo convite','invite'),('Opções avançadas','advanced'),('Voltar ao início','home')])
screen('advanced','Opções avançadas','Se os aparelhos não se encontram no mesmo Wi-Fi, tente o IP local de quem cria.',[('Usar IP do Wi-Fi','local-ip'),cancel])
screen('recover','Reconectando…','A partida está pausada. O jogo volta se a conexão se recuperar em até 30 segundos.',pos=position)
auto['recover']='match'
states['paste'].update(body='Leia o QR Code ou cole o link de quem criou a partida.',actions=[('Ler QR Code','scan-invite'),('Conferir convite','join'),cancel])
screen('scan-invite','Ler convite','Enquadre o código inteiro. A imagem fica neste aparelho.',[('Simular leitura','join'),('Usar link','paste')])
for pre in ('','online-'):
    states[pre+'invite'].update(body='Mostre o QR Code ou envie o link. Depois, receba a resposta nesta aba.',actions=[('Mostrar QR Code',pre+'qr'),('Copiar convite',pre+'reply'),('Já tenho a resposta',pre+'manual'),cancel])
    states[pre+'answer'].update(body='Mostre o QR Code ou envie a resposta a quem criou a partida. Aguarde nesta aba.',actions=[('Mostrar QR Code',pre+'qr-answer'),('Copiar resposta',pre+'waiting'),cancel])
    states[pre+'manual'].update(title='Receba a resposta',body='Leia o QR Code da outra pessoa ou cole o link que ela enviou de volta.',actions=[('Ler QR Code',pre+'scan-answer'),('Conectar',pre+'connecting'),('Ver convite',pre+'invite'),cancel])
    screen(pre+'qr','Seu convite','No outro aparelho, escolha Entrar com convite e Ler QR Code.',[('Ler resposta',pre+'scan-answer'),('Voltar ao link',pre+'invite')])
    screen(pre+'qr-answer','Sua resposta','Quem criou a partida deve ler este código na aba original do Roque.',[('Voltar ao link',pre+'answer')])
    screen(pre+'scan-answer','Ler resposta','Enquadre o código inteiro. A imagem fica neste aparelho.',[('Simular leitura',pre+'connecting'),('Usar link',pre+'manual')])
    for suffix in ('qr','qr-answer'): states[pre+suffix]['matrix']=matrix
states['ip-invite']['actions']=states['invite']['actions']

screen('about','Sobre o Roque')
screen('shared','Link do jogo copiado.')
screen('install','Instalar Roque','No menu do navegador, escolha Instalar aplicativo ou Adicionar à tela inicial.',[('Entendi','home')])

# Unguided games use separate frames throughout play.
playing={k for k,v in states.items() if v['turn']}
for k in sorted(playing):
    frame=states[k]
    states['free-'+k]=dict(frame,free=True,hint=None,focus=None,
      targets={i:'free-'+dest if dest in playing else dest for i,dest in frame['targets'].items()})
    if k in auto: auto['free-'+k]='free-'+auto[k] if auto[k] in playing else auto[k]
leave=('Voltar ao início','home')
for k in ('mate','draw','end','defeat','promote-B','promote-N'):
    f=states[k]
    f['actions']=[('Pedir revanche','waiting-'+k),leave]
    states['waiting-'+k]=dict(f,body='Revanche solicitada. Aguardando a outra pessoa…',actions=[leave])
    auto['waiting-'+k]='play' if f['flip'] else 'black'
screen('rematch','Você perdeu','A outra pessoa pediu revanche. Na revanche, você joga de brancas.',[('Aceitar revanche','play'),('Recusar','declined'),leave],mate,flip=True)
screen('declined','Você perdeu','Revanche recusada.',[leave],mate,flip=True)

states['home'].update(title='Vamos jogar?',body='Convide alguém, enfrente o computador ou aprenda no seu ritmo.',actions=[('Criar partida','create'),('Entrar com convite','paste'),('Jogar contra o computador','solo'),('Aprender a jogar','learn')])
screen('create','Xadrez a dois','Você joga de brancas. O modo guiado mostra dicas e destinos possíveis para os dois.',[('Criar convite','invite'),cancel])
states['online']['actions']=[('Criar convite pela internet','online-invite'),cancel]
screen('solo','Contra o computador','As brancas começam. Ative o modo guiado para ver dicas e destinos possíveis.',[('Jogar de brancas','play'),('Jogar de pretas','black'),cancel])
for key in ('join','online-join'):
    states[key]['body']='Modo guiado para os dois. '+states[key]['body']
for key in ('create','online','solo'):
    states['free-'+key]=dict(states[key],free=True,actions=[(label,'free-'+dest if dest!='home' else dest) for label,dest in states[key]['actions']])
for pre in ('','online-'):
    for suffix in ('invite','qr','reply','manual','scan-answer','connecting'):
        key=pre+suffix
        states['free-'+key]=dict(states[key],actions=[(label,'free-'+dest if dest!='home' and dest in [pre+s for s in ('invite','qr','reply','manual','scan-answer','connecting')] else dest) for label,dest in states[key]['actions']])
        if key in auto: auto['free-'+key]='free-play'
