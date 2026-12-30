"""One navigation graph for both frame sizes and the interactive state index."""
import json
import subprocess
from screens.states import initial, move

frames = {}
group = 'Início'
home = ('Início', 'home', 'home')
exit_game = ('Voltar ao início', 'home', 'home')
resume = ('Continuar jogando', 'play', 'play')
settings = ('Preferências','settings','settings')
review = ('Revisar partida','review','review')
retry = ('Tentar novamente','friends','again')

def page(key,title,body,*actions,**state):
    assert key not in frames, key
    frames[key]=dict(group=group, title=title, body=body, actions=actions, **state)

def placement(description):
    cells=[' ']*64
    for piece,file,rank in description.split():
        cells[(8-int(rank))*8+ord(file)-97]=piece
    return ''.join(cells)

opening=move(initial,(52,36),(12,28),(62,45),(1,18),(61,34),(5,26))
e4=move(initial,(52,36))
e5=move(e4,(12,28))
modes=[('Jogar com alguém','friends','players'),('Contra o computador','solo','cpu'),('Aprender a jogar','learn','learn')]
page('home','Vamos jogar?','Escolha como quer jogar hoje.',*modes,('Minhas partidas','empty','history'),('Instalar','install','install'),('Sobre','about','info'),pos=opening,hot=[5,26])
page('saved','Vamos jogar?','Sua partida contra o computador está salva.',('Continuar partida','resumed','play'),*modes,('Minhas partidas','history','history'),pos=e5)
page('empty','Minhas partidas','Você ainda não terminou nenhuma partida neste aparelho.',('Revisar exemplo','example','review'),('Jogar agora','solo','cpu'),home)
page('history','Minhas partidas','Resultados neste aparelho. Selecione uma partida para rever os lances.',('Continuar partida','resumed','play'),('Vitória · 7 lances','review','history'),('Derrota · 4 lances','review-loss','history'),('Empate · 8 lances','review-draw','history'),('Revisar exemplo','example','review'),home)
page('about','Sobre o Roque','Xadrez solo ou a dois. O roque move o rei e a torre no mesmo lance.',('Compartilhar o jogo','share','share'),('Conhecer as peças','piece-1','pieces'),('Créditos e licença','credits','info'),exit_game)
page('credits','Quem fez','Luís Clício · github.com/luisclicio/roque-game · Código sob licença MIT.',('Voltar ao jogo','home','home'),('Sobre o Roque','about','info'))
page('share','Compartilhar o jogo','Envie o endereço do jogo sem os dados de uma partida.',('Compartilhar','shared','share'),('Copiar link','shared','copy'),('Cópia indisponível','share-manual','error'),('Cancelar','about','close'),field='https://luisclicio.github.io/roque-game/')
page('shared','Link compartilhado','O link do jogo não inclui convites nem respostas.',('Voltar','about','back'))
page('share-manual','Copie o endereço','Selecione o link e use a opção Copiar do navegador.',('Voltar','about','back'),field='https://luisclicio.github.io/roque-game/')

group='Solo'
colors=['Brancas','Pretas','Sorteio']
levels=['Iniciante','Casual','Intermediário','Avançado']
for field,options in [('color',colors),('level',levels)]:
    for index,value in enumerate(options):
        key=field+'-'+str(index)
        page(key,'Suas peças' if field=='color' else 'Dificuldade',value+' selecionado' if field=='level' else 'Você escolheu '+value.lower()+'.',
             *((label+('  ✓' if index==i else ''),field+'-'+str(i) if index!=i else 'solo-'+key,'check' if index==i else 'next') for i,label in enumerate(options)),('Aplicar','solo-'+key,'check'),flip=field=='color' and index==1)
for key,color,level,guide in [('solo',0,1,True),('solo-free',0,1,False)]+[('solo-color-'+str(i),i,1,True) for i in range(3)]+[('solo-level-'+str(i),0,i,True) for i in range(4)]:
    page(key,'Contra o computador','As brancas começam. Você pode desfazer um turno.',
         ('Suas peças · '+colors[color],'color-'+str(color),'pieces'),('Nível · '+levels[level],'level-'+str(level),'level'),
         ('Modo guiado · '+('Ativado' if guide else 'Desativado'),'solo-free' if guide else 'solo','guided'),
         ('Começar partida',['play','black','draw-color'][color] if guide else 'free','play'),primary=3,flip=color==1)
page('draw-color','Sorteio de cores','A cor é escolhida antes do primeiro lance.',('Brancas','play','pieces'),('Pretas','black','pieces'))

group='Convite e resposta'
def invitation(key,body,guided=True):
    page(key,'Mostre o convite',body,
         ('Copiar link do convite','link-copied','copy'),
         ('Ler resposta','permission-answer' if guided else 'waiting-free','qr'),
         ('Colar resposta','answer','link'),
         field='https://roque.invalid/#convite',qr=True,zoom='link',primary=1)

page('friends','Jogar com alguém','Cada pessoa joga no próprio aparelho.',('Criar partida','create','create'),('Entrar com convite','join','join'),home)
for online in (False,True):
    for guided in (True,False):
        def route(key,net=online,help_on=guided):
            return key+('-online' if net else '')+('' if help_on else '-free')
        privacy='A Cloudflare e a outra pessoa poderão ver seu IP público.' if online else 'Conecte os dois aparelhos à mesma rede.'
        rule='Modo guiado para os dois.' if guided else 'Sem dicas para os dois.'
        page(route('create'),'Criar partida',rule+' '+privacy,
             ('Modo guiado · '+('Ativado' if guided else 'Desativado'),route('create',online,not guided),'guided'),
             ('Internet · '+('Ativada' if online else 'Desativada'),route('create',not online),'network'),
             ('Criar convite','prepare' if not online and guided else route('invite'),'qr'),primary=2)
        invitation(route('invite'),'Etapa 1 de 3 · Mostre o código ou envie o link. '+rule,guided)
        page(route('accept'),'Você joga de pretas',rule+' '+privacy,('Aceitar e ativar internet' if online else 'Aceitar convite','response' if guided else 'response-free','check'),('Cancelar','friends','close'),flip=True)
page('prepare','Preparando o link…','Mantenha esta aba aberta enquanto o navegador verifica a rede.',('Convite pronto','invite','qr'),('Sem rota de rede','no-route','error'),('Navegador incompatível','unsupported','error'),('Cancelar','friends','close'))
page('join','Entrar com convite','Use a câmera ou cole o link que recebeu.',('Ler QR Code','permission-invite','qr'),('Colar convite','paste','link'),('Cancelar','friends','close'))
page('paste','Conferir convite','Cole o link inteiro. Só aceite convites de pessoas que conhece.',('Conferir convite','reading','check'),('Link incompleto','invalid','error'),('Ler QR Code','permission-invite','qr'),field='Cole o convite aqui')
page('reading','Lendo convite…','Confira as condições antes de aceitar.',('Rede local · Com guia','accept','players'),('Rede local · Sem guia','accept-free','players'),('Internet · Com guia','accept-online','network'),('Internet · Sem guia','accept-online-free','network'),('Link inválido','invalid','error'))
page('invalid','Confira o convite','O link está incompleto ou contém uma resposta. Peça o convite original.',('Corrigir link','paste','link'),('Voltar','join','back'),error=True)
for kind,caption,success in [('invite','convite','reading'),('answer','resposta','waiting')]:
    prefix='o ' if kind=='invite' else 'a '
    page('permission-'+kind,'Permitir câmera?','O QR Code é lido neste aparelho. A câmera desliga ao sair.',('Permitir','scan-'+kind,'qr'),('Não permitir','denied-'+kind,'close'),('Câmera indisponível','camera-'+kind,'error'))
    page('scan-'+kind,'Ler '+caption,'Enquadre '+prefix+caption+' dentro da área de leitura.',('Código reconhecido',success,'check'),('Código incorreto','wrong-'+kind,'error'),('Usar link','paste' if kind=='invite' else 'answer','link'),scan=True)
    for state,title,text in [('denied','Câmera bloqueada','Autorize a câmera nas permissões do navegador ou use o link.'),('camera','Sem câmera','A câmera não está disponível. Abra o jogo por HTTPS ou use o link.'),('wrong','Código inválido','Confira se o código corresponde a'+prefix+caption+' desta partida.')]:
        page(state+'-'+kind,title,text,('Tentar novamente','permission-'+kind,'again'),('Usar link','paste' if kind=='invite' else 'answer','link'),error=True)
for guest in (False,True):
    key='response-link' if guest else 'link'
    label='resposta' if guest else 'convite'
    next_step=('Aguardar conexão','guest-wait','clock') if guest else ('Já tenho a resposta','answer','join')
    field='https://roque.invalid/#'+label
    origin='response' if guest else 'invite'
    page(key,'QR Code da '+label if guest else 'QR Code do convite','Mostre o código à outra pessoa.',('Voltar',origin,'back'),('Falha no QR Code','qr-failed-'+key,'error'),('Cópia indisponível',key+'-manual','error'),qr=True,large=True)
    page('qr-failed-'+key,'Código indisponível','Envie o link por mensagem.',('Copiar link',key+'-copied','copy'),next_step,home,field=field,error=True)
    for suffix,body in [('-copied','Link copiado. Envie para a outra pessoa.'),('-manual','Selecione o endereço e copie manualmente.')]:
        page(key+suffix,'Envie a resposta' if guest else 'Mostre o convite',body,next_step,('Voltar',origin,'back'),field=field,qr=True)
for suffix in ('','-free'):
    page('response'+suffix,'Envie a resposta','Etapa 2 de 3 · Mostre o código ou envie o link e aguarde aqui.',('Copiar link da resposta','response-link-copied','copy'),('Aguardar conexão','guest-wait'+suffix,'clock'),field='https://roque.invalid/#resposta',qr=True,zoom='response-link',flip=True)
    page('guest-wait'+suffix,'Aguardando leitura…','Mantenha esta aba aberta enquanto a outra pessoa lê a resposta.',('Conectado','pair-black'+suffix,'check'),('Resposta expirada','expired','error'),('Ver resposta','response'+suffix,'qr'),flip=True)
    page('waiting'+suffix,'Conectando…','Etapa 3 de 3 · Voltem às abas do jogo nos dois aparelhos.',('Conectado','pair'+suffix,'check'),('Tempo esgotado','timeout','clock'),('Resposta rejeitada','failed-answer','error'),('Falha de rede','error','network'),('Cancelar','friends','close'))
page('answer','Receba a resposta','Leia o código ou cole o link enviado de volta.',('Conectar','waiting','check'),('Ler QR Code','permission-answer','qr'),('Resposta inválida','invalid-answer','error'),('Ver convite','invite','back'),field='Cole a resposta aqui')
page('invalid-answer','Resposta inválida','Use a resposta completa deste convite. Confira o modo guiado e a conexão.',('Corrigir resposta','answer','back'),('Novo convite','create','again'),error=True)

group='Rede e recuperação'
for key,title,body in [
 ('error','Falha na conexão','Confiram se os aparelhos estão no mesmo Wi-Fi e fora da rede de visitantes.'),
 ('no-route','Sem rota de rede','Verifique o Wi-Fi e a permissão de rede local.'),
 ('timeout','Tempo esgotado','A resposta chegou, mas o outro aparelho não respondeu a tempo.'),
 ('failed-answer','Não foi possível conectar','A resposta não pôde ser aplicada. Criem um convite novo.'),
 ('offline','Sem internet','Reconecte o aparelho à rede e tente novamente.'),
 ('ip-failed','Não foi possível usar o IP','Confira o endereço e a permissão para acessar a rede local.')]:
    page(key,title,body,('Criar novo convite','create','again'),('Opções avançadas','advanced','settings'),home,error=True)
page('expired','Resposta expirada','Peça um novo convite e mantenha as duas abas abertas.',('Entrar com novo convite','join','join'),home,error=True)
page('unsupported','WebRTC indisponível','Use outro navegador para jogar a dois. O treino funciona neste aparelho.',('Aprender a jogar','learn','learn'),home,error=True)
page('advanced','Opções avançadas','Se os aparelhos não se encontram, tente incluir seu endereço local no convite.',('Usar IP do Wi-Fi','ip','network'),('Testar sem rede','offline','error'),home)
page('ip','IP deste aparelho','Nos detalhes do Wi-Fi, procure o IPv4 privado deste aparelho. Não use o endereço do roteador.',('Criar convite com IP','ip-invite','qr'),('IP inválido','invalid-ip','error'),('Falha de permissão','ip-failed','error'),field='192.168.1.20')
page('invalid-ip','Confira o endereço','Informe um IPv4 privado válido deste aparelho, como 192.168.1.20.',('Corrigir endereço','ip','back'),home,field='192.168.1.999',error=True)
invitation('ip-invite','Este convite inclui seu IP local. Compartilhe só com quem vai jogar.')

group='Partida'
def match(key,title,body,*actions,pos=opening,**state):
    page(key,title,body,*actions,pos=pos,match=True,**state)

options=('Opções da partida','options','more')
logs=('Lances','moves','history')
match('play','Sua vez','Toque ou arraste uma peça. Experimente o peão de e2.',('Selecionar e2','selected','pieces'),('Recolher dica','hidden-tip','guided'),logs,options,('Lances especiais','special','pieces'),pos=initial,focus=52,targets={52:'selected'})
match('selected','Peão em e2','Avance uma ou duas casas. Toque novamente para desmarcar.',('Mover para e4','thinking','play'),('Mover para e3','short','play'),('Arrastar a peça','drag','pieces'),('Desmarcar','play','close'),('Lance inválido','illegal','error'),pos=initial,focus=52,dots=[36,44],targets={52:'play',36:'thinking',44:'short',28:'illegal'})
match('drag','Solte em e4','A casa de destino fica marcada durante o arraste.',('Soltar a peça','thinking','check'),('Cancelar','play','close'),pos=e4,focus=36,hot=[52,36],targets={36:'thinking'})
match('short','Peão em e3','As pretas respondem com e5.',('Desfazer','play','undo'),options,pos=move(initial,(52,44),(12,28)),hot=[12,28])
match('illegal','Lance inválido','O peão não pode avançar três casas. Escolha uma das casas marcadas.',('Tentar novamente','selected','again'),resume,pos=initial,focus=52,dots=[36,44],error=True)
match('thinking','Pensando…','Você avançou o peão para e4. Agora é a vez das pretas.',('Resposta · e5','after','cpu'),('Desfazer','play','undo'),options,pos=e4,hot=[52,36])
match('after','Sua vez','1. e4  e5 · O bispo já pode sair pela diagonal.',('Desfazer','play','undo'),('Cavalo em g1','knight','pieces'),('Lances','moves-two','history'),options,('Vitória','win','check'),('Derrota','loss','flag'),('Empate','draw-types','again'),pos=e5,hot=[12,28],targets={62:'knight'})
match('knight','Cavalo em g1','Salte para f3 para atacar o peão de e5.',('Mover para f3','knight-moved','play'),('Desmarcar','after','back'),pos=e5,focus=62,dots=[45,47,52],targets={45:'knight-moved',62:'after'})
match('knight-moved','Cavalo em f3','2. Cf3  Cc6 · As pretas defenderam o peão.',('Desfazer','after','undo'),('Seguir a abertura','example','review'),options,pos=move(e5,(62,45),(1,18)),hot=[1,18])
match('hidden-tip','Sua vez','A dica está recolhida.',('Mostrar dica','play','guided'),logs,options,pos=initial)
match('free','Sem guia','Sua vez · Brancas',('Selecionar e2','free-selected','pieces'),logs,options,pos=initial,targets={52:'free-selected'})
match('free-selected','Sem guia','Peão em e2',('Mover para e4','free-after','play'),('Desmarcar','free','close'),pos=initial,focus=52,targets={36:'free-after',52:'free'})
match('free-after','Sem guia','1. e4  e5',('Desfazer','free','undo'),options,pos=e5,hot=[12,28])
match('black','Vez das brancas','O computador começa. Suas peças ficam embaixo.',('Brancas jogam e4','black-turn','cpu'),options,pos=initial,flip=True)
match('black-turn','Sua vez','Você joga de pretas. Escolha uma peça.',('Responder com e5','black-after','play'),options,pos=e4,hot=[52,36],flip=True,targets={12:'black-after'})
match('black-after','Vez das brancas','1. e4  e5',('Desfazer','black-turn','undo'),options,pos=e5,hot=[12,28],flip=True)
match('options','Partida','Casual · Rodada 1',('Continuar jogando','after','play'),settings,('Salvar e sair','saved','save'),('Falha ao salvar','save-failed','error'),('Desistir','resign','flag'),pos=e5)
match('resumed','Partida retomada','Casual · 1. e4  e5 · Sua vez',('Continuar jogando','after','play'),options,pos=e5)
match('save-failed','Não foi possível salvar','A partida continua nesta aba. Libere espaço e tente novamente.',('Tentar salvar','saved','save'),('Continuar jogando','after','play'),pos=e5,error=True)
match('resign','Desistir da partida?','O computador vence se você confirmar.',('Continuar jogando','after','play'),('Confirmar desistência','result','flag'),pos=e5)
match('confirm','Confirmar lance?','Peão de e2 para e4. O lance só vale após sua confirmação.',('Confirmar','thinking','check'),('Cancelar','selected','close'),pos=initial,focus=52,hot=[36],targets={36:'thinking'})
capture=placement('Ke1 Pe4 pd5 ke8')
match('capture','Captura disponível','O peão de e4 pode capturar em d5.',('Capturar em d5','captured','pieces'),('Desmarcar','special','close'),pos=capture,focus=36,ring=27,targets={27:'captured'})
match('captured','Peão capturado','exd5 · Você tem um peão a mais.',('Desfazer','capture','undo'),('Outros lances','special','next'),pos=move(capture,(36,27)),hot=[36,27],taken='♟  +1')
check=placement('Ke1 re8 ka8')
match('check','Xeque','O rei branco está sob ataque. Saia da coluna e.',('Mover para d1','defended','pieces'),('Ver outras situações','special','back'),pos=check,warning=60,dots=[59,61,51,53],targets={59:'defended'})
match('defended','Rei protegido','Rd1 · A torre não ataca mais o rei.',('Desfazer','check','undo'),('Outros lances','special','next'),pos=move(check,(60,59)),hot=[60,59])
castle=placement('Ke1 Rh1 ke8')
match('castle','Roque curto','Mova o rei duas casas em direção à torre.',('Fazer o roque','castled','pieces'),('Voltar','special','back'),pos=castle,focus=60,dots=[62],targets={62:'castled'})
match('castled','Roque concluído','O-O · O rei foi para g1 e a torre para f1.',('Desfazer','castle','undo'),('Outros lances','special','next'),pos=move(castle,(60,62),(63,61)),hot=[60,62])
ep=placement('Ke1 Pe5 pd5 ke8')
match('passant','Captura de passagem','O peão preto avançou duas casas. Capture em d6 neste turno.',('Capturar em d6','passant-done','pieces'),('Voltar','special','back'),pos=ep,hot=[11,27],focus=28,dots=[19],targets={19:'passant-done'})
match('passant-done','Captura concluída','exd6 · O peão preto saiu de d5.',('Desfazer','passant','undo'),('Outros lances','special','next'),pos=placement('Ke1 Pd6 ke8'),hot=[28,19])
page('special','Lances especiais','Explore as situações no tabuleiro.',*((name,key,'pieces') for name,key in [('Captura','capture'),('Xeque','check'),('Roque','castle'),('Captura de passagem','passant'),('Promoção','promotion')]),home)
promo=placement('Ke1 Pa7 ke8 ph7')
choices=[('Dama','Q'),('Torre','R'),('Bispo','B'),('Cavalo','N')]
match('promotion','Promover peão','Escolha a peça que ocupará a8.',*((name,'promote-'+p.lower(),'pieces') for name,p in choices),('Cancelar','pawn-seventh','close'),pos=promo,focus=8,hot=[0])
match('pawn-seventh','Peão em a7','Avance até a última fileira para promover.',('Mover para a8','promotion','play'),('Outros lances','special','back'),pos=promo,dots=[0],targets={0:'promotion'})
for name,p in choices:
    match('promote-'+p.lower(),'Promoção concluída',name+' em a8.'+(' Xeque!' if p in 'QR' else ''),('Desfazer','pawn-seventh','undo'),('Outros lances','special','next'),pos=placement('Ke1 '+p+'a8 ke8 ph7'),hot=[8,0],warning=4 if p in 'QR' else None)

group='Resultado e revisão'
win=move(e5,(59,31),(1,18),(61,34),(6,21),(31,13))
loss=move(initial,(53,45),(12,28),(54,38),(3,39))
for key,label,reason,pos,warning in [('win','Você venceu','Xeque-mate · 7 lances',win,4),('loss','Você perdeu','Xeque-mate · 4 lances',loss,60),('result','Você desistiu','Desistência · 2 lances',e5,None),('opponent-resigned','Você venceu','Oponente desistiu · 6 lances',opening,None)]:
    pair=key=='opponent-resigned'
    match(key,label,reason+' · Placar '+('1 × 0' if key in ('win','opponent-resigned') else '0 × 1'),('Pedir revanche' if pair else 'Revanche','rematch-sent' if pair else 'solo-again','again'),('Revisar partida',{'win':'review','loss':'review-loss','result':'review-resign','opponent-resigned':'review-opponent'}.get(key,'example'),'review'),exit_game,pos=pos,warning=warning,pair=pair)
match('solo-again','Revanche','Rodada 2 · Cores invertidas. Você joga de pretas.',('Começar','black','play'),home,flip=True,pos=initial)
page('draw-types','Motivos de empate','Exemplos de encerramento automático.',('Repetição','draw','again'),('Afogamento','stalemate','pieces'),('Material insuficiente','material','pieces'),('Regra dos 50 lances','fifty','history'))
for key,reason,pos in [('draw','A posição se repetiu três vezes.',initial),('stalemate','Afogamento. O rei preto não tem lance e não está em xeque.',placement('ka8 Kc6 Qb6')),('material','Material insuficiente para dar mate.',placement('Ke1 ke8')),('fifty','Cinquenta lances de cada lado sem captura nem avanço de peão.',placement('Ke1 Ra1 ke8'))]:
    match(key,'Empate',reason,('Revanche','solo-again','again'),('Revisar posição','position-'+key,'review'),home,pos=pos)
    match('position-'+key,'Posição final',reason,('Voltar ao resultado',key,'back'),home,pos=pos)
match('moves','Lances','Escolha um lance para revisar a posição.',('Voltar à partida','play','back'),pos=initial)
match('moves-two','Lances','1. e4  e5 · Selecione um lance.',('1. e4','line-1','history'),('1… e5','line-2','history'),('Continuar jogando','after','play'),pos=e5)
lines={
'line':('Partida','e2e4 e7e5','after'),
'example':('Abertura italiana','e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 b1c3 f6e4','history'),
'review':('Vitória','e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7','win'),
'review-loss':('Derrota','f2f3 e7e5 g2g4 d8h4','loss'),
'pair-review-resign':('Você desistiu','e2e4 e7e5','pair-result'),
'mutual-review':('Desistência simultânea','e2e4 e7e5','mutual'),
'review-resign':('Você desistiu','e2e4 e7e5','result'),
'review-opponent':('Oponente desistiu','e2e4 e7e5 g1f3 b8c6 f1c4 f8c5','opponent-resigned'),
'review-draw':('Empate','g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8','draw')}
def sq(s):return (8-int(s[1]))*8+ord(s[0])-97
for key,(title,moves,end) in lines.items():
    pos=initial
    sequence=moves.split()
    n=len(sequence)
    def frame(i):return key if i==n and key!='line' else key+'-'+str(i)
    for i,m in enumerate(['']+sequence):
        hot=[sq(m),sq(m[2:])] if i else []
        if i:pos=move(pos,hot)
        actions=[]
        if i:actions.append(('Anterior',frame(i-1),'back'))
        if i<n:actions.append(('Próximo',frame(i+1),'next'))
        actions.append(('Concluir revisão',end,'check'))
        match(frame(i),'Revisar partida',f'{title} · Lance {i} de {n}'+(' · '+m[:2]+' → '+m[2:] if i else ''),*actions,pos=pos,hot=hot,pair=key in ('pair-review-resign','mutual-review','review-opponent'))

group='Partida em rede'
for suffix in ('','-free'):
    for black in (False,True):
        key='pair'+('-black' if black else '')+suffix
        match(key,'Vez das brancas' if black else 'Sua vez',('Sem guia' if suffix else 'Com guia')+' · Rodada 1 · Conectado',('Lance das brancas · e4','remote-turn','play'),('Opções da partida','pair-options','more'),pos=initial,flip=black,pair=True,focus=None if black or suffix else 52)
match('remote-turn','Vez das pretas','1. e4 · Aguardando a resposta.',('Resposta · e5','pair-after','next'),('Conexão interrompida','recover','network'),('Oponente desistiu','opponent-resigned','flag'),pos=e4,pair=True,hot=[36,52])
match('pair-after','Sua vez','1. e4  e5 · Partida em rede',('Opções da partida','pair-options','more'),('Conexão interrompida','recover','network'),('Vitória','pair-win','check'),('Derrota','pair-loss','flag'),('Empate','pair-draw','again'),pos=e5,pair=True)
match('pair-options','Partida em rede','Rodada 1 · Conectado',('Continuar jogando','pair-after','play'),settings,('Desistir','pair-resign','flag'),pos=e5,pair=True)
match('pair-resign','Desistir da partida?','A outra pessoa vence se você confirmar.',('Continuar jogando','pair-after','play'),('Confirmar desistência','resigning','flag'),pos=e5,pair=True)
for key,title,pos in [('pair-win','Você venceu',win),('pair-loss','Você perdeu',loss),('pair-result','Você desistiu',e5),('pair-draw','Empate',initial)]:
    match(key,title,'Na revanche, vocês trocam de cor e mantêm o modo guiado.',('Pedir revanche','rematch-sent','again'),('Revisar partida',{'pair-win':'review','pair-loss':'review-loss','pair-result':'pair-review-resign','pair-draw':'review-draw'}[key],'review'),('Receber pedido','rematch-received','players'),('Conexão encerrada','ended','network'),exit_game,pos=pos,pair=True)
def net(key,title,body,*actions,**kw):match(key,title,body,*actions,pair=True,pos=e5,**kw)
net('resigning','Confirmando desistência…','Aguardando o outro aparelho.',('Confirmada','pair-result','check'),('Desistência simultânea','mutual','flag'),('Conexão interrompida','recover','network'))
net('mutual','Empate','Os dois jogadores desistiram ao mesmo tempo.',('Pedir revanche','rematch-sent','again'),('Revisar partida','mutual-review','review'),exit_game)
net('recover','Reconectando…','Partida pausada por até 30 segundos. Mantenha o jogo aberto.',('Conexão restabelecida','recovered','check'),('Tempo esgotado','lost','clock'))
net('recovered','Conexão restabelecida','A posição e o turno foram preservados.',('Retomar partida','pair-after','play'))
net('lost','Conexão perdida','A partida ficou em Minhas partidas. Para jogar de novo, criem outro convite.',('Revisar partida','line-2','review'),exit_game,error=True)
net('rematch-sent','Revanche solicitada','Aguardando a outra pessoa. Não é preciso trocar novos códigos.',('Pedido aceito','rematch-start','check'),('Pedido recusado','rematch-declined','close'),('Conexão encerrada','ended','network'))
net('rematch-received','Pedido de revanche','A outra pessoa pediu revanche. Você jogará de pretas.',('Aceitar revanche','rematch-start','again'),('Recusar','rematch-refused','close'),('Conexão encerrada','ended','network'),exit_game)
for key,text in [('rematch-declined','A outra pessoa recusou.'),('rematch-refused','Você recusou o pedido.')]:
    net(key,'Revanche recusada',text+' O resultado foi mantido.',('Revisar partida','line-2','review'),exit_game)
net('ended','Conexão encerrada','A partida terminou. O resultado continua disponível para revisão.',('Revisar partida','line-2','review'),exit_game)
match('rematch-start','Rodada 2','Cores invertidas · Você joga de pretas na mesma conexão.',('Lance das brancas · e4','rematch-turn','next'),('Opções da partida','pair-options','more'),pair=True,flip=True,pos=initial)
match('rematch-turn','Sua vez','Rodada 2 · Pretas · 1. e4',('Responder com e5','rematch-after','play'),('Opções da partida','pair-options','more'),pair=True,flip=True,pos=e4,hot=[52,36])
match('rematch-after','Vez das brancas','Rodada 2 · 1. e4  e5',('Opções da partida','pair-options','more'),pair=True,flip=True,pos=e5,hot=[12,28])

group='Preferências'
prefs=[('sound','Sons',False),('vibration','Vibração',False),('animation','Animar peças',True),('coords','Coordenadas',True),('contrast','Alto contraste',False),('confirm','Confirmar cada lance',False)]
for changed in [None]+[k for k,_,_ in prefs]:
    items=[]
    for k,label,default in prefs:
        active=default!=(changed==k)
        items.append((label+' · '+('Sim' if active else 'Não'),'settings' if k==changed else 'settings-'+k,k))
    if changed=='confirm':items.append(('Testar confirmação','confirm','play'))
    if changed=='vibration':items.append(('Aparelho sem vibração','no-vibration','error'))
    if changed=='sound':items.append(('Permissão de áudio negada','silent','error'))
    page('settings' if changed is None else 'settings-'+changed,'Preferências','Ajustes deste aparelho.',*items,('Concluir','back','check'),primary=len(items),contrast=changed=='contrast',coords=changed!='coords',pos=opening)
page('no-vibration','Vibração indisponível','O aparelho ou navegador não oferece vibração. Os outros ajustes continuam disponíveis.',('Voltar às preferências','settings','settings'))
page('silent','Som bloqueado','O navegador não permitiu reproduzir sons. Verifique as permissões de áudio.',('Tentar novamente','settings-sound','sound'),settings)

group='Instalação'
page('install','Instalar Roque','Abra pelo ícone e jogue offline contra o computador.',('Instalar Roque','native','install'),('Agora não','home','close'))
page('manual-install','Instalar Roque','Use a opção de instalação no menu do aparelho.',('Entendi','home','check'))
page('native','Instalar Roque?','Confirmação do sistema · Demonstração',('Instalar','installing','install'),('Cancelar','dismissed','close'))
page('installing','Instalando…','Aguarde a confirmação do aparelho.',('Instalação concluída','installed','check'),('Falha na instalação','install-error','error'))
page('install-error','Instalação indisponível','Tente novamente mais tarde.',('Voltar ao início','home','home'),error=True)
page('installed','Roque instalado','O jogo já pode ser aberto pelo ícone do aparelho.',*modes,('Minhas partidas','history','history'),('Sobre','about','info'))
page('dismissed','Vamos jogar?','Escolha como quer jogar hoje.',*modes,('Instalar depois','install','install'),pos=opening)

group='Treino'
data=json.loads(subprocess.check_output(['bun','screens/eixo/positions.js']))
lessons=data['lessons']
def lesson(i):
    return 'learn' if i==0 else 'exercise-'+str(i+1) if i<10 else 'opening-'+str(i-9)
for i,t in enumerate(lessons):
    key=lesson(i)
    start,end=t['from'],t['to']
    meta=dict(pos=t['pos'],progress=f'Exercício {i+1} de 10' if i<10 else f'Abertura · {i-9} de 4')
    again=('Repetir exercício',key,'again')
    choose=('Escolher exercício','choose-1','learn')
    hint=('Dar uma dica',key+'-hint','guided')
    select=('Selecionar '+t['move'][:2],key+'-selected','pieces')
    leave=('Sair do treino','home','home')
    rewind=[('Voltar uma jogada',lesson(i-1),'undo')] if i>10 else []
    page(key,t['title'],t['goal'],select,hint,('Jogar por texto',key+'-text','coords'),('Ver peças','piece-1','pieces'),choose,*rewind,leave,targets={start:key+'-selected'},focus=start,**meta)
    page(key+'-hint','Dica',t['hint'],('Mostrar jogada',key+'-show','guided'),select,('Ocultar dica',key,'back'),focus=start,**meta)
    page(key+'-show','Mostrar jogada',t['move']+' · '+t['hint'],('Fazer a jogada',key+'-done','play'),('Ocultar dica',key,'back'),targets={end:key+'-done'},focus=start,dots=[end],**meta)
    page(key+'-selected',t['title'],'Escolha o destino da peça em '+t['move'][:2]+'.',('Mover para '+t['move'][-2:],key+'-done','play'),('Tentar outra casa',key+'-retry','pieces'),('Desmarcar',key,'close'),hint,targets={**{n:key+'-retry' for n in t['dots']},start:key,end:key+'-done'},focus=start,dots=t['dots'],**meta)
    page(key+'-retry','Tente novamente','A posição foi mantida. '+t['hint'],select,hint,again,error=True,**meta)
    page(key+'-text','Jogar por texto','Selecione a peça pelo nome e pela casa.',('Selecionar',key+'-target','check'),('Voltar ao tabuleiro',key,'back'),field=t['title']+' · '+t['move'][:2],**meta)
    page(key+'-target','Escolha o destino','Mova a peça de '+t['move'][:2]+' para uma casa permitida.',('Mover',key+'-done','play'),('Trocar peça',key+'-text','back'),field=t['move'][-2:],focus=start,dots=t['dots'],**meta)
    next_action=('Próximo exercício',lesson(i+1),'next') if i<9 else ('Partida guiada',lesson(10),'play') if i==9 else ('Ver resposta das pretas',lesson(i+1),'next') if i<13 else ('Concluir e jogar','home','check')
    page(key+'-done','Abertura concluída!' if i==13 else 'Xeque-mate!' if i==9 else 'Muito bem!',t['success'],next_action,again,choose,leave,pos=t['after'],hot=[start,end],progress=meta['progress'])
for index in range(3):
    choices=[(str(i+1)+'. '+lessons[i]['title'] if i<10 else 'Partida guiada',lesson(i),'learn') for i in range(index*4,min(index*4+4,11))]
    page('choose-'+str(index+1),'Exercícios',f'Escolha uma posição · Página {index+1} de 3',*choices,('Mais exercícios','choose-'+str((index+1)%3+1),'next'),('Voltar ao treino','back','back'))
for i,g in enumerate(data['guides']):
    actions=[('Ver '+n['title'].lower(),'piece-'+str(j+1),'pieces') for j,n in enumerate(data['guides']) if i!=j]
    page('piece-'+str(i+1),g['title'],g['body'],*actions,('Voltar ao treino','learn','back'),pos=g['pos'],dots=g['dots'],hot=g['hot'],progress=f'Peças · {i+1} de 6')

def validate(symbols):
    for key,f in frames.items():
        assert len(f.get('pos',initial))==64,key
        for text,dest,icon in f['actions']:
            assert dest in frames or dest=='back',(key,dest)
            assert dest!=key and icon in symbols,(key,text,icon)
        for dest in f.get('targets',{}).values():
            assert dest in frames,(key,dest)
