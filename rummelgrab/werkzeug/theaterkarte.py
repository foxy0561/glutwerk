# Baut die Theater-Karte für „Mondschein-Theater: Ausbruch“ (1 Zeichen = 2 x 2 m)
import json,sys
exec(open('/home/claude/ausbruch/block.py').read().split('for r in')[0])
W,H=96,50
G=[['.']*W for _ in range(H)]
Z=[]  # zonen
def rect(c0,r0,c1,r1,ch='.'):
  for r in range(r0,r1+1):
    for c in range(c0,c1+1):G[r][c]=ch
def room(c0,r0,c1,r1,zone=None):  # Wände außen, innen Boden
  rect(c0,r0,c1,r1,'#');rect(c0+1,r0+1,c1-1,r1-1,'.')
  if zone:Z.append([zone,c0,r0,c1,r1])
def door(c,r,n=1,vert=False):
  for i in range(n):
    if vert:G[r+i][c]='.'
    else:G[r][c+i]='.'
def put(c,r,s):
  for i,ch in enumerate(s):G[r][c+i]=ch
# Gelände: Zaun rundherum, alles draußen ist Hof
rect(0,0,W-1,H-1,'#');rect(1,1,W-2,H-2,'.');Z.append(['hof',0,0,W-1,H-1])
# --- Theater (Räume wie auf der Kamera-Karte aus Teil 1) ---
room(38,6,60,14,'buehne')      # CAM 1 Bühne
room(60,6,74,14,'teich')       # CAM 7 Teichraum
room(24,14,37,23,'werkstatt')  # CAM 3 Werkstatt
room(37,14,60,23,'gast')       # CAM 2 Speisesaal
room(60,14,74,23,'kueche')     # CAM 6 Küche
door(46,14,7)                  # Bühnentreppe zum Saal
door(60,9,2,True)              # Bühne - Teichraum (hinter der Bühne)
door(37,18,2,True)             # Saal - Werkstatt
door(60,18,2,True)             # Saal - Küche
door(74,19,2,True)             # Küche - Lieferhof (Hintertür)
door(41,6,2)                   # Bühne - Garten (Notausgang)
# Westflur (CAM 4): aus der Werkstatt nach unten, dann nach rechts zur linken Bürotür
room(32,23,36,32,'flur')
room(36,23,50,26,'flur');rect(36,24,36,25,'.')   # vorderer Gang links: zum linken Bürotor
# Ostflur (CAM 5): aus der Küche nach unten, dann nach links zur rechten Bürotür (über den Südflur des Blocks)
room(53,23,68,26,'flur')                          # vorderer Gang rechts: zum rechten Bürotor
# Haupteingang: Vorhalle unten links am Westflur
room(24,28,32,35,'foyer');rect(32,29,32,31,'.');door(27,35,3)
# Büro-Keller-Block (aus dem Varieté übernommen, genau gleich)
for r in range(0,24):
  for c in range(57,82):
    if 72<=c<=81 or (c>=57 and r>=18):
      G[r+26][c-26]=V[r][c]
for z in [["flur",46,26,48,34],["flur",46,32,48,34],["buero",49,26,55,32],["garderobe",49,33,55,35],["treppe",46,35,47,38],["keller",46,39,55,48],["keller",36,45,45,48],["treppe",32,45,35,48]]:Z.append(z)
# Westflur an den Block anschließen, Block-Flur links schließen, Südflur rechts zum Ostflur öffnen
rect(45,26,45,34,'#')
# Büro genau wie in Teil 1: beide Tore vorne (links und rechts vom Schreibtisch), Schreibtisch an der Vorderwand,
# hinter dem Stuhl die Rückwand mit der Nische (Vorhang) zu Fidels Zauberbühne
door(33,23,3);door(65,23,3)          # Türen von Werkstatt und Küche in die vorderen Gänge
G[29][48]='#';G[32][51]='#'           # alte Seitentür und Tür nach hinten zu
rect(49,27,54,31,'.')                 # Büro leer räumen
G[26][49]='1';G[26][54]='2'           # Rolltore in der Vorderwand
rect(50,24,53,25,'#')                 # Wand zwischen den beiden vorderen Gängen (dahinter die Lüftung)
rect(46,26,47,26,'.')                 # Kellerabgang vom linken Gang aus
G[27][51]='d';G[27][52]='d'           # Schreibtisch vorne in der Mitte
rect(51,32,52,32,'.')                 # Nische in der Rückwand (Mitte, wie in Teil 1)
G[33][48]='#';G[34][48]='#'
rect(49,33,54,38,'#');rect(51,33,52,34,'.')   # Zauberbühne: flache Nische wie in Teil 1
G[33][55]='#';G[34][55]='#'
rect(45,35,45,44,'#')
# Rund um den Kellerabgang: Wand über dem Keller, Einstieg von draußen links
rect(31,44,31,47,'.')
# Altes Lager (alte Modelle) im Osten, mit Karussell
room(78,8,94,40,'bahn');door(78,20,2,True);door(86,40,3)
put(81,12,'KKKKK');put(81,13,'KKKKK');put(81,14,'KKKKK');put(81,15,'KKDKK')
# Garten im Norden, Lieferhof, Parkplatz: Hof (schon gesetzt)
# Haupttor unten links (Torgang wie in allen Karten)
TX,TZ=8,27
G[H-1][12+TX]='G';G[H-1][13+TX]='G'
# Stationen (jede genau einmal): I,Q,N,O,J liegen im Block
for ch,c,r in [('A',30,17),('I',28,21),('B',58,8),('C',44,20),('E',72,21),('F',90,30),('H',66,16),('P',26,21),('R',70,8),('S',84,36)]:G[r][c]=ch
put(49,16,'ccMcc')
# Einrichtung
for r in [16,19,21]:
  for c in [40,44,48,54]:
    if G[r][c]=='.':G[r][c]='t'
put(62,15,'hh');put(70,15,'kk');put(70,16,'kk')
put(25,15,'ss');put(25,16,'ss');put(33,15,'oo')
put(80,30,'oo');put(88,22,'ss');put(88,23,'ss');put(82,34,'l');put(90,12,'l')
for c,r in [(26,34),(30,33),(67,31),(33,31),(93,10),(63,21),(39,8)]:G[r][c]='L'   # Spinde
for c,r in [(57,12),(79,38)]:G[r][c]='V'  # hohle Kostüme
from collections import deque
seen={(20,46)};q=deque(seen)
while q:
  r,c=q.popleft()
  for dr,dc in((1,0),(-1,0),(0,1),(0,-1)):
    rr,cc=r+dr,c+dc
    if 0<=rr<H and 0<=cc<W and (rr,cc) not in seen and G[rr][cc] not in '#G':seen.add((rr,cc));q.append((rr,cc))
for r in range(H):
  for c in range(W):
    if G[r][c]!='#' and G[r][c]!='G' and (r,c) not in seen:G[r][c]='#'
plan=[''.join(r) for r in G]
def zone(c,r):
  z='?'
  for q in Z:
    if q[1]<=c<=q[3] and q[2]<=r<=q[4]:z=q[0]
  return z
# Lampen: in Räumen etwa alle 4 Felder, draußen locker verteilt
lampen=[]
for q in Z:
  n,c0,r0,c1,r1=q
  st=4 if n!='hof' else 9
  for r in range(r0+1+(st//2 if n=='hof' else 1),r1,st):
    for c in range(c0+1+(st//2 if n=='hof' else 1),c1,st):
      if plan[r][c]=='.' and zone(c,r)==n and [c,r] not in lampen:lampen.append([c,r])
# Türrahmen: schmale Öffnungen (1-3 Felder) in Innenwänden
rahmen=[]
for r in range(1,H-1):
  for c in range(1,W-1):
    if plan[r][c]!='.':continue
    if plan[r][c-1]=='#' and plan[r][c+1]=='#' and plan[r-1][c] in '.' and plan[r+1][c] in '.':rahmen.append([c,r,1])
    elif plan[r-1][c]=='#' and plan[r+1][c]=='#' and plan[r][c-1]=='.' and plan[r][c+1]=='.':
      run=1;k=c-1
      while plan[r][k]=='.' and plan[r-1][k]=='#' and plan[r+1][k]=='#':run+=1;k-=1
      k=c+1
      while plan[r][k]=='.' and plan[r-1][k]=='#' and plan[r+1][k]=='#':run+=1;k+=1
      if run<=3 and zone(c,r)!='hof':rahmen.append([c,r])
m=lambda c:c*2+1
kams=[["Bühne",m(39),m(7),m(49),m(12)],["Speisesaal",m(59),m(15),m(46),m(20)],["Werkstatt",m(36),m(15),m(28),m(20)],["Westflur",m(33),m(31),m(40),m(24)],["Ostflur",m(67),m(24),m(55),m(25)],["Küche",m(61),m(22),m(70),m(16)],["Teichraum",m(73),m(7),m(64),m(12)],["???","W"]]
namen=[["Bühne",49,10],["Teichraum",67,10],["Werkstatt",30,19],["Speisesaal",48,21],["Küche",67,19],["Westflur",34,28],["Ostflur",60,24],["Eingang",28,32],["Büro",52,29],["Zauberbühne",52,34],["Keller",51,42],["Altes Lager",86,25],["Garten",40,3],["Parkplatz",12,44],["Lieferhof",76,30]]
spawn={"hauer":[82,20],"stelz":[90,26],"motte":[84,32],"pfennig":[88,14]}
json.dump({'plan':plan,'zonen':Z,'tor':[TX,TZ],'lampen':lampen,'rahmen':rahmen,'kams':kams,'namen':namen,'spawn':spawn},open('/home/claude/ausbruch/theater.json','w'))
print(len(lampen),'lampen',len(rahmen),'rahmen')
for i,l in enumerate(plan):print(f'{i:2d} {l}')
