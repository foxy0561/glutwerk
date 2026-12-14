# Baut die Einzelteile (Rig) der Mondschein-Figuren sauber aus Foxys Bildern neu.
import json, sys, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage
import os
HIER=os.path.dirname(os.path.abspath(__file__))
D=os.path.join(HIER,'..','..','img','figuren')
TEILE=os.path.join(HIER,'teile')
handimg_k={'otto','kasi'}
CFG={
 'otto':{
  'head_cut':163,'head_plus':[(40,140),(108,140),(108,178),(40,178)],
  'arms':{'L':{'poly':[(128,176),(131,200),(133,230),(132,262),(129,292),(124,306),(118,318),(114,335),(113,360),(110,380),(103,400),(97,404),(99,425),(101,445),(100,465),(97,482),(90,505),(15,505),(15,300),(55,200),(100,176)],
               'elbow':312,'wrist':403,'piv':[(112,195),(94,315),(78,405)]},
          'R':{'poly':[(255,178),(258,200),(260,250),(263,290),(270,312),(280,318),(283,340),(287,365),(293,390),(300,405),(302,420),(302,445),(303,465),(305,485),(310,505),(359,505),(359,180),(290,170)],
               'elbow':315,'wrist':405,'piv':[(270,195),(296,318),(318,405)]}},
  'extra':{'ohrL':{'poly':[(68,38),(100,36),(104,55),(101,75),(101,95),(85,103),(66,95)],'piv':(100,85),'par':'kopf','z':61},
           'ohrR':{'poly':[(247,14),(290,12),(292,50),(272,60),(256,56),(249,44)],'piv':(256,55),'par':'kopf','z':61},
           'schal':{'poly':[(212,207),(246,205),(256,230),(261,262),(264,292),(264,322),(258,322),(248,300),(240,285),(232,292),(224,300),(214,290),(207,272),(207,240)],'piv':(228,205),'par':'torso','z':58},
           'schwanz':{'poly':[(0,545),(100,545),(102,575),(106,600),(112,620),(118,640),(110,652),(60,652),(30,680),(0,680)],'piv':(100,600),'par':'torso','z':10,'hinten':True}}},
 'eula':{
  'head_cut':208,
  'wings':{'L':{'poly':[(70,200),(112,198),(112,250),(106,300),(106,350),(108,400),(108,440),(102,460),(100,500),(100,555),(110,575),(110,645),(0,645),(0,300)],'piv':(108,225)},
           'R':{'poly':[(250,195),(300,200),(347,300),(347,645),(258,645),(250,580),(248,540),(250,460),(250,400),(247,350),(250,300),(254,250),(254,215)],'piv':(250,225)}},
  'extra':{'ohrL':{'poly':[(60,0),(132,0),(138,35),(124,62),(96,74),(72,62)],'piv':(112,62),'par':'kopf','z':61},
           'ohrR':{'poly':[(222,0),(300,0),(292,62),(266,74),(232,60),(220,35)],'piv':(240,62),'par':'kopf','z':61}}},
 'kasi':{
  'head_cut':203,
  'arms':{'L':{'poly':[(20,195),(100,195),(99,250),(98,300),(80,318),(79,360),(78,410),(80,425),(83,455),(88,475),(88,495),(80,515),(78,545),(70,565),(0,565),(0,195)],
               'elbow':315,'wrist':415,'piv':[(85,215),(55,318),(40,415)]},
          'R':{'poly':[(262,195),(359,195),(359,565),(283,565),(285,530),(288,500),(290,470),(295,440),(298,415),(297,370),(297,335),(285,322),(270,305),(267,250),(265,210)],
               'elbow':325,'wrist':418,'piv':[(280,215),(305,325),(325,418)]}},
  'extra':{'krone':{'poly':[(165,0),(242,0),(242,68),(165,68)],'color':'gold','piv':(202,62),'par':'kopf','z':62}}},
 'fidel':{
  'head_cut':233,
  'arms':{'L':{'poly':[(100,240),(101,300),(100,345),(92,365),(90,400),(90,450),(95,480),(96,510),(92,535),(86,560),(40,566),(28,545),(27,455),(10,440),(10,240)],
               'elbow':360,'wrist':455,'piv':[(85,255),(75,365),(60,455)]},
          'R':{'poly':[(241,240),(243,300),(244,345),(250,360),(250,450),(258,460),(260,500),(257,540),(262,566),(311,566),(311,240)],
               'elbow':360,'wrist':455,'piv':[(258,255),(272,365),(285,455)]}},
  'extra':{'hut':{'poly':[(138,1),(220,1),(222,62),(231,72),(229,93),(127,93),(124,75),(139,62)],'piv':(178,88),'par':'kopf','z':62},
           'ohrL':{'poly':[(52,0),(78,0),(112,30),(136,60),(139,90),(129,110),(106,126),(80,121),(58,90)],'piv':(118,105),'par':'kopf','z':61},
           'ohrR':{'poly':[(298,0),(311,0),(311,40),(296,100),(276,121),(246,126),(214,111),(207,86),(224,60),(258,25)],'piv':(235,105),'par':'kopf','z':61},
           'schwanz':{'poly':[(0,520),(60,520),(95,540),(100,560),(101,600),(101,700),(95,770),(0,770)],'piv':(100,560),'par':'torso','z':10,'hinten':True}}},
}
def poly(pts,W,H):
  m=Image.new('L',(W,H),0);ImageDraw.Draw(m).polygon(pts,fill=255);return np.asarray(m)>0
def inpaint(rgba,known,fill,rad=6):
  # nur aus den eigenen Pixeln (known) weitermalen, nicht aus Nachbar-Teilen
  o=np.zeros_like(rgba);o[...,:3]=rgba[...,:3];o[...,3]=np.where(known,rgba[...,3],0)
  need=fill&~known
  if need.any():
    ys,xs=np.nonzero(known|fill);y0,y1=max(0,ys.min()-4),ys.max()+5;x0,x1=max(0,xs.min()-4),xs.max()+5
    kn=known[y0:y1,x0:x1];rgb=np.ascontiguousarray(rgba[y0:y1,x0:x1,:3][:,:,::-1]).copy();rgb[~kn]=0
    out=cv2.inpaint(rgb,(~kn).astype(np.uint8)*255,rad,cv2.INPAINT_TELEA)[:,:,::-1]
    sub=o[y0:y1,x0:x1];nd=need[y0:y1,x0:x1];sub[...,:3][nd]=out[nd];sub[...,3][nd]=255
  o[...,:3]=np.where((known|fill)[...,None],o[...,:3],0);return o
def build(k):
  c=CFG[k];im=np.asarray(Image.open(f'{D}/{k}.png').convert('RGBA')).copy();H,W=im.shape[:2]
  a=im[...,3];vis=a>8;yy,xx=np.mgrid[0:H,0:W];r,g,b=[im[...,i].astype(int) for i in range(3)]
  parts={};masks={};handimg={}
  def clean(m):
    lab,n=ndimage.label(m);sz=ndimage.sum(m,lab,range(1,n+1))
    return np.isin(lab,[i+1 for i,v in enumerate(sz) if v>=40])
  def add(name,m,piv,par,z):masks[name]=clean(m&vis);parts[name]={'px':piv[0],'py':piv[1],'par':par,'z':z}
  limbs=np.zeros((H,W),bool)
  for sd,A in c.get('arms',{}).items():
    P=poly(A['poly'],W,H)&vis;limbs|=P;e,w=A['elbow'],A['wrist']
    import os;hf=f'{TEILE}/{k}_hand{sd}.png'
    if os.path.exists(hf):   # Foxys eigene Hand-Teile
      hi=np.asarray(Image.open(hf).convert('RGBA'));hm=(hi[...,3]>10)&(hi[...,:3].min(2)<240)
      handimg[sd]=hi;limbs|=hm;Hm=hm
    else:Hm=P&(yy>=w)
    add(f'arm{sd}_o',P&(yy<e)&~Hm,A['piv'][0],'torso',55);add(f'arm{sd}_u',P&(yy>=e)&~Hm&(yy<w+(0 if k not in handimg_k else 25)),A['piv'][1],f'arm{sd}_o',56);add(f'hand{sd}',Hm,A['piv'][2],f'arm{sd}_u',57)
  for sd,A in c.get('wings',{}).items():
    P=poly(A['poly'],W,H)&vis;limbs|=P;add(f'fluegel{sd}_o',P,A['piv'],'torso',55)
  extra={}
  for n,E in c.get('extra',{}).items():
    P=poly(E['poly'],W,H)&vis
    if E.get('color')=='gelb':P&=(r>140)&(g>95)&(b<110)&(r-b>60)
    if E.get('color')=='gold':P&=~((g>r)&(g>b+10))   # grüne Kopfhaut bleibt beim Kopf
    P&=~limbs
    P=ndimage.binary_opening(P,iterations=1);extra[n]=P;add(n,P,E['piv'],E['par'],E['z'])
  headExtra=np.zeros((H,W),bool)
  for n,E in c.get('extra',{}).items():
    if E['par']=='kopf':headExtra|=extra[n]
  head=vis&((yy<c['head_cut'])|(poly(c['head_plus'],W,H) if 'head_plus' in c else False))&~limbs&~headExtra
  for n in ['schal','schwanz']:
    if n in extra:head&=~extra[n]
  add('kopf',head,(0,0),'torso',60)
  hp={'otto':(190,160),'eula':(173,205),'kasi':(180,198),'fidel':(160,232)}[k];parts['kopf']['px'],parts['kopf']['py']=hp
  # Grundkörper: alles was sich nicht bewegt; unter den beweglichen Teilen weitermalen
  moving=np.zeros((H,W),bool)
  for n,m in masks.items():moving|=m
  rest=vis&~moving&limbs   # Reste in den Arm-Bereichen (z. B. Umriss alter Hände) gehören zu keinem Teil
  base=vis&~moving&~rest
  fill=np.zeros((H,W),bool)
  tail=masks.get('schwanz');armsall=np.zeros((H,W),bool)
  for n,m in masks.items():
    if n.startswith(('arm','hand')):armsall|=m
  tailfill=np.zeros((H,W),bool)
  if tail is not None:
    dt=ndimage.distance_transform_edt(~tail);db=ndimage.distance_transform_edt(~base)
    tailfill=armsall&(dt<db)&(dt<35)
  for n,m in masks.items():
    if parts[n].get('par')=='torso' or n=='kopf' or n.startswith(('arm','hand','fluegel')):
      if n=='schwanz':continue
      if n.startswith('fluegel'):fill|=m&ndimage.binary_dilation(base,iterations=34);continue
      if n=='kopf':fill|=m&ndimage.binary_dilation(base,iterations=22);continue
      pv=parts[n];near=((xx-pv['px'])**2+(yy-pv['py'])**2)<45**2
      fill|=m&ndimage.binary_dilation(base,iterations=6)|m&near&ndimage.binary_dilation(base,iterations=20)
  fill&=~tailfill
  fill|=rest&ndimage.binary_dilation(base,iterations=6)
  tor=inpaint(im,base,base|fill,7);hid=(fill&~base).astype(np.float32)
  sh=cv2.GaussianBlur(cv2.distanceTransform((hid>0).astype(np.uint8),cv2.DIST_L2,3).clip(0,12)/12,(0,0),2)
  f=(1-0.55*sh)[...,None];tor[...,:3]=(tor[...,:3].astype(np.float32)*f).astype(np.uint8)
  dB=ndimage.distance_transform_edt(~base);fa=np.clip(1-(dB-3)/18,0,1)**0.8   # weicher Rand der nachgemalten Fläche
  tor[...,3]=np.where(base,tor[...,3],(tor[...,3]*fa).astype(np.uint8))
  layers={'torso':tor}
  parts['torso']={'px':W//2,'py':int(H*0.45),'par':None,'z':40}
  # Teile: eigene Pixel + kleine Verlängerung am Gelenk (liegt unter dem Kind-Teil bzw. unter dem Grundkörper verborgen)
  for n,m in masks.items():
    p=parts[n]
    cover=base.copy() if p['z']<40 else np.zeros((H,W),bool)
    for n2,m2 in masks.items():
      if parts[n2]['z']>p['z']:cover|=m2
    R=22 if n=='schwanz' else 10
    ext=ndimage.binary_dilation(m,iterations=R)&cover&~m   # nur dort verlängern, wo ein höheres Teil drüberliegt
    if n=='schwanz':ext|=tailfill
    src=im
    if n.startswith('hand') and n[4] in handimg:src=handimg[n[4]].copy();src[...,3]=np.where(m,np.maximum(src[...,3],0),0)
    layers[n]=inpaint(src,m,m|ext,5)
  # Atlas packen
  order=sorted(layers,key=lambda n:-layers[n][...,3].any(1).sum());rects={};x=y=rowh=0;AW=1024;pad=2
  boxes={}
  for n in order:
    A=layers[n][...,3]>0;ys,xs=np.nonzero(A);boxes[n]=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
  order=sorted(order,key=lambda n:-(boxes[n][3]-boxes[n][1]))
  for n in order:
    x0,y0,x1,y1=boxes[n];w,h=x1-x0,y1-y0
    if x+w>AW:x=0;y+=rowh+pad;rowh=0
    rects[n]=(x,y);x+=w+pad;rowh=max(rowh,h)
  atlas=np.zeros((y+rowh,AW,4),np.uint8)
  for n in order:
    x0,y0,x1,y1=boxes[n];ax,ay=rects[n];atlas[ay:ay+y1-y0,ax:ax+x1-x0]=layers[n][y0:y1,x0:x1]
    parts[n].update({'x':int(x0),'y':int(y0),'w':int(x1-x0),'h':int(y1-y0),'ax':int(ax),'ay':int(ay)})
  for p in parts.values():p['px'],p['py']=int(p['px']),int(p['py'])
  Image.fromarray(atlas).save(f'{D}/{k}/rig.webp',quality=92,method=6)
  M={'W':W,'H':H,'parts':parts};json.dump(M,open(f'{D}/{k}/rig.json','w'),separators=(',',':'))
  # Kontrollbild: Zerlegung
  v=np.zeros((H,W,3),np.uint8);rng=np.random.RandomState(3)
  v[base]=(90,90,90)
  for n,m in masks.items():v[m]=rng.randint(80,255,3)
  pass
  return M
for k in (sys.argv[1:] or CFG):
  if os.path.exists(os.path.join(TEILE,k,'koerper.png')):print(k,'hat Foxys eigene Teile -> teile_bauen.py benutzen');continue
  build(k);print('ok',k)
