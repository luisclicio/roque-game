from core import *
from tokens import EIXO

def draw():
    root=Board('Eixo','foundations',600,350,fill=EIXO['panel'])
    p=F(root,'Sistema',col=True,fw=True,pad=36,gap=24)
    T(p,'Roque',32,'b',EIXO['ink'])
    T(p,'Xadrez solo ou a dois',17,'m',EIXO['dim'])
    row=Row(p,8)
    for key in ('black','line','dark','light','accent','danger'):
        F(row,key,w=80,h=60,r=6,fill=EIXO[key])
    b=F(p,'Ação',row=True,fw=True,h=46,r=10,fill=EIXO['accent'],align='center',cross='center')
    T(b,'Jogar com alguém',15,'s',EIXO['black'])
